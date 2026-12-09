from fastapi import HTTPException, Depends
from app.models.classes.Users import Users
from app.auth.sessions import create_session
from sqlalchemy.orm import Session
from datetime import datetime, timezone
from app.routes.auth.auth import routerAuth, check_auth

@routerAuth.post(
        "/verify_2FA",
        dependencies=[Depends(check_auth)],
        summary="Verify code sent",
        description="",
)
def verify_2FA(db: Session, user: Users, code: int) -> bool:
    if datetime.now(timezone.utc) < user.code_expire_at and code == user.code_sent:
        create_session(user, db)
        return True
    else:
        raise HTTPException(status_code=400, detail="invalid/expired verification code")