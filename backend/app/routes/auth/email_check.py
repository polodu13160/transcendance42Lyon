from fastapi import HTTPException, Depends
# from app.models.classes.Users import Users
from app.auth.sessions import create_session, get_user_from_token
from sqlalchemy.orm import Session
from datetime import datetime, timezone
from app.routes.auth.auth import routerAuth
from pydantic import BaseModel
from typing import Annotated
from app.models.base import get_db

class VerifyMailBody(BaseModel):
    code: int

@routerAuth.post(
        "/verify_mail",
        summary="Verify code sent",
)
def verify_mail(body: VerifyMailBody, db: Annotated[Session, Depends(get_db)], user: Annotated[Session, Depends(get_user_from_token)]):
    if (
        user.code_sent is None
        or user.code_expire_at is None
        or user.code_expire_at <= datetime.now(timezone.utc)
        or user.code_sent != body.code
    ):
        raise HTTPException(status_code=400, detail="invalid/expired verification code")
        
    user.is_email_verified = True
    user.code_sent = None
    user.code_expire_at = None
    db.commit()
    create_session(user, db)
    return {"message":"email verified"}
