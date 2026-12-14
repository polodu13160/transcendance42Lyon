"""Seed the site account and optionally provision one separate test wallet."""
from collections.abc import Callable

from argon2 import PasswordHasher
from argon2.exceptions import VerificationError, InvalidHashError
from fastapi import HTTPException
from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app.core import env as settings
from app.models import Users, DevelopmentWallet
from app.schemas.Wallet import WalletSchema


def ensure_default_accounts(db: Session, wallet_factory: Callable[[], WalletSchema]) -> Users:
    try:
        # Serialize startup across workers before provisioning a funded wallet.
        db.execute(text("SELECT pg_advisory_xact_lock(761240891)"))
        admin = db.scalar(select(Users).where(Users.nick_name == settings.ADMIN_USERNAME))
        if admin is not None and (admin.user_email != settings.ADMIN_EMAIL or admin.uses_shared_wallet):
            raise RuntimeError("The configured admin conflicts with an existing account")

        if settings.DEV_SHARED_WALLET:
            shared = db.get(DevelopmentWallet, "shared-test")
            if shared is None:
                # Reuse the wallet provisioned by the previous temporary setup.
                if (admin is not None and admin.address_wallet and admin.key_private_wallet
                        and admin.address_wallet.lower() != settings.BACKEND_CRYPTO_WALLET.lower()):
                    wallet = WalletSchema(address=admin.address_wallet, private_key=admin.key_private_wallet)
                else:
                    wallet = wallet_factory()
                shared = DevelopmentWallet(name="shared-test", address_wallet=wallet.address,
                                           key_private_wallet=wallet.private_key)
                db.add(shared)
            if shared.address_wallet.lower() == settings.BACKEND_CRYPTO_WALLET.lower():
                raise RuntimeError("The test wallet must differ from the site wallet")

        if admin is None:
            admin = Users(first_name="Site", last_name="Admin", nick_name=settings.ADMIN_USERNAME,
                          user_email=settings.ADMIN_EMAIL, uses_shared_wallet=False)
            db.add(admin)
        ph = PasswordHasher()
        try:
            valid_password = bool(admin.password_hash) and ph.verify(admin.password_hash, settings.ADMIN_PASSWORD)
        except (VerificationError, InvalidHashError):
            valid_password = False
        if not valid_password:
            admin.password_hash = ph.hash(settings.ADMIN_PASSWORD)
        admin.is_email_verified = True
        admin.address_wallet = settings.BACKEND_CRYPTO_WALLET
        admin.key_private_wallet = settings.BACKEND_PRIVATE_KEY
        db.commit()
        return admin
    except Exception:
        db.rollback()
        raise


def get_shared_dev_wallet(db: Session) -> WalletSchema:
    wallet = db.get(DevelopmentWallet, "shared-test")
    if wallet is None:
        raise HTTPException(503, "Development wallet is not initialized; restart the backend")
    if wallet.address_wallet.lower() == settings.BACKEND_CRYPTO_WALLET.lower():
        raise HTTPException(503, "The test wallet must differ from the site wallet")
    return WalletSchema(address=wallet.address_wallet, private_key=wallet.key_private_wallet)
