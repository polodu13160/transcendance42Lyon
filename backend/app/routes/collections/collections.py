from enum import StrEnum
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import String, cast, func, select
from sqlalchemy.orm import Session

from app.models import Cards, Get_Exchanges, Users
from app.models.base import get_db
from app.routes.auth.auth import get_current_user
from app.routes.utils import replace_for_research

class ModelSort(StrEnum):
    franchise = "franchise"
    name_card = "name_card"
    genre = ""

class EnumWay(StrEnum):
    asc = 'asc'
    desc = 'desc'



# POST /api/v1/auth/login

routerCollections = APIRouter(
    prefix="/collection",
    responses={404: {"page": "Not found"}},
)

def strtobool (val):
    """Convert a string representation of truth to true (1) or false (0).
    True values are 'y', 'yes', 't', 'true', 'on', and '1'; false values
    are 'n', 'no', 'f', 'false', 'off', and '0'.  Raises ValueError if
    'val' is anything else.
    """
    val = val.lower()
    if val in ('y', 'yes', 't', 'true', 'on', '1'):
        return 1
    elif val in ('n', 'no', 'f', 'false', 'off', '0'):
        return 0
    else:
        raise ValueError(f"invalid truth value {val}")

class Completed_Franchises(BaseModel):
    franchise: str
    total_user: int
    total_all: int

class CollectionFilterParams(BaseModel):
    franchise: str | None = None
    name: str | None = None
    way: EnumWay = EnumWay.desc           
    is_shiny: bool | None = None   
    is_dlc: bool | None = None
    genre: str | None = None
    colors: int | None = None       
    limit: int = Field(default=20, description="limit by page")
    offset: int = 0


class CollectionFilterParamsAllCards(BaseModel):
    franchise: str | None = None
    name: str | None = None
    way: EnumWay = EnumWay.desc            
    is_dlc: bool | None = None
    genre: str | None = None
    colors: int | None = None       
    limit: int = Field(default=20, description="limit by page")
    offset: int = 0

def filter(sql, Filters: CollectionFilterParamsAllCards | CollectionFilterParams):
    if Filters.franchise is not None:
        escaped = replace_for_research(Filters.franchise)
        sql = sql.where(Cards.name_franchise.ilike(f"{escaped}", escape="\\"))
    if Filters.name is not None:
        escaped = replace_for_research(Filters.name)
        sql = sql.where(Cards.name.ilike(f"%{escaped}%", escape="\\"))
    if hasattr(Filters, "is_shiny") is True and Filters.is_shiny is not None:
        sql = sql.where(Get_Exchanges.is_shiny == Filters.is_shiny)
    if Filters.is_dlc is not None:
        if (Filters.is_dlc is True):
            sql = sql.where(Cards.game_type == 1)
        else:
            sql = sql.where(Cards.game_type != 1)
    if Filters.genre is not None:
        escaped = replace_for_research(Filters.genre)
        sql = sql.where(cast(Cards.genre, String).ilike(f"%{escaped}%", escape="\\"))
    if Filters.colors is not None:
        sql = sql.where(Cards.colors == Filters.colors)
    return sql



def select_cards_user_with_filters(Filters: CollectionFilterParams, current_user: Users):
    sql = (select(Get_Exchanges, Cards).join(Cards, Cards.id_card == Get_Exchanges.id_card).where(Get_Exchanges.id_user == current_user.id_user).where(Get_Exchanges.is_auction == False))
    sql = filter(sql, Filters)
    order_col = (Get_Exchanges.time_acquisition.desc(), Cards.id_card.asc())  if Filters.way == EnumWay.desc else (Get_Exchanges.time_acquisition.asc(), Cards.id_card.asc())
    sql = sql.order_by(*order_col).limit(Filters.limit).offset(Filters.limit * Filters.offset)
    return sql

def select_cards_with_filters(Filters: CollectionFilterParams):
    sql = select(Cards)
    sql = filter(sql, Filters)

    order_col = (Cards.name_franchise.desc(), Cards.id_card.asc()) if Filters.way == EnumWay.desc else (Cards.name_franchise.asc(), Cards.id_card.asc())
    sql = sql.order_by(*order_col).limit(Filters.limit).offset(Filters.limit * Filters.offset)
    return sql



def count_cards_by_franchise_user(current_user: Users, db: Session):
    sql = (
        select(Cards.name_franchise, func.count(Cards.id_card).label("count"))
        .join(Get_Exchanges, Cards.id_card == Get_Exchanges.id_card)
        .where(Get_Exchanges.id_user == current_user.id_user)
    )
    return db.execute(sql.group_by(Cards.name_franchise)).all()

def count_cards_by_franchise(db: Session):
    sql = (
        select(Cards.name_franchise, func.count(Cards.id_card).label("count"))
    )
    return db.execute(sql.group_by(Cards.name_franchise)).all()




def get_owned_card(id_getexchange: int, current_user: Annotated[Users, Depends(get_current_user)], db: Annotated[Session, Depends(get_db)] ) -> Get_Exchanges:
    card = db.scalar(select(Get_Exchanges).where(Get_Exchanges.id_user == current_user.id_user).where(Get_Exchanges.id_getexchanges == id_getexchange))
    if card is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not own this card",
        )
    return card




#     # https://pydantic.dev/docs/validation/dev/concepts/validators/
