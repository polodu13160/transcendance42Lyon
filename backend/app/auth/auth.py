from app.models import Users
from app.auth.sessions import create_session
from argon2.exceptions import VerifyMismatchError
from sqlalchemy import select
from argon2 import PasswordHasher
from sqlalchemy.orm import Session
from app.core.env import URL_CRYPTO, PORT_CRYPTO
from app.models.base import SessionLocal
import requests
import os
from app.core.env import ENVIRONMENT, BACKEND_CRYPTO_WALLET, BACKEND_PRIVATE_KEY
from fastapi import HTTPException, status
from app.schemas.Wallet import WalletSchema

### For Tests ###
from datetime import datetime, timedelta, timezone

FA_TTL = timedelta(days=1)

# from app.following import follow_user
# from app.tests_back import test_follow

# argon2 for hash password and verify the hash 

def create_wallet_user():
    if ENVIRONMENT.upper() in {"DEV", "DEVELOPMENT", "LOCAL", "TEST"} and os.getenv("DEV_SHARED_WALLET", "false").lower() == "true":
        address = os.getenv("DEV_WALLET_ADDRESS")
        private_key = os.getenv("DEV_WALLET_PRIVATE_KEY")
        if not address or not private_key:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Configure DEV_WALLET_ADDRESS and DEV_WALLET_PRIVATE_KEY in .env",
            )
        if address.lower() == BACKEND_CRYPTO_WALLET.lower():
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="The test wallet must differ from the site wallet",
            )
        return WalletSchema(address=address, private_key=private_key)
    try:
        response = requests.post(
            f"{URL_CRYPTO}:{PORT_CRYPTO}/api/token/createwallet",
            timeout=20,
        )
        response.raise_for_status()
    except requests.RequestException:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Error Wallet Creation",
        )
    json_response = response.json()
    return WalletSchema(
        address=json_response["address"],
        private_key=json_response["private_key"],
    )

def create_user(db: Session, firstname : str, lastname : str, nickname : str, email: str, password: str, is_email: bool=False)-> tuple [Users, str] | None:
    ph = PasswordHasher()

    new_user = Users(
        last_name = lastname,
        first_name = firstname,
        nick_name = nickname,
        user_email = email,
        password_hash = ph.hash(password) if password is not None else None,
        is_email_verified=is_email,
        nb_data_exports_today=0,
    )
    db.add(new_user)
    db.flush()
    try:
        wallet = create_wallet_user()
    except HTTPException as e:
        raise e
    db.rollback()

    new_user.address_wallet = wallet.address
    new_user.key_private_wallet = wallet.private_key
    db.add(new_user)
    db.commit()
    return new_user, None

def oauth_login(email: str, login: str, name: str | None) -> tuple[Users, str]:
    with SessionLocal() as db:
        user = db.scalar(
            select(Users).where(Users.user_email == email)
        )
        if user is None:
            first, _, last = (name or login).partition(" ") 
            user, token = create_user(db, first, last, login, email, None, True)
        elif not user.is_email_verified:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Email Is Not Verified",
            )
        db.commit()
        token = create_session(user, db)
        db.refresh(user)
    return user, token

def mailAuth(mail: str, password: str, db : Session) ->tuple[Users, str]:
    ph = PasswordHasher()
    user = None
   
    user = db.scalar(
        select(Users).where(Users.user_email == mail)
    )
    if user is None:
        raise (VerifyMismatchError())
    ph.verify(user.password_hash, password)
    return user, None
    
def nicknameAuth(nickname: str, password: str, db:Session) ->tuple[Users, str]:
    ph = PasswordHasher()
    user = None
   
    user = db.scalar(
        select(Users).where(Users.nick_name == nickname)
    )
    if user is None:
        raise(VerifyMismatchError())   
    ph.verify(user.password_hash, password)
    return user, None

async def create_default_admin(db: Session):
    if db.scalar(select(Users).where(Users.nick_name == "gaducurt")) is not None:
        return
    user1 = Users(
        first_name="Site1",
        last_name="Admin1",
        nick_name="gaducurt",
        user_email="gautier.ducurtil@gmail.com",
        password_hash=PasswordHasher().hash("admin"),
        is_email_verified=True,
        address_wallet=BACKEND_CRYPTO_WALLET,
        key_private_wallet=BACKEND_PRIVATE_KEY,
        nb_data_exports_today=0,
    )
    db.add(user1)
    db.commit()
    token = create_session(user1, db)
