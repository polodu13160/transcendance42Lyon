from typing import Annotated
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.models import Users
from app.models.base import get_db
from app.schemas.Cards import Card_user_schema
from app.routes.auth.auth import get_current_user
from app.routes.packs.packs import unpack

from pydantic import BaseModel
from app.models import Users, Cards, Get_Exchanges
from app.schemas.Cards import Card_user_schema
from sqlalchemy import select
from app.schemas.colors import Colors
import random
import datetime
from datetime import timezone
from sqlalchemy.orm import Session
from fastapi import APIRouter, HTTPException, status 
from app.core.func_call_api_crypto.func import update_leaderboard , EnumLeaderBoard
import requests


routerWallet = APIRouter(
    prefix="/wallet",
    responses={404: {"page": "Not found"}},
)


@routerWallet.post(
    "/wallet_to_nickname",
    response_model=list[str],
    summary="change wallet adress to nickname",
    description="""
change wallet adress to nickname for leaderboard, in the same order in body send.

**Header required:**
`Authorization: Bearer <TOKENSHASH>`
""",
)
def wallet_to_nickname(wallets: list[str], current_user: Annotated[Users, Depends(get_current_user)],  db: Annotated[Session, Depends(get_db)]):
    #api crypto
    list_username: list[str] = []
    for wallet in wallets: 
        wallet_user = db.scalar(
            select(Users).where(Users.address_wallet == wallet)
        )
        if wallet_user is not None:
            list_username.append(wallet_user.nick_name)
        else :
             list_username.append("none")
    return list_username
