from typing import Annotated
from fastapi import HTTPException, status, Depends
from sqlalchemy import cast, select, String
from sqlalchemy.orm import Session
from app.models import Users, Cards, Get_Exchanges, UserSession
from app.models.base import get_db
from app.routes.collections.collections import filter, CollectionFilterParams
from typing import Annotated
from fastapi import Depends, WebSocket
from sqlalchemy.orm import Session
from app.schemas.Cards import Card_user_schema
from fastapi.encoders import jsonable_encoder
from app.auth.sessions import get_user_from_token
from sqlalchemy.ext.asyncio import AsyncSession
import hashlib

from fastapi import APIRouter

routerMarkets = APIRouter(
    prefix="/market",
    responses={404: {"page": "Not found"}},
)




class ConnectionManager:
    def __init__(self):
        self.active_connections: dict[WebSocket, dict[int, Card_user_schema]] = {}
        self.init = True

    async def connect(self, websocket: WebSocket,
                      cards_user: dict[int, Card_user_schema]):
        self.active_connections[websocket] = cards_user

    async def user_by_token(self, websocket: WebSocket, db: AsyncSession):
        token = await websocket.receive_text()
        user = await db.scalar(select(Users).join(UserSession,
                                                  Users.id_user ==
                                                  UserSession.user_id).where(
            UserSession.token_hash == hashlib.sha256(token.encode())
            .hexdigest()))
        
        if (user is None):
            await websocket.close(code=1008, reason="Not authenticated")
            return None
        else:
            return user

    def disconnect(self, websocket: WebSocket):
        self.active_connections.pop(websocket, None)

    async def update_card(self, card_user_update: Card_user_schema):
        conn: WebSocket
        user_cards: dict[int, Card_user_schema]
        for conn, user_cards in list(self.active_connections.items()):
            if (card_user_update.card_user.id_getexchanges in user_cards):
                user_cards[card_user_update.card_user.id_getexchanges] = card_user_update
                try:
                    await conn.send_json(jsonable_encoder(list(user_cards.values())))
                except Exception as e:
                    print("ws update error:", e)
                    self.disconnect(conn)


manager = ConnectionManager()


class FiltersAndTokens(CollectionFilterParams):
    token: str



def filter_market(sql, Filters: CollectionFilterParams):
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

    order_col = Get_Exchanges.time_limit_auction.desc() if Filters.way == "desc" else Get_Exchanges.time_limit_auction.asc()
    sql = sql.order_by(order_col).limit(Filters.limit).offset(Filters.limit * Filters.offset)
    return sql


def select_cards(Filters: CollectionFilterParams, current_user: Users):
    sql = (select(Get_Exchanges, Cards).join(Cards, Cards.id_card == Get_Exchanges.id_card)).where(Get_Exchanges.id_user != current_user.id_user).where(Get_Exchanges.is_auction == True)
    sql = filter_market(sql, Filters)
    return sql


def get_existed_card(id_getexchange: int, db: Annotated[Session, Depends(get_db)] ) -> Get_Exchanges:
    card = db.scalar(select(Get_Exchanges).where(Get_Exchanges.id_getexchanges == id_getexchange).where(Get_Exchanges.is_auction == True))
    if card is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="card is not existed or not auction",
        )
    return card