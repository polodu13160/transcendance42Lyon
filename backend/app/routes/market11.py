
from pydantic import BaseModel, EmailStr, Field, ConfigDict,TypeAdapter,PrivateAttr, ValidationError, model_validator
from typing import Annotated
from fastapi import HTTPException, status, Request, Query
from app.models import Users, Cards, Get_Exchanges
from app.schemas.Cards import Card_user_schema
import datetime
from app.auth.auth import mailAuth, nicknameAuth, create_user
from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from app.models.base import SessionLocal
from app.routes.auth.auth import get_current_user

import datetime
from app.schemas.colors import Colors
import random
from datetime import timezone
from sqlalchemy.orm import Session
from app.models.base import get_db
from app.routes.collections.collections import get_owned_card, filter, CollectionFilterParams




# POST /api/v1/auth/login


routerMarket = APIRouter(
    prefix="/market",
    responses={404: {"page": "Not found"}},
)





def select_cards(Filters: CollectionFilterParams, current_user: Users):
    sql = (select(Get_Exchanges, Cards).join(Cards, Cards.id_card == Get_Exchanges.id_card)).where(Get_Exchanges.id_user != current_user.id_user)
    sql = filter(sql, Filters)
    return sql




def get_existed_card(id_getexchange: int, db: Annotated[Session, Depends(get_db)] ) -> Get_Exchanges:
    card = db.scalar(select(Get_Exchanges).where(Get_Exchanges.id_getexchanges == id_getexchange).where(Get_Exchanges.is_auction == True))
    if card is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="card is not existed or not auction",
        )
    return card






    
    
    
