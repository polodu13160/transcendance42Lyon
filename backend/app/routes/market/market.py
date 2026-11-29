from typing import Annotated
from fastapi import HTTPException, status, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.models import Users, Cards, Get_Exchanges
from app.models.base import get_db
from app.routes.collections.collections import filter, CollectionFilterParams
from fastapi import APIRouter

routerMarkets = APIRouter(
    prefix="/market",
    responses={404: {"page": "Not found"}},
)


def select_cards(Filters: CollectionFilterParams, current_user: Users):
    sql = (select(Get_Exchanges, Cards).join(Cards, Cards.id_card == Get_Exchanges.id_card)).where(Get_Exchanges.id_user != current_user.id_user).where(Get_Exchanges.is_auction == True)
    sql = filter(sql, Filters)
    return sql


def get_existed_card(id_getexchange: int, db: Annotated[Session, Depends(get_db)] ) -> Get_Exchanges:
    card = db.scalar(select(Get_Exchanges).where(Get_Exchanges.id_getexchanges == id_getexchange).where(Get_Exchanges.is_auction == True))
    if card is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="card is not existed or not auction",
        )
    return card