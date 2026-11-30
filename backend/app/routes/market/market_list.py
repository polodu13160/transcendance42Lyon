from typing import Annotated
from fastapi import Depends, Query, WebSocket
from sqlalchemy.orm import Session

from app.models.base import get_db
from app.routes.market.market import routerMarkets, select_cards
from app.routes.auth.auth import get_current_user
from app.models import Users

from app.routes.collections.collections import CollectionFilterParams
from app.schemas.Cards import Card_user_schema



class ConnectionManager:
    def __init__(self):
        self.active_connections: dict[WebSocket, dict[int, Card_user_schema]] = []

    async def connect(self, websocket: WebSocket,
                      cards_user: dict[int, Card_user_schema]):
        await websocket.accept()
        self.active_connections[websocket] = cards_user

    def disconnect(self, websocket: WebSocket):
        self.active_connections.pop(websocket)

    async def update_card(self, ):
        
        await websocket.send_json()

    async def broadcast(self, message: str):
        for connection in self.active_connections:
            await connection.send_text(message)






@routerMarkets.get(
    "/list",
    summary="Check cards auctionning",
    response_model= list[Card_user_schema],
    description="""
user can filters for choice the good card in auction, the filters is similary with collection

**Header required:**
`Authorization: Bearer <TOKENSHASH>`
""",)
def auctionning_card(Filters:Annotated[CollectionFilterParams, Query()] ,  current_user:Annotated[Users, Depends(get_current_user)],
                     db: Annotated[Session, Depends(get_db)]):
    sql = select_cards(Filters, current_user)
    rows = db.execute(sql).all()
    cards_user = []
    for exchange, card in rows:
        cards_user.append(Card_user_schema(card=card, card_user=exchange))
    return cards_user
