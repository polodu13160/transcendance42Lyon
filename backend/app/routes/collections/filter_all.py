from typing import Annotated

from fastapi import Depends, Query
from sqlalchemy.orm import Session

from app.models import Users
from app.models.base import get_db
from app.routes.auth.auth import get_current_user
from app.routes.collections.collections import (
    CollectionFilterParamsAllCards,
    routerCollections,
    select_cards_with_filters,
)
from app.schemas.Cards import Card_schema


@routerCollections.get(
    "/filter/all",
    response_model=list[Card_schema],
    summary="Filter all catalog cards",
    description="""
Retrieves a paginated and sorted list of cards from the global catalog matching the specified filter criteria.

### Query Parameters
* **franchise**: Filter by franchise name.
* **name**: Filter by card name.
* **genre**: Filter by game genre.
* **colors**: Filter by exact color ID.
* **is_shiny / is_dlc**: Filter by card attributes.
* **way**: `asc` or `desc`, ordered by franchise name.
* **limit**: Maximum number of cards returned per page (default: `20`).
* **offset**: Page index multiplier (`limit * offset`, default: `0`).

**Header required:**
`Authorization: Bearer <TOKENSHASH>`
""",
)
def print_all_collection_filters(Filters: Annotated[CollectionFilterParamsAllCards, Query()], 
                                 current_user: Annotated[Users, Depends(get_current_user)], 
                                 db: Annotated[Session, Depends(get_db)]):
    sql = select_cards_with_filters(Filters)
    rows = db.scalars(sql).all()
    return rows
