"""Focused tests: no database connection and no blockchain transaction."""

import importlib
import os
import subprocess
import sys
from types import SimpleNamespace
from unittest.mock import Mock

import pytest
from argon2 import PasswordHasher
from fastapi import HTTPException
from sqlalchemy.exc import IntegrityError


@pytest.fixture
def modules(monkeypatch):
    required = {
        "DATABASE_URL": "postgresql+psycopg://test:test@localhost/test",
        "CLIENT_ID": "test", "CLIENT_SECRET": "test", "GRANT_TYPE": "client_credentials",
        "ENVIRONMENT": "TEST", "URL_CRYPTO": "http://blockchain", "PORT_CRYPTO": "4242",
        "BACKEND_PRIVATE_KEY": "test", "BACKEND_CRYPTO_WALLET": "test", "SECRET_KEY": "test",
        "DEV_SHARED_WALLET": "false",
    }
    for key, value in required.items():
        monkeypatch.setenv(key, value)
    auth = importlib.import_module("app.auth.auth")
    dev = importlib.import_module("app.auth.dev_wallet")
    settings = importlib.import_module("app.core.env")
    monkeypatch.setattr(settings, "DEV_SHARED_WALLET", True)
    monkeypatch.setattr(settings, "ADMIN_USERNAME", "admin")
    monkeypatch.setattr(settings, "ADMIN_EMAIL", "admin@example.com")
    monkeypatch.setattr(settings, "ADMIN_PASSWORD", "admin")
    monkeypatch.setattr(auth, "create_session", Mock(return_value="test-token"))
    # Any unexpected network wallet creation must fail the test.
    monkeypatch.setattr(auth, "create_wallet_user", Mock(side_effect=AssertionError("Unexpected wallet creation")))
    return auth, dev, settings


@pytest.fixture
def admin():
    return SimpleNamespace(
        nick_name="admin", user_email="admin@example.com", uses_shared_wallet=False,
        address_wallet="0x" + "1" * 40, key_private_wallet="test-private-key",
    )


def test_disabled_sharing_still_seeds_admin(modules, monkeypatch):
    _, dev, settings = modules
    monkeypatch.setattr(settings, "DEV_SHARED_WALLET", False)
    db, factory = Mock(), Mock()
    db.scalar.return_value = None
    admin = dev.ensure_default_accounts(db, factory)
    assert admin.nick_name == "admin"
    assert admin.address_wallet == settings.BACKEND_CRYPTO_WALLET
    assert PasswordHasher().verify(admin.password_hash, "admin")
    factory.assert_not_called()


def test_legacy_admin_wallet_reused_separately(modules, admin):
    _, dev, settings = modules
    admin.password_hash = PasswordHasher().hash("admin")
    old_address = admin.address_wallet
    db, factory = Mock(), Mock()
    db.scalar.return_value = admin
    db.get.return_value = None
    dev.ensure_default_accounts(db, factory)
    shared = db.add.call_args_list[0].args[0]
    assert shared.address_wallet == old_address
    assert admin.address_wallet == settings.BACKEND_CRYPTO_WALLET
    assert shared.address_wallet != admin.address_wallet
    factory.assert_not_called()


def test_fresh_database_funds_only_one_test_wallet(modules):
    _, dev, settings = modules
    db = Mock()
    db.scalar.return_value = None
    db.get.return_value = None
    factory = Mock(return_value=SimpleNamespace(address="test-address", private_key="test-key"))
    admin = dev.ensure_default_accounts(db, factory)
    assert admin.address_wallet == settings.BACKEND_CRYPTO_WALLET
    assert admin.is_email_verified is True
    assert PasswordHasher().verify(admin.password_hash, "admin")
    shared = db.add.call_args_list[0].args[0]
    db.scalar.return_value = admin
    db.get.return_value = shared
    dev.ensure_default_accounts(db, factory)
    factory.assert_called_once()


def test_two_registrations_share_separate_wallet(modules):
    auth, _, settings = modules
    db = Mock()
    db.get.return_value = SimpleNamespace(address_wallet="test-address", key_private_wallet="test-key")
    users = [auth.create_user(db, "Test", "User", f"player{i}", f"player{i}@example.com", "password")[0]
             for i in range(2)]
    assert all(user.address_wallet == "test-address" for user in users)
    assert all(user.address_wallet != settings.BACKEND_CRYPTO_WALLET for user in users)
    assert all(user.uses_shared_wallet for user in users)
    auth.create_wallet_user.assert_not_called()


def test_normal_registration_keeps_individual_wallet(modules, monkeypatch):
    auth, _, settings = modules
    monkeypatch.setattr(settings, "DEV_SHARED_WALLET", False)
    auth.create_wallet_user.side_effect = None
    auth.create_wallet_user.return_value = SimpleNamespace(address="individual", private_key="individual-key")
    db = Mock()
    user, _ = auth.create_user(db, "Test", "User", "player", "player@example.com", "password")
    assert user.address_wallet == "individual"
    assert user.uses_shared_wallet is False
    auth.create_wallet_user.assert_called_once()
    db.scalar.assert_not_called()


def test_missing_test_wallet_does_not_create_wallet_during_registration(modules):
    auth, _, _ = modules
    db = Mock()
    db.get.return_value = None
    with pytest.raises(HTTPException) as error:
        auth.create_user(db, "Test", "User", "player", "player@example.com", "password")
    assert error.value.status_code == 503
    auth.create_wallet_user.assert_not_called()
    db.rollback.assert_called_once()
    auth.create_session.assert_not_called()


def test_duplicate_registration_fails_before_requesting_wallet(modules):
    auth, _, _ = modules
    db = Mock()
    db.flush.side_effect = IntegrityError("duplicate", {}, Exception("duplicate"))
    with pytest.raises(IntegrityError):
        auth.create_user(db, "Test", "User", "player", "player@example.com", "password")
    auth.create_wallet_user.assert_not_called()
    db.rollback.assert_called_once()


def test_existing_admin_conflict_is_not_overwritten(modules, admin):
    _, dev, _ = modules
    admin.user_email = "someone-else@example.com"
    db, factory = Mock(), Mock()
    db.scalar.return_value = admin
    with pytest.raises(RuntimeError, match="conflicts"):
        dev.ensure_default_accounts(db, factory)
    factory.assert_not_called()
    db.commit.assert_not_called()


def test_shared_wallet_is_rejected_in_production(modules):
    environment = {**os.environ, "ENVIRONMENT": "PROD", "DEV_SHARED_WALLET": "true", "ADMIN_PASSWORD": "test"}
    result = subprocess.run(
        [sys.executable, "-c", "import app.core.env"], env=environment,
        capture_output=True, text=True,
    )
    assert result.returncode != 0
    assert "only available in development/test" in result.stderr


def test_site_wallet_rejected_for_test_accounts(modules):
    auth, _, settings = modules
    db = Mock()
    db.get.return_value = SimpleNamespace(address_wallet=settings.BACKEND_CRYPTO_WALLET, key_private_wallet="key")
    with pytest.raises(HTTPException):
        auth.create_user(db, "Test", "User", "player", "player@example.com", "password")
    auth.create_wallet_user.assert_not_called()
    db.rollback.assert_called_once()
