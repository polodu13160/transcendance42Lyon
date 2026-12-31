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
from app.models import Users
from sqlalchemy import select
from app.schemas.User import UserAuth

class VerifyMailBody(BaseModel):
    code: int

FA_TTL = timedelta(days=1)

@routerAuth.get(
        "/is_2FA_validated",
        summary="Check if 2FA is validated",
        description="""
Tells whether the authenticated user has validated 2FA and whether that validation is still active.

Returns `true` if the 2FA validity period has not expired, `false` otherwise.

**Errors:**
* `401`: The session token is missing, invalid or expired.
"""
)
def is_2FA_validated(user: Annotated[Users, Depends(get_current_user)]):
    if (user._2fa_valid_untill is None or user._2fa_valid_untill <= datetime.now(timezone.utc)):
        return False
    return True

@routerAuth.post(
        "/verify_2FA",
        summary="Verify code sent",
        description="""
Checks the 2FA code received by email. On success, 2FA is considered validated for 5 days, the email address is marked as verified and the code is consumed.

* **code**: The 6-digit code received by email.

**Errors:**
* `400`: The code is invalid or has expired.
* `401`: The session token is missing, invalid or expired.
"""
)
def verify_2FA(body: VerifyMailBody, db: Annotated[Session, Depends(get_db)], user_id: int):
    user = db.scalar(
                select(Users).where(Users.id_user == user_id)
            )
    if (
        user.code_sent is None
        or user.code_expire_at is None
        or user.code_expire_at <= datetime.now(timezone.utc)
        or user.code_sent != str(body.code)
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
    token = create_session(user, db)
    return UserAuth(user=user, access_token=token, token_type="bearer")
    # return {"message":"user verified"}
