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

DELTA_EXPORT = timedelta(days=1)

routerGDPR = APIRouter(
    prefix="/gdpr"
)

@routerGDPR.post(
    "/export",
    summary="Request for export datas",
)
def request_export(db: Annotated[Session, Depends(get_db)], user: Annotated[Session, Depends(get_user_from_token)]):
    if user.is_email_verified and user.nb_data_exports_today < 3 or user.nb_data_exports_today is None:
        from_thread.run(mail_export(user))
        if user.nb_data_exports_today is None:
            user.nb_data_exports_today = 1
        else:
            user.nb_data_exports_today += 1
        if user.nb_data_exports_today >= 3:
            user.date_of_third_export = datetime.now(timezone.utc)
        db.commit()
    elif user.is_email_verified and user.date_of_third_export <= datetime.now(timezone.utc) - DELTA_EXPORT:
        user.nb_data_exports_today = 0
        from_thread.run(mail_export(user))
        user.nb_data_exports_today += 1
        db.commit()

@routerGDPR.delete(
    "/delete",
    summary="Request for datas deletion"
)
def request_delete(db: Annotated[Session, Depends(get_db)], token: str, user: Annotated[Session, Depends(get_user_from_token)]):
    delete_all_sessions(token, db)
    delete_user(user, db)
    from_thread.run(mail_deletion(user))
    #il faut que ca renvoie une erreur gaducurt sinon ca va push et si ca push alors que erruer paul sera pas content 
    db.commit()


