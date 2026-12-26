from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session
from typing import Annotated
from app.models.base import get_db
from sqlalchemy import select
from app.models import Users
from app.auth.sessions import get_user_from_token
from fastapi import HTTPException
from sqlalchemy.exc import IntegrityError
from app.gdpr.manage_user_mail import mail_nickname, mail_reset_password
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
        try:
            ph.verify(user.password_hash, lastpass)
            if new_pass_1 == new_pass_2:
                if lastpass == new_pass_1:
                    raise HTTPException(
                        status_code=status.HTTP_403_FORBIDDEN,
                        detail="One of the fields is invalid",
                    )
                user.password_hash = ph.hash(new_pass_1)
                db.commit()
                mail_reset_password(user)
            else:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="One of the fields is invalid",
                )    
        except VerifyMismatchError:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="One of the fields is invalid",
            )
    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Email is not verified",
        )
    