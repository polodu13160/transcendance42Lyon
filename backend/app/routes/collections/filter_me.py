from typing import Annotated

from fastapi import Depends, Query
from sqlalchemy.orm import Session

from app.models import Users
from app.models.base import get_db
from app.routes.auth.auth import get_current_user
from app.schemas.Cards import Card_user_schema
from app.routes.collections.collections import (routerCollections,
                                                select_cards_user_with_filters,
                                                CollectionFilterParams)


@routerCollections.get(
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
* **way**: Sort direction (`asc` or `desc`), ordered by date acquisition.
* **limit**: Maximum number of cards returned per page (default: `20`).
* **offset**: Page index multiplier (`limit * offset`, default: `0`).

**Header required:**
`Authorization: Bearer <TOKENSHASH>`
""")
def print_me_collection_filters(Filters: Annotated[CollectionFilterParams, Query()],
                                current_user: Annotated[Users, Depends(get_current_user)],
                                db: Annotated[Session, Depends(get_db)]):
    sql = select_cards_user_with_filters(Filters, current_user)
    rows = db.execute(sql).all()
    cards_user = []
    for exchange, card in rows:
        cards_user.append(Card_user_schema(card=card, card_user=exchange))

    return cards_user
