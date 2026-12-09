from fastapi import Depends
from app.auth.two_factors.two_factors import send_2FA_mail
from app.models.classes.Users import Users
from sqlalchemy.orm import Session
from app.routes.auth.auth import routerAuth, check_auth

@routerAuth.post(
        "/resend_2FA_mail",
        dependencies=[Depends(check_auth)],
        summary="Verify code sent",
        description="",
)
async def resend_2FA_mail(db: Session, user: Users):
    return send_2FA_mail(db, user)