from typing import Annotated
from fastapi import Depends, Query, WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session

from app.models.base import get_db
from app.routes.market.market import routerMarkets, select_cards
from app.routes.auth.auth import check_auth
from app.models import Users
from fastapi import HTTPException, status
from app.routes.collections.collections import CollectionFilterParams
from app.schemas.Cards import Card_user_schema
from fastapi.encoders import jsonable_encoder
from app.auth.sessions import get_user_from_token


class ConnectionManager:
    def __init__(self):
        self.active_connections: dict[WebSocket, dict[int, Card_user_schema]] = {}
        self.init = True

    async def connect(self, websocket: WebSocket,
                      cards_user: dict[int, Card_user_schema]):
        await websocket.accept()
        self.active_connections[websocket] = cards_user

    def disconnect(self, websocket: WebSocket):
        self.active_connections.pop(websocket)

    async def update_card(self, card_user_update: Card_user_schema):
        conn: WebSocket
        user_cards: dict[int, Card_user_schema]
        for conn, user_cards in list(self.active_connections.items()):
            if (card_user_update.card_user.id_getexchanges in user_cards):
                user_cards[card_user_update.card_user.id_getexchanges] = card_user_update
                await conn.send_json(jsonable_encoder(list(user_cards.values())))


manager = ConnectionManager()


class FiltersAndTokens(CollectionFilterParams):
    token: str





@routerMarkets.get(
    "/ws/list",
    summary="Check cards auctioning (WebSocket Documentation)",
    response_model=list[Card_user_schema],
    description="""
**Documentation only — Do not call via HTTP GET.**

Connect via WebSocket to this exact endpoint use method rfc ws

Available filters are identical to the collection endpoint (except `order by asc or desc ` for limit time card market).

**Required query parameter:**
* `token`: `<TOKENSHASH>`
""",
)
def nothing(
    Filters: Annotated[FiltersAndTokens, Query()],
):
    return []

@routerMarkets.websocket(
    "/ws/list")
async def auctionning_card(Filters: Annotated[FiltersAndTokens, Query()],
                           websocket: WebSocket,
                           db: Annotated[Session, Depends(get_db)]):
    user =  get_user_from_token(Filters.token, db)
    if user == None:
        raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Not authenticated",
                    headers={"WWW-Authenticate": "Bearer"},
                )
    sql = select_cards(Filters, get_user_from_token(Filters.token, db))
    rows = db.execute(sql).all()
    if not rows:
        await websocket.accept()
        await websocket.close(code=4000, reason="no data")
        return

    cards_manager = {
        exchange.id_getexchanges: Card_user_schema(card=card,
                                                   card_user=exchange)
        for card, exchange in rows
    }

    await manager.connect(websocket, cards_manager)
    await websocket.send_json(jsonable_encoder(list(cards_manager.values())))

    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)
