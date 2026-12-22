from fastapi import Depends
from sqlalchemy.orm import Session
from typing import Annotated
from app.models.base import get_db
from app.auth.sessions import get_user_from_token
from fastapi import HTTPException

def edit_nickname(new_nickname: str, db: Annotated[Session, Depends(get_db)], user: Annotated[Session, Depends(get_user_from_token)]):
    if user.is_email_verified:
        user.nick_name = new_nickname
        try:
            db.commit()
        except IntegrityError:
            raise HTTPException(409, "Nickname already used")
    else:
        raise HTTPException(403, "Email is not verified")
