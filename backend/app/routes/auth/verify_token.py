from app.routes.auth.auth import routerAuth, get_current_user 
from app.schemas.User import UserAuth
from typing import Annotated
from app.models import Users
from fastapi import Depends


@routerAuth.get(
    "/verif-token",
    summary="Verify authentication token",
    response_model=UserAuth,
    description="""
Validates the current Bearer token and returns the user's profile.

**Header required:**
`Authorization: Bearer <TOKENSHASH>`
""",
)
def verif(current_user: Annotated[Users, Depends(get_current_user)]):
    # check ajax
    return UserAuth(user=current_user)

