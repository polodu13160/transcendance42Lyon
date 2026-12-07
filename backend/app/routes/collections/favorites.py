from enum import StrEnum
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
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
    description="""
Toggles the `is_favorite` flag (`true`/`false`) for a specific card instance in the authenticated user's collection.

> **Important:** `id_getexchange` refers to the user's card ownership record ID (`id_getexchanges` / `card_user.id_getexchanges`), **not** the generic catalog card ID (`id_card`).

### Path Parameters
* **id_getexchange**: Unique ID of the owned card instance (`id_getexchanges`).

**Header required:**
`Authorization: Bearer <TOKENSHASH>`
""",
) 