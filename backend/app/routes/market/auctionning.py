from typing import Annotated
from fastapi import Depends, Query
from sqlalchemy.orm import Session

from app.models.base import get_db
from app.routes.market.market import routerMarkets
from app.routes.auth.auth import get_current_user
from app.routes.collections.collections import get_owned_card
from app.models import Get_Exchanges, Users
import datetime
from datetime import timezone
from fastapi import HTTPException, status
    
@routerMarkets.put(
    "/auctionning",
    summary="auctionning card",
    response_model=dict,
    description="""
user put card to auction, the delay is `5min`, the min `value bet` is `1`, and the limit is `1000000`.

* **id_card_user**: card_id of user.
* **value_min**: int

**Header required:**
`Authorization: Bearer <TOKENSHASH>`
""",)
def auctionning_card(value_min: Annotated[int, Query(ge=1, le=1000000)],
                     current_user: Annotated[Users, Depends(get_current_user)], 
                     card_exchange: Annotated[Get_Exchanges, Depends(get_owned_card)], 
                     db: Annotated[Session, Depends(get_db)],):
    if (card_exchange.is_auction == True):
        raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="card already auction",
                )
    card_exchange.auction_bet = value_min
    card_exchange.is_auction = True
    card_exchange.is_finish_auction = False
    card_exchange.time_created_auction = datetime.datetime.now(timezone.utc)
    card_exchange.time_limit_auction = datetime.datetime.now(timezone.utc) + datetime.timedelta(minutes=5)
    db.add(card_exchange)
    db.commit()
    return {"id_card": card_exchange.id_card, "date_limit": card_exchange.time_limit_auction.strftime("%d/%m/%Y, %H:%M:%S")}
