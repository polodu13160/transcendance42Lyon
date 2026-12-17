from fastapi import Depends
from app.auth.two_factors.email_check import send_verification_mail
from sqlalchemy.orm import Session
from app.routes.auth.auth import routerAuth
from app.models.base import get_db
from app.auth.sessions import get_user_from_token
from typing import Annotated

@routerAuth.post(
        "/resend_verification_mail",
        summary="Verify code sent",
)
async def resend_verification_mail(db: Annotated[Session, Depends(get_db)], user: Annotated[Session, Depends(get_user_from_token)]):
    return await send_verification_mail(db, user)