from fastapi import Depends
from app.auth.two_factors.email_check import send_verification_mail
from app.models.classes.Users import Users
from sqlalchemy.orm import Session
from app.routes.auth.auth import routerAuth, check_auth

@routerAuth.post(
        "/resend_verification_mail",
        dependencies=[Depends(check_auth)],
        summary="Verify code sent",
        description="",
)
async def resend_verification_mail(db: Session, user: Users):
    return send_verification_mail(db, user)