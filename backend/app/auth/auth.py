from app.models.base import SessionLocal
from app.models import Users
from app.auth.sessions import create_session
from argon2.exceptions import VerifyMismatchError
from sqlalchemy.exc import IntegrityError
from sqlalchemy import select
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
        



def create_user(db: Session, firstname : str, lastname : str, nickname : str, email: str, password: str)-> tuple [Users, str] | None:
    ph = PasswordHasher()

    new_user = Users(
        last_name = lastname,
        first_name = firstname,
        nick_name = nickname,
        user_email = email,
        password_hash = ph.hash(password),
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
    print(f"An new user has been created !")
    token = create_session(new_user.id_user, db)
    return new_user, token

# def verify_email()-> bool: # Implement email verification ? 
#     return True

def mailAuth(mail: str, password: str, db : Session) ->tuple[Users, str]:
    ph = PasswordHasher()
    user = None
   
    user = db.scalar(
        select(Users).where(Users.user_email == mail)
    )
    if user is None:
        raise (VerifyMismatchError())  
    ph.verify(user.password_hash, password) 
    token = create_session(user.id_user, db)
    return user, token
    
def nicknameAuth(nickname: str, password: str, db:Session) ->tuple[Users, str]:
    ph = PasswordHasher()
    user = None
   
    user = db.scalar(
        select(Users).where(Users.nick_name == nickname)
    )
    if user is None:
        raise(VerifyMismatchError())   
    ph.verify(user.password_hash, password) 
    token = create_session(user.id_user, db)
    return user, token
    
            



# def auth(id: str, password: str) -> tuple [Users, str] | None: # id may be the email or the nickname
#     ph = PasswordHasher() # New instance of PassWordHasher
#     with SessionLocal() as db: # To have an instance of SessionLocal
#         user = db.scalars(
#             select(Users).where(Users.user_email == id)
#         ).first()
#         if user is None or user.password_hash is None:# or user.is_email_verified == False: # Uncomment if the email verification is implemented
#             user = db.scalars(
#                         select(Users).where(Users.nick_name == id)
#                     ).first()
#         if user is None or user.password_hash is None:# or user.is_email_verified == False: # Uncomment if the email verification is implemented
#             raise(VerifyMismatchError())
#         ph.verify(user.password_hash, password) # Matching the password with the hash stocked
#         token = create_session(user.id_user)
#         return user, token

# def delete_user():
