from app.models.base import SessionLocal
from app.models import Users, UserSession
from app.auth.sessions import create_session
from argon2.exceptions import VerifyMismatchError
from sqlalchemy.exc import IntegrityError
from sqlalchemy import select, delete
import zon
from zon.error import ZonError
from argon2 import PasswordHasher
from sqlalchemy.orm import Session
from app.core.env import URL_CRYPTO, PORT_CRYPTO
import requests
from fastapi import HTTPException
from app.schemas.Wallet import WalletSchema
from app.core import env as settings
from app.auth.dev_wallet import get_shared_dev_wallet

# zon for checking enail format
# argon2 for hash password and verify the hash 

def create_wallet_user():
    try:
        response = requests.post(
            f"{URL_CRYPTO}:{PORT_CRYPTO}/api/token/createwallet",
            timeout=10,
        )
        response.raise_for_status()
    except requests.RequestException:
        raise HTTPException(status_code=502, detail="Error Wallet Creation")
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
        # is_email_verified=is_email,   # décommenter quand les routes seront branchées
        is_email_verified=True, # supprimer quand les routes seront branchées
        uses_shared_wallet=settings.DEV_SHARED_WALLET,
    )
    try:
        db.add(new_user)
        db.flush()
        wallet = get_shared_dev_wallet(db) if settings.DEV_SHARED_WALLET else create_wallet_user()
        new_user.address_wallet = wallet.address
        new_user.key_private_wallet = wallet.private_key
        db.commit()
    except Exception:
        db.rollback()
        raise
    token = create_session(new_user,db) # supprimer quand les routes seront branchées
    # return new_user, None # décommenter quand les routes seront branchées
    return new_user, token  # supprimer quand les routes seront branchées

def oauth_login(db: Session, email: str, login: str, name: str | None) -> tuple[Users, str]:
    user = db.scalar(
        select(Users).where(Users.user_email == email)
    )
    if user is None:
        first, _, last = (name or login).partition(" ") 
        user, token = create_user(db, first, last, login, email, None, True)
    elif not user.is_email_verified:
        raise HTTPException(status_code=403, detail="Error Email Is Not Verified")
    db.commit()
    # token = create_session(user, db)  # décommenter quand les routes seront branchées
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
    token = create_session(user,db) # supprimer quand les routes seront branchées
    # return user, None
    return user, token  # supprimer quand les routes seront branchées
    
def nicknameAuth(nickname: str, password: str, db:Session) ->tuple[Users, str]:
    ph = PasswordHasher()
    user = None
   
    user = db.scalar(
        select(Users).where(Users.nick_name == nickname)
    )
    if user is None:
        raise(VerifyMismatchError())   
    ph.verify(user.password_hash, password)
    token = create_session(user,db) # supprimer quand les routes seront branchées
    # return user, None
    return user, token  # supprimer quand les routes seront branchées
