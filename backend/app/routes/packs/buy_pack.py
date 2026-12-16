from typing import Annotated
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.models import Users
from app.models.base import get_db
from app.schemas.Cards import Card_user_schema
from app.routes.auth.auth import get_current_user
from app.routes.packs.packs import unpack
from app.routes.packs.packs import routerPacks
from fastapi import BackgroundTasks

@routerPacks.get(
    "/buy",
    response_model=list[Card_user_schema],
    summary="Purchase and open a card pack",
    description="""
Opens a standard pack and grants 10 unique random cards sorted by rarity (`colors` from `0` to `4`), with a 1-in-20 chance per card to be shiny.

**Header required:**
`Authorization: Bearer <TOKENSHASH>`
""",
)
def buy_pack(current_user: Annotated[Users, Depends(get_current_user)],  db: Annotated[Session, Depends(get_db)], task: BackgroundTasks):
    #api crypto
    cards = unpack(current_user, False, db, task)
    cards.sort(key=lambda x: x.card.colors)
    return cards