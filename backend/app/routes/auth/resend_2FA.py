from fastapi import Depends
from app.auth.two_factors.two_factors import send_2FA_mail
from sqlalchemy.orm import Session
from app.routes.auth.auth import routerAuth
from typing import Annotated
from app.models.base import get_db
from anyio import from_thread
from app.routes.auth.auth import get_current_user

@routerAuth.post(
        "/resend_2FA_mail",
        summary="Verify code sent",
        description="""
Generates a new 2FA code and sends it by email to the address on file. The code expires after 5 minutes, and any previous code is replaced.

**Errors:**
* `401`: The session token is missing, invalid or expired.

**Header required:**
`Authorization: Bearer <SESSION_TOKEN>`
"""
)
def resend_2FA_mail(db: Annotated[Session, Depends(get_db)], user: Annotated[Session, Depends(get_current_user)]):
    return send_2FA_mail(db, user)