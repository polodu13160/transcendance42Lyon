from sqlalchemy.orm import Session
from fastapi import APIRouter, Depends
from app.auth.sessions import get_user_from_token
from app.models.base import get_db
from typing import Annotated
from app.gdpr.mail_export import mail_export
from app.models.classes.Users import Users
from app.auth.delete_user import delete_user
from app.gdpr.mail_deletion import mail_deletion
from app.auth.sessions import delete_session

routerGDPR = APIRouter(
    prefix="/gdpr"
)

@routerGDPR.post(
    "/export",
    summary="Request for export datas",
)
async def request_export(user: Annotated[Session, Depends(get_user_from_token)]):
    if user.is_email_verified:
        await mail_export(user)
    print("test request export")

@routerGDPR.delete(
    "/delete",
    summary="Request for datas deletion"
)
async def request_delete(db: Annotated[Session, Depends(get_db)], token: str, user: Annotated[Session, Depends(get_user_from_token)]):
    delete_session(token, db)
    await mail_deletion(user)
    delete_user(user, db)
