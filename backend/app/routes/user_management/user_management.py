from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import Annotated
from app.models.base import get_db
from sqlalchemy import select
from app.models import Users

routerManage = APIRouter(
    prefix="/manage"
)

@routerManage.get(
        "/get_user_from_nickname",
        summary="get user from nickname",
)
def get_user_from_nickname(nickname: str, db: Annotated[Session, Depends(get_db)]) -> Users | None:
    user = db.scalars(
        select(Users).where(Users.nick_name == nickname)
    ).first()
    if user is None:
        return None
    return user

# @routerManage.post(
#     "/edit_nickname",
#     summary="edit the nickname of a user",
# )
# def edit_nickname(db: Annotated[Session, Depends(get_db)], user: Annotated[Session, Depends(get_user_from_token)])
