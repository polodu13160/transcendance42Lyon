from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import Annotated
from app.models.base import get_db
from sqlalchemy import select
from app.models import Users
from app.auth.sessions import get_user_from_token
from fastapi import HTTPException
from sqlalchemy.exc import IntegrityError
from app.gdpr.manage_user_mail import mail_nickname
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError

routerManage = APIRouter(
    prefix="/manage"
)

@routerManage.get(
        "/get_user_from_nickname",
        summary="Find a user by their nickname",
        response_model=None,
)
def get_user_from_nickname(nickname: str, db: Annotated[Session, Depends(get_db)]) -> Users | None:
    user = db.scalars(
        select(Users).where(Users.nick_name == nickname)
    ).first()
    if user is None:
        raise HTTPException(404, "User not ffound")
    return user

@routerManage.put(
    "/edit_nickname",
    summary="Edit a new nickname of a user",
)
def edit_nickname(new_nickname: str, db: Annotated[Session, Depends(get_db)], user: Annotated[Session, Depends(get_user_from_token)]):
    if user.is_email_verified:
        user.nick_name = new_nickname
        try:
            db.commit()
            mail_nickname(user)
        except IntegrityError:
            raise HTTPException(409, "Nickname already used")
    else:
        raise HTTPException(403, "Email is not verified")

@routerManage.post(
    "/reset_password",
    summary="Reset password",
)
def reset_password_request(lastpass: str, new_pass_1: str, new_pass_2: str, user: Annotated[Session, Depends(get_user_from_token)], db: Annotated[Session, Depends(get_db)]):
    ph = PasswordHasher()
    if user.is_email_verified:
        if ph.verify(user.password_hash, lastpass):
            if new_pass_1 == new_pass_2:
                user.password_hash = ph.hash(new_pass_1)
            else:
                raise (VerifyMismatchError())
        else:
            raise (VerifyMismatchError())
    else:
        raise HTTPException(403, "Email is not verified")

# $argon2id$v=19$m=65536,t=3,p=4$hNeqvGoaABgRyyzUIgx3Vw$huuLhZ5ssFp3x1N0ayQVBjy6sPjYpqXfXL5KMhemry4
# $argon2id$v=19$m=65536,t=3,p=4$hNeqvGoaABgRyyzUIgx3Vw$huuLhZ5ssFp3x1N0ayQVBjy6sPjYpqXfXL5KMhemry4
# 4a4gJ_WF5iiU4dUKgvlvC7yoPBsHnfE_r1Cd7UZkQlQ