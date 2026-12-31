from fastapi import HTTPException, Depends, status
# from app.auth.sessions import create_session
from sqlalchemy.orm import Session
from datetime import datetime, timezone
from app.routes.auth.auth import routerAuth
from pydantic import BaseModel
from typing import Annotated
from app.models.base import get_db
# from app.routes.auth.auth import get_current_user
from app.models import Users
from sqlalchemy import select

class VerifyMailBody(BaseModel):
    code: int

@routerAuth.post(
        "/verify_mail",
        summary="Verify code sent",
        description="""
Checks the verification code received by email. On success, the email address is marked as verified and the code is consumed.

* **code**: The 6-digit code received by email.

**Errors:**
* `400`: The code is invalid or has expired.
* `401`: The session token is missing, invalid or expired.

"""
)
def verify_mail(body: VerifyMailBody, db: Annotated[Session, Depends(get_db)], user_id: int):
    user = db.scalar(
                    select(Users).where(Users.id_user == user_id)
                )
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
        
    user.is_email_verified = True
    user.code_sent = None
    user.code_expire_at = None
    db.commit()
    # create_session(user, db)
    return {"message":"email verified"}
