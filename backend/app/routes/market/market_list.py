from typing import Annotated
from fastapi import Depends, Query, WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session

from app.models.base import SessionLocalAssync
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

for the first connection, please Kaissot, send the token in just text okey, its okey or 67 ??


Available filters are identical to the collection endpoint (except `order by asc or desc ` for limit time card market).

**Required first connection**
*     token *
no use just, please just token
""",
)
def nothing(
    Filters: Annotated[CollectionFilterParams, Query()],
):
    return []

@routerMarkets.websocket(
    "/ws/list")
async def auctionning_card(Filters: Annotated[CollectionFilterParams, Query()],
                           websocket: WebSocket):
    init: bool = True

    # if user == None:
    #     if user is None:
    #         await websocket.close(code=1008, reason="Not authenticated")
    #     return
    try:
        while True:
            if init is True:
                await websocket.accept()
                async with SessionLocalAssync() as db:
                    user = await manager.user_by_token(websocket, db)
                    if user is None:
                        return
                    sql = select_cards(Filters, user)
                    result = await db.execute(sql)
                    rows = result.all()
                    if not rows:
                        await websocket.close(code=4000, reason="no data")
                        return
                    cards_manager = {
                        exchange.id_getexchanges: Card_user_schema(card=card,
                                                               card_user=exchange)
                        for exchange, card in rows
                        }
                await manager.connect(websocket, cards_manager)
                await websocket.send_json(jsonable_encoder(list(cards_manager.values())))
                init = False
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception as exc:
        print("WS /ws/list error:", exc)
        manager.disconnect(websocket)
        try:
            await websocket.close(code=1011, reason="Internal error")
        except Exception:
            pass

