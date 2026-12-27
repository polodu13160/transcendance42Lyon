from fastapi import HTTPException, Depends, status
from app.auth.sessions import create_session
from sqlalchemy.orm import Session
from datetime import datetime, timezone
from app.routes.auth.auth import routerAuth
from app.models.base import get_db
from typing import Annotated
from pydantic import BaseModel
from datetime import datetime, timedelta, timezone
from app.routes.auth.auth import get_current_user

class VerifyMailBody(BaseModel):
    code: int

FA_TTL = timedelta(days=5)

@routerAuth.get(
        "/is_2FA_validated",
        summary="Check if 2FA is validated",
)
def is_2FA_validated(user: Annotated[Session, Depends(get_current_user)]):
    if (user._2fa_valid_untill <= datetime.now(timezone.utc)):
        return False
    return True

@routerAuth.post(
        "/verify_2FA",
        summary="Verify code sent",
)
def verify_2FA(body: VerifyMailBody, db: Annotated[Session, Depends(get_db)], user: Annotated[Session, Depends(get_current_user)]):
    if (
        user.code_sent is None
        or user.code_expire_at is None
        or user.code_expire_at <= datetime.now(timezone.utc)
        or user.code_sent != body.code
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="invalid/expired verification code",
        )
    user._2fa_valid_untill = datetime.now(timezone.utc) + FA_TTL        
    user.is_email_verified = True
    user.code_sent = None
    user.code_expire_at = None
    db.commit()
    create_session(user, db)
    return {"message":"email verified"}