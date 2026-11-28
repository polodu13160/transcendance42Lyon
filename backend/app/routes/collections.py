from pydantic import BaseModel, EmailStr, Field, ConfigDict,TypeAdapter,PrivateAttr, ValidationError, model_validator
from typing import Annotated
from fastapi import HTTPException, status, Request
from app.models import Users, Cards, Get_Exchanges
from app.schemas.Cards import Card_user_schema, Card_schema
import datetime
from app.auth.auth import mailAuth, nicknameAuth, create_user
from fastapi import APIRouter, Depends
from sqlalchemy import select, func, cast, String
from sqlalchemy.exc import IntegrityError
from app.models.base import SessionLocal
from app.routes.auth import get_current_user
import enum
from app.models import Get_Exchanges

import datetime
from app.schemas.colors import Colors
import random
from datetime import timezone
from sqlalchemy.orm import Session
from app.models.base import get_db
from fastapi import Query
from collections import Counter

from enum import StrEnum

class ModelSort(StrEnum):
    franchise = "franchise"
    name_card = "name_card"
    genre = ""

class EnumWay(StrEnum):
    asc = 'asc'
    desc = 'desc'



# POST /api/v1/auth/login


routerCollection = APIRouter(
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


class CollectionFilterParams(BaseModel):
    franchise: str | None = None
    name: str | None = None
    way: EnumWay = EnumWay.asc           
    is_shiny: bool | None = None   
    is_dlc: bool | None = None
    genre: str | None = None
    colors: int | None = None       
    limit: int = Field(default=20, description="limit by page")
    offset: int = 0

def filter(sql, Filters: CollectionFilterParams):
    if Filters.franchise is not None:
        sql = sql.where(Cards.name_franchise.ilike(f"{Filters.franchise}"))
    if Filters.name is not None:
        sql = sql.where(Cards.name.ilike(f"%{Filters.name}%"))
    if Filters.is_shiny is not None:
        sql = sql.where(Get_Exchanges.is_shiny == Filters.is_shiny)
    if Filters.is_dlc is not None:
        if (Filters.is_dlc is True):
            sql = sql.where(Cards.game_type == 1)
        else:
            sql = sql.where(Cards.game_type != 1)
    if Filters.genre is not None:
        sql = sql.where(cast(Cards.genre, String).ilike(f"%{Filters.genre}%"))
    if Filters.colors is not None:
        sql = sql.where(Cards.colors == Filters.colors)

    order_col = Cards.name_franchise.desc() if Filters.way == "desc" else Cards.name_franchise.asc()
    sql = sql.order_by(order_col).limit(Filters.limit).offset(Filters.limit * Filters.offset)
    return sql



def select_cards_user_with_filters(Filters: CollectionFilterParams, current_user: Users):
    sql = (select(Get_Exchanges, Cards).join(Cards, Cards.id_card == Get_Exchanges.id_card).where(Get_Exchanges.id_user == current_user.id_user))
    sql = filter(sql, Filters)
    return sql

def select_cards_with_filters( Filters: CollectionFilterParams):
    sql = select(Cards)
    sql = filter(sql, Filters=CollectionFilterParams)

    order_col = Cards.name_franchise.desc() if Filters.way == "desc" else Cards.name_franchise.asc()
    sql = sql.order_by(order_col).limit(Filters.limit).offset(Filters.limit * Filters.offset)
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


@routerCollection.get(
    "/filter/me",
    response_model=list[Card_user_schema],
    summary="Filter user's collection",
    description="""
Retrieves a paginated and sorted list of cards owned by the authenticated user matching the specified filter criteria.

### Query Parameters
* **franchise**: Filter by franchise name.
* **name**: Filter by card name.
* **genre**: Filter by game genre.
* **colors**: Filter by exact color ID.
* **is_shiny / is_dlc**: Filter by card or ownership attributes.
* **way**: Sort direction (`asc` or `desc`), ordered by franchise name.
* **limit**: Maximum number of cards returned per page (default: `20`).
* **offset**: Page index multiplier (`limit * offset`, default: `0`).

**Header required:**
`Authorization: Bearer <TOKENSHASH>`
""")
def print_me_collection_filters(Filters: Annotated[CollectionFilterParams, Query()], current_user: Annotated[Users, Depends(get_current_user)], db: Annotated[Session, Depends(get_db)]):
    sql = select_cards_user_with_filters(Filters, current_user)
    rows = db.execute(sql).all()
    cards_user = []
    for exchange, card in rows:
        cards_user.append(Card_user_schema(card=card, card_user=exchange))

    return cards_user

@routerCollection.get(
    "/filter/all",
    response_model=list[Card_schema],
    summary="Filter all catalog cards",
    description="""
Retrieves a paginated and sorted list of cards from the global catalog matching the specified filter criteria.

### Query Parameters
* **franchise**: Filter by franchise name.
* **name**: Filter by card name.
* **genre**: Filter by game genre.
* **colors**: Filter by exact color ID.
* **is_shiny / is_dlc**: Filter by card attributes.
* **way**: `asc` or `desc`, ordered by franchise name.
* **limit**: Maximum number of cards returned per page (default: `20`).
* **offset**: Page index multiplier (`limit * offset`, default: `0`).

**Header required:**
`Authorization: Bearer <TOKENSHASH>`
""",
)
def print_all_collection_filters(Filters: Annotated[CollectionFilterParams, Query()], current_user: Annotated[Users, Depends(get_current_user)], db: Annotated[Session, Depends(get_db)]):
    sql = select_cards_with_filters(Filters)
    rows = db.scalars(sql).all()
    return rows


class Completed_Franchises(BaseModel):
    franchise: str
    total_user: int
    total_all: int


@routerCollection.get(
    "/completed_franchises",
    response_model=list[Completed_Franchises],
    summary="Franchise completion progress",
    description="""
Returns the authenticated user's collection progress for each franchise in which they own at least one card.

* **franchise**: Name of the franchise.
* **total_user**: Number of cards from this franchise owned by the user.
* **total_all**: Total number of cards available in the catalog for this franchise.

**Header required:**
`Authorization: Bearer <TOKENSHASH>`
""",
)
def print_completed_franchise(
    current_user: Annotated[Users, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    totals_by_franchise = dict(count_cards_by_franchise(db))
    user_franchises = count_cards_by_franchise_user(current_user, db)

    return [
        Completed_Franchises(
            franchise=franchise,
            total_user=nb,
            total_all=totals_by_franchise.get(franchise),
        )
        for franchise, nb in user_franchises
    ]




def get_owned_card(id_card_user: int, current_user: Annotated[Users, Depends(get_current_user)], db: Annotated[Session, Depends(get_db)] ) -> Get_Exchanges:
    card = db.scalar(select(Get_Exchanges).where(Get_Exchanges.id_user == current_user.id_user).where(Get_Exchanges.id_getexchanges == id_card_user))
    if card is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not own this card",
        )
    return card

@routerCollection.put(
    "/add_or_remove_favorites/{id_card_user}",
    summary="Toggle favorite status on an owned card",
    description="""
Toggles the `is_favorite` flag (`true`/`false`) for a specific card instance in the authenticated user's collection.

> **Important:** `id_card_user` refers to the user's card ownership record ID (`id_getexchanges` / `card_user.id_getexchanges`), **not** the generic catalog card ID (`id_card`).

### Path Parameters
* **id_card_user**: Unique ID of the owned card instance (`id_getexchanges`).

**Header required:**
`Authorization: Bearer <TOKENSHASH>`
""",
)
def favorite(
    card_exchange: Annotated[Get_Exchanges, Depends(get_owned_card)],
    db: Annotated[Session, Depends(get_db)],
):
    card_exchange.is_favorite = not card_exchange.is_favorite
    db.commit()
    return {"id_card": card_exchange.id_card, "is_favorite": card_exchange.is_favorite}


@routerCollection.delete(
    "/sell/{id_card_user}",
    summary="Sell an owned card",
    description="""
Removes a specific card instance from the authenticated user's collection and returns its exchange value.

> **Important:** `id_card_user` refers to the user's card ownership record ID (`id_getexchanges` / `card_user.id_getexchanges`), **not** the generic catalog card ID (`id_card`).

### Path Parameters
* **id_card_user**: Unique ID of the owned card instance (`id_getexchanges`).

**Header required:**
`Authorization: Bearer <TOKENSHASH>`
""",
)
def sell_card(
    card_exchange: Annotated[Get_Exchanges, Depends(get_owned_card)],
    db: Annotated[Session, Depends(get_db)],
):
    #appel offre crypto sur value exchange
    db.delete(card_exchange)
    db.commit()
    return {"id_card": card_exchange.id_card, "value_account_crypto": card_exchange.card.value_exchange}
    


    

#     # https://pydantic.dev/docs/validation/dev/concepts/validators/




# @routerCollection.get(
#     "",
#     description="""

# **Header required:**
# `Authorization: Bearer <TOKENSHASH>`"""
# )
# async def print_collection(request:Request, current_user: Annotated[Users, Depends(get_current_user)]):
#     with SessionLocal as session:
#         query = select(Get_Exchanges).join(Cards, Get_Exchanges.id_card == Cards.id_card).filter(Get_Exchanges.id_user == current_user.id_user)
#         for sort in sort_by:
#             if (sort.keys() == ModelSort.franchise):
#                 query.filter(Cards.name_franchise == sort)
#             elif (sort.keys() == ModelSort.is_shiny):
#                 value:bool = strtobool(sort)
#                 query.filter(Get_Exchanges.is_shiny == value)
#             elif (sort.keys() == ModelSort.colors):
#                 query.filter(Cards.colors == sort)
#         get_exchanges_cards = session.scalars(query)
#         print(get_exchanges_cards) 

        

