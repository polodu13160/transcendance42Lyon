from typing import Annotated

from fastapi import Depends
from sqlalchemy.orm import Session

from app.models import Users
from app.models.base import get_db
from app.routes.auth.auth import get_current_user
from app.routes.collections.collections import (
    routerCollections,
    Completed_Franchises,
    count_cards_by_franchise, 
    count_cards_by_franchise_user)




@routerCollections.get(
    "/completed_franchises",
    response_model=list[Completed_Franchises],
    summary="Franchise completion progress",
    description="""
Returns the authenticated user's collection progress for each franchise in which they own at least one card.

* **franchise**: Name of the franchise.
* **total_user**: Number of cards from this franchise owned by the user.
* **total_all**: Total number of cards available in the catalog for this franchise.

**Header required:**
`Authorization: Bearer <TOKENSHASH>`
""",
)
def print_completed_franchise(
    current_user: Annotated[Users, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    totals_by_franchise = dict(count_cards_by_franchise(db))
    user_franchises = count_cards_by_franchise_user(current_user, db)

    return [
        Completed_Franchises(
            franchise=franchise,
            total_user=nb,
            total_all=totals_by_franchise.get(franchise),
        )
        for franchise, nb in user_franchises
    ]
