from app.routes.auth.auth import routerAuth, check_auth, Email_validator
from pydantic import ValidationError
from fastapi.security import OAuth2PasswordRequestForm
# from app.schemas.User import UserAuth, UserPost
from typing import Annotated
from app.auth.auth import mailAuth, nicknameAuth
from app.models.base import get_db
from fastapi import Depends
from sqlalchemy.orm import Session
from argon2.exceptions import VerifyMismatchError
from fastapi import HTTPException, status
from app.auth.two_factors.two_factors import send_2FA_mail
from app.routes.auth.two_factors import is_2FA_validated
from app.auth.sessions import create_session
import json

@routerAuth.post(
    "/login",
    dependencies=[Depends(check_auth)],
    summary="Authenticate user and get access token",
    # response_model=UserAuth,
    response_model=None,
    description="""
Authenticates a user using either their email address or nickname alongside their password (`OAuth2` form data), and returns a Bearer access token and user profile.

* **Rejection**: Returns `401 Unauthorized` on invalid credentials, or `403 Forbidden` if a valid Bearer token is already provided in the request header.
""",
)
def login(form_data: Annotated[OAuth2PasswordRequestForm, Depends()], 
          db: Annotated[Session, Depends(get_db)]):
    try:
        Email_validator.validate_python(form_data.username)
        is_email = True
    except ValidationError:
        is_email = False
    try:
        if is_email == True:
            user, token = mailAuth(form_data.username, form_data.password, db)
        else:
            user, token = nicknameAuth(form_data.username, form_data.password, db)
    except VerifyMismatchError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="nickname/mail or password error",
        )
    # if is_2FA_validated(user) is False:
    send_2FA_mail(db, user)
    # else:
    #     token = create_session(user, db)
    return json.dumps(user.id_user)
    # return (user.id_user)
    # return UserAuth(user=user, access_token=token, token_type="bearer") # Le Frontend doit redir vers verify_2FA()
    # return UserPost.model_validate(user)