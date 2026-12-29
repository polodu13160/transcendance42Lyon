from sqlalchemy.orm import Session
from fastapi import APIRouter, Depends
from app.auth.sessions import get_user_from_token
from app.models.base import get_db
from typing import Annotated
from app.gdpr.mail_export import mail_export
# from app.models.classes.Users import Users
from app.gdpr.mail_deletion import mail_deletion
from app.auth.delete_user import delete_user
from app.auth.sessions import delete_all_sessions
from datetime import datetime, timezone, timedelta
from anyio import from_thread
from app.routes.auth.auth import get_current_user

DELTA_EXPORT = timedelta(days=1)

routerGDPR = APIRouter(
    prefix="/gdpr"
)

@routerGDPR.get(
    "/export",
    summary="Request for export datas",
    description="""
Sends the authenticated user's personal data by email, as a PDF attached to a message sent to the address on file.

The export contains the first name, last name, nickname, account creation date, email address and wallet address.

The number of exports is limited: after 3 requests, the user must wait before requesting a new export.

**Errors:**
* `403`: The user's email address is not verified.
* `429`: The export limit has been reached. Try again later.

**Header required:**
`Authorization: Bearer <SESSION_TOKEN>`
"""
)
def request_export(db: Annotated[Session, Depends(get_db)], user: Annotated[Session, Depends(get_current_user)]):
    if user.is_email_verified and (user.nb_data_exports_today is None or user.nb_data_exports_today < 3):
        mail_export(user)
        if user.nb_data_exports_today is None:
            user.nb_data_exports_today = 1
        else:
            user.nb_data_exports_today += 1
        if user.nb_data_exports_today >= 3:
            user.date_of_third_export = datetime.now(timezone.utc)
        db.commit()
    elif user.is_email_verified and (user.date_of_third_export + DELTA_EXPORT) <= datetime.now(timezone.utc):
        user.nb_data_exports_today = 0
        mail_export(user)
        user.nb_data_exports_today += 1
        db.commit()

@routerGDPR.delete(
    "/delete",
    summary="Request for datas deletion",
    description="""
Permanently deletes the authenticated user's account and personal data, then sends a confirmation email to the address on file.

All active sessions of the user are closed. **This action is irreversible.**

**Errors:**
* `401`: The session token is missing, invalid or expired.

**Header required:**
`Authorization: Bearer <SESSION_TOKEN>`
""",
)
def request_delete(db: Annotated[Session, Depends(get_db)], user: Annotated[Session, Depends(get_current_user)]):
    delete_all_sessions(db, user)
    delete_user(user, db)
    mail_deletion(user)
    #il faut que ca renvoie une erreur gaducurt sinon ca va push et si ca push alors que erruer paul sera pas content 
    db.commit()


