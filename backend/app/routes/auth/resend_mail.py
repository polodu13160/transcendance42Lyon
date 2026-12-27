from fastapi import Depends
from app.auth.two_factors.email_check import send_verification_mail
from sqlalchemy.orm import Session
from app.routes.auth.auth import routerAuth
from app.models.base import get_db
from typing import Annotated
# from anyio import from_thread
from app.routes.auth.auth import get_current_user

@routerAuth.post(
        "/resend_verification_mail",
        summary="Verify code sent",
        description="""
Generates a new email verification code and sends it to the address on file. The code expires after 5 minutes, and any previous code is replaced.

**Errors:**
* `401`: The session token is missing, invalid or expired.

**Header required:**
`Authorization: Bearer <SESSION_TOKEN>`
"""
)
def resend_verification_mail(db: Annotated[Session, Depends(get_db)], user: Annotated[Session, Depends(get_current_user)]):
    return  send_verification_mail(db, user)