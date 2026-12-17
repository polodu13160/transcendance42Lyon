from typing import Annotated
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.models import Users
from app.models.base import get_db
from app.routes.auth.auth import get_current_user
import datetime
from datetime import timezone
from app.routes.packs.packs import unpack, PackStatus, PackOpenResponse
from app.routes.packs.packs import routerPacks
from fastapi import BackgroundTasks


@routerPacks.get(
    "/free",
    summary="Open daily free pack",
    response_model=PackOpenResponse,
    description="""
Opens the authenticated user's daily free pack and grants 10 unique cards.

- **First pack bonus**: Guaranteed `1` Gold, `2` Purple, `3` Blue, and `4` random cards.
- **Subsequent packs**: `10` random unique cards.
- **Cooldown**: Returns `403 Forbidden` if the daily free pack has already been claimed.

**Header required:**
`Authorization: Bearer <TOKENSHASH>`
""",
)
def free_pack(current_user: Annotated[Users, Depends(get_current_user)], db: Annotated[Session, Depends(get_db)], task: BackgroundTasks):
    cards = None
    if (current_user.date_free_pack == current_user.date_created):
        cards = unpack(current_user, True, db, task)
    elif (current_user.date_free_pack < datetime.datetime.now(timezone.utc)):
        cards = unpack(current_user, False, db, task)
    else:
        raise HTTPException(403, {'detail' :"user can not longer open free pack today", 
                                  'date_new_pack' : current_user.date_free_pack.strftime("%d/%m/%Y, %H:%M:%S")})  
    cards.sort(key=lambda x: x.card.colors)
    return PackOpenResponse(pack=cards, get=PackStatus(get_free_pack=False, date_new_pack=current_user.date_free_pack.strftime("%d/%m/%Y, %H:%M:%S")))