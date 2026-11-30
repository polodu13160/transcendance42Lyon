from typing import Annotated

from fastapi import Depends
from sqlalchemy.orm import Session

from app.models import Get_Exchanges
from app.models.base import get_db
from app.routes.collections.collections import routerCollections, get_owned_card

@routerCollections.delete(
    "/sell/{id_getexchange}",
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
    card_name = card_exchange.card.name
    exchange_value = card_exchange.card.value_exchange
    db.delete(card_exchange)
    db.commit()
    return {"card_name": card_name, "value_account_crypto": exchange_value}
