from fastapi import Depends
from app.auth.two_factors.two_factors import send_2FA_mail
from sqlalchemy.orm import Session
from app.routes.auth.auth import routerAuth
from typing import Annotated
from app.auth.sessions import get_user_from_token
from app.models.base import get_db

@routerAuth.post(
        "/resend_2FA_mail",
        summary="Verify code sent",
)
async def resend_2FA_mail(db: Annotated[Session, Depends(get_db)], user: Annotated[Session, Depends(get_user_from_token)]):
    return await send_2FA_mail(db, user)