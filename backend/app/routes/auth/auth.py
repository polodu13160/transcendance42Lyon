
# from pydantic import BaseModel, EmailStr, Field, ConfigDict,TypeAdapter,PrivateAttr, ValidationError, model_validator
from pydantic import EmailStr, TypeAdapter
from typing import Annotated
from fastapi import HTTPException, status
# from app.models import Users
# import datetime
# from app.schemas.User import UserAuth, UserRegister
# from app.auth.auth import mailAuth, nicknameAuth, create_user
from fastapi import APIRouter, Depends
# from sqlalchemy.exc import IntegrityError
# from app.models.base import SessionLocal
# from app.schemas.Error import HttpErrorSchema
from fastapi.security import OAuth2PasswordBearer
# from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
# from app.auth.sessions import get_user_from_token, delete_session
from app.auth.sessions import get_user_from_token
from sqlalchemy.orm import Session
# from sqlalchemy import select
from app.models.base import get_db
# from argon2.exceptions import VerifyMismatchError










# POST /api/v1/auth/login


routerAuth = APIRouter(
    prefix="/auth"
)

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login")
oauth2_scheme_optional = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login", 
                                              auto_error=False)
Email_validator = TypeAdapter(EmailStr)

def get_current_user(token: Annotated[str, Depends(oauth2_scheme)], 
                     db: Annotated[Session, Depends(get_db)]):

    current_user = get_user_from_token(token, db)
    if not current_user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return current_user

def check_auth(token: Annotated[str | None, Depends(oauth2_scheme_optional)], 
               db: Annotated[Session, Depends(get_db)]):
    if token is None:
        return  # Pas de token = pas connecté = il a le droit de se login/register
    current_user = get_user_from_token(token, db)
    if current_user:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="already connected",
        )