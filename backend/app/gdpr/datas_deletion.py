from sqlalchemy.orm import Session
from fastapi import APIRouter, Depends
# from app.auth.sessions import get_user_from_token
from app.models.base import get_db
from typing import Annotated
# from app.routes.gdpr.export_datas_request import routerGDPR
from app.auth.sessions import delete_session
from app.models.classes.Users import Users
from app.auth.delete_user import delete_user
from app.gdpr.mail_deletion import mail_deletion
# from app.routes.auth.auth import get_current_user, oauth2_scheme

# @routerGDPR.delete(
#     "/delete",
#     summary="Request for datas deletion"
# )
async def request_delete(db: Annotated[Session, Depends(get_db)], token: str, user: Users):
    # print("test deletion\n")
    delete_session(token, db)
    # print("DELETE SESSION\n")
    await mail_deletion(user)
    delete_user(user, db)
    print("DELETE USER\n")


