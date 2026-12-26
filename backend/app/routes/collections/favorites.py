from enum import StrEnum
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status, status
from pydantic import BaseModel, Field
from sqlalchemy import String, cast, func, select
from sqlalchemy.orm import Session

from app.models import Cards, Get_Exchanges, Users
from app.models.base import get_db
from app.routes.auth.auth import get_current_user
from app.routes.collections.collections import routerCollections
@routerCollections.put(
    "/add_or_remove_favorites/{id_getexchange}",
    summary="Toggle favorite status on an owned card",
    status_code=status.HTTP_204_NO_CONTENT,
    description=""",
Toggles the `is_favorite` flag (`true`/`false`) for a specific card instance in the authenticated user's collection.

> **Important:** `id_getexchange` refers to the user's card ownership record ID (`id_getexchanges` / `card_user.id_getexchanges`), **not** the generic catalog card ID (`id_card`).

### Path Parameters
* **id_getexchange**: Unique ID of the owned card instance (`id_getexchanges`).
max 10 favorites
**Header required:**
`Authorization: Bearer <TOKENSHASH>`
""",
) 
def set_like_or_unlike_card_user(id_getexchange: int ,db: Annotated[Session, Depends(get_db)], current_user: Annotated[Users, Depends(get_current_user)]
):
    card_exchange = db.get(Get_Exchanges, id_getexchange)
    if card_exchange is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Card not found",
        )

    if card_exchange.id_user != current_user.id_user:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized",
        )
    if card_exchange.is_favorite == False:
        if (int(db.scalar(select(func.count()).select_from(Get_Exchanges).where(Get_Exchanges.is_favorite == True).where(Get_Exchanges.is_auction == False).where(Get_Exchanges.id_user == current_user.id_user)) or 0) >= 10):
            raise HTTPException(
                status_code=status.HTTP_412_PRECONDITION_FAILED,
                detail="NO MORE favorites",
            )
    card_exchange.is_favorite = not card_exchange.is_favoritex
    db.commit()
    return 
