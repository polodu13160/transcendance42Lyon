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
        password_hash = ph.hash(password),
        is_email_verified=is_email,
    )
    db.add(new_user)
    db.flush()
    wallet = create_wallet_user()
    new_user.address_wallet = wallet.address
    new_user.key_private_wallet = wallet.private_key
    db.add(new_user)
    db.commit()
    print(f"A new user has been created ! Please activate your account !")
    return new_user, None

def create_user_oauth(db: Session, firstname : str, lastname : str, nickname : str, email: str, password: str, is_email: bool=False)-> tuple [Users, str] | None:
    # ph = PasswordHasher()

    new_user = Users(
        last_name = lastname,
        first_name = firstname,
        nick_name = nickname,
        user_email = email,
        password_hash = None,
        # password_hash = ph.hash(password),
        is_email_verified=is_email,
    )
    db.add(new_user)
    db.flush()
    wallet = create_wallet_user()
    new_user.address_wallet = wallet.address
    new_user.key_private_wallet = wallet.private_key
    db.add(new_user)
    db.commit()
    token = create_session(new_user,db)
    return new_user, token

def oauth_login(email: str, login: str, name: str | None) -> tuple[Users, str]:
    with SessionLocal() as db:
            user = db.scalar(
                select(Users).where(Users.user_email == email)
            )
            if user is None:
                first, _, last = (name or login).partition(" ") 
                user, token = create_user_oauth(db, first, last, login, email, None, True)
            elif not user.is_email_verified:
                raise HTTPException(status_code=403, detail="Error Email Is Not Verified")
            db.commit()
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
    # token = create_session(user.id_user, db)
    # return user, token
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
    # token = create_session(user.id_user, db)
    # return user, token
    return user, None
