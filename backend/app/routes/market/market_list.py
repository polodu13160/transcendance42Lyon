from typing import Annotated
from fastapi import Depends
from sqlalchemy.orm import Session

from app.models.base import get_db
from app.routes.market.market import routerMarket, select_cards

from app.routes.collections.collections import CollectionFilterParams
from app.schemas.Cards import Card_user_schema


@routerMarket.get(
    "",
    summary="Check cards auctionning",
    response_model= list[Card_user_schema],
    description="""
user can filters for choice the good card in auction, the filters is similary with collection

**Header required:**
`Authorization: Bearer <TOKENSHASH>`
""",)
def auctionning_card(Filters: CollectionFilterParams, 
                     db: Annotated[Session, Depends(get_db)]):
    sql = select_cards(Filters)
    rows = db.execute(sql).all()
    cards_user = []
    for exchange, card in rows:
        cards_user.append(Card_user_schema(card=card, card_user=exchange))
    return cards_user
