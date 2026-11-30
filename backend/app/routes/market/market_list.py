from typing import Annotated
from fastapi import Depends, Query
from sqlalchemy.orm import Session

from app.models.base import get_db
from app.routes.market.market import routerMarkets, select_cards
from app.routes.auth.auth import get_current_user
from app.models import Users

from app.routes.collections.collections import CollectionFilterParams
from app.schemas.Cards import Card_user_schema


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
