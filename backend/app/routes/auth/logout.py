from typing import Annotated
from app.models import Users
from fastapi import Depends
from app.auth.sessions import delete_session
from sqlalchemy.orm import Session
from app.models.base import get_db
from app.routes.auth.auth import oauth2_scheme, get_current_user, routerAuth


@routerAuth.delete(
    "/logout",
    summary="Log out current user",
    description="""
Revokes the active session associated with the provided Bearer token.

**Header required:**
`Authorization: Bearer <TOKENSHASH>`
""",
)
def logout(token: Annotated[str, Depends(oauth2_scheme)],
           current_user: Annotated[Users, Depends(get_current_user)],
           db: Annotated[Session, Depends(get_db)]):
    delete_session(token, db)
    return {
        "disconnected"
    }