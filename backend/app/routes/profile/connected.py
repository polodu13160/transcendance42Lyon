from typing import Annotated
from fastapi import Depends
from sqlalchemy.orm import Session
from app.models import Users
from app.models.base import get_db
from app.schemas.Cards import Card_user_schema
from app.routes.auth.auth import get_current_user
from app.routes.packs.packs import unpack
from app.routes.packs.packs import routerPacks
from fastapi import BackgroundTasks
from app.routes.profile.profile import  routerProfile

@routerProfile.get(
    "/is_connected",
    summary="For Blockchain, know when user connected"
)
def has_connected(wallet : str, secret_key_crypto: str ,current_user: Annotated[Users, Depends(get_current_user)],  db: Annotated[Session, Depends(get_db)]):
    pass


@routerProfile.get(
    "/is_disconnected",
    summary="For Blockchain, know when user disconnected",
)
def has_disconnected(wallet : str, secret_key_crypto: str ,current_user: Annotated[Users, Depends(get_current_user)],  db: Annotated[Session, Depends(get_db)]):
    pass

