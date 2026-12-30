from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session
from typing import Annotated
from app.models.base import get_db
from sqlalchemy import select
from app.models import Users
from fastapi import HTTPException
from sqlalchemy.exc import IntegrityError
from app.gdpr.manage_user_mail import mail_nickname, mail_reset_password
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from app.routes.auth.auth import get_current_user
from app.auth.sessions import delete_all_sessions
from app.schemas.User import Reset_password_body

routerManage = APIRouter(
    prefix="/manage"
)

@routerManage.put(
    "/edit_nickname",
    summary="Edit a new nickname of a user",
    description="""
Updates the nickname of the authenticated user, then sends a confirmation email to the address on file.

* **new_nickname**: The new nickname to assign to the user. It must not already be used by another account.

**Errors:**
* `403`: The user's email address is not verified.
* `409`: The nickname is already used by another account.

**Header required:**
`Authorization: Bearer <TOKENSHASH>`
"""
)
def edit_nickname(new_nickname: str, db: Annotated[Session, Depends(get_db)], user: Annotated[Session, Depends(get_current_user)]):
    if user.is_email_verified:
        user.nick_name = new_nickname
        try:
            db.commit()
            mail_nickname(user)
        except IntegrityError:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Nickname already used",
            )
    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Email is not verified",
        )

@routerManage.put(
    "/reset_password",
    summary="Reset password",
    description="""
Changes the password of the authenticated user, then sends a confirmation email to the address on file.

* **lastpass**: The user's current password.
* **new_pass_1**: The new password.
* **new_pass_2**: Confirmation of the new password. It must be identical to `new_pass_1`.

The new password must be different from the current one.

**Errors:**
* `403`: The email address is not verified, the current password is incorrect, the two new passwords do not match, or the new password is identical to the current one.

**Header required:**
`Authorization: Bearer <SESSION_TOKEN>`
""",
)
def reset_password_request(body: Reset_password_body, current_user: Annotated[Session, Depends(get_current_user)], db: Annotated[Session, Depends(get_db)]):
    ph = PasswordHasher()
    if current_user.is_email_verified:
        try:
            ph.verify(current_user.password_hash, body.lastpass)
            if body.new_pass_1 == body.new_pass_2:
                if body.lastpass == body.new_pass_1:
                    raise HTTPException(
                        status_code=status.HTTP_403_FORBIDDEN,
                        detail="One of the fields is invalid",
                    )
                current_user.password_hash = ph.hash(body.new_pass_1)
                db.commit()
                delete_all_sessions(db, current_user)
                mail_reset_password(current_user)
            else:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="One of the fields is invalid",
                )    
        except VerifyMismatchError:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="One of the fields is invalid",
            )
    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Email is not verified",
        )
