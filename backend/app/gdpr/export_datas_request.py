# from app.models import Users
# from sqlalchemy import select
# from app.set_mail.set_mail import mail_conf
from sqlalchemy.orm import Session
from fastapi import APIRouter, Depends
from app.auth.sessions import get_user_from_token
from app.models.base import get_db
from typing import Annotated
from app.gdpr.mail_export import mail_export
import asyncio

# routerGDPR = APIRouter(
#     prefix="/gdpr"
# )

# @routerGDPR(
#     "/export",
#     summary="Request for export datas",
# )
async def request_export(db: Annotated[Session, Depends(get_db)], user: Annotated[Session, Depends(get_user_from_token)]):
    if user.is_email_verified:
        await mail_export(db, user)
    print("test request export")
    # return
