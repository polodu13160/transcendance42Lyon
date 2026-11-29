from typing import Annotated
from fastapi import APIRouter, Depends
from app.models import Users
from app.routes.auth.auth import get_current_user
import datetime
from datetime import timezone
from app.routes.packs.packs import PackStatus


routerPack = APIRouter(
    prefix="/packs",
    responses={404: {"page": "Not found"}},
)


@routerPack.get(
    "/",
    summary="Check daily free pack availability",
    response_model=PackStatus,
    description="""
Checks whether the authenticated user is eligible to open their daily free pack and returns the next available timestamp.

- **get_free_pack**: `true` if a free pack can currently be claimed.
- **date_new_pack**: Formatted UTC timestamp (`DD/MM/YYYY, HH:MM:SS`) indicating when the next free pack becomes available.

**Header required:**
`Authorization: Bearer <TOKENSHASH>`
""",
)
def check_free_pack(current_user: Annotated[Users, Depends(get_current_user)]):
    if (current_user.date_free_pack == current_user.date_created): 
        return PackStatus(get_free_pack=True, date_new_pack=current_user.date_free_pack.strftime("%d/%m/%Y, %H:%M:%S"))    
    elif (current_user.date_free_pack < datetime.datetime.now(timezone.utc)):
        return PackStatus(get_free_pack=True, date_new_pack=current_user.date_free_pack.strftime("%d/%m/%Y, %H:%M:%S")) 
    else:
        return PackStatus(get_free_pack=True, date_new_pack=current_user.date_free_pack.strftime("%d/%m/%Y, %H:%M:%S"))