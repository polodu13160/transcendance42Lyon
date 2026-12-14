from typing import Annotated
from fastapi import Depends, Query, WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session

from app.models.base import get_db
from app.routes.market.market import routerMarkets, select_cards
from app.models import Users
from fastapi import HTTPException, status
from app.routes.collections.collections import CollectionFilterParams
from app.schemas.Cards import Card_user_schema
from fastapi.encoders import jsonable_encoder
from app.auth.sessions import get_user_from_token
from app.routes.market.market import manager, FiltersAndTokens 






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
        if user is None:
            await websocket.close(code=1008, reason="Not authenticated")
        return
    sql = select_cards(Filters, user)
    rows = db.execute(sql).all()
    if not rows:
        await websocket.accept()
        await websocket.close(code=4000, reason="no data")
        return

    cards_manager = {
        exchange.id_getexchanges: Card_user_schema(card=card,
                                                   card_user=exchange)
        for exchange, card in rows
    }
    await manager.connect(websocket, cards_manager)
    await websocket.send_json(jsonable_encoder(list(cards_manager.values())))

    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)
