
from pydantic import BaseModel, EmailStr, Field, ConfigDict,TypeAdapter,PrivateAttr, ValidationError, model_validator
from typing import Annotated
from fastapi import HTTPException, status, Request
from app.models import Users, Cards, Get_Exchanges
from app.schemas.Cards import Card_user_schema
import datetime
from app.auth.auth import mailAuth, nicknameAuth, create_user
from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from app.models.base import SessionLocal
from app.routes.auth import get_current_user

import datetime
from app.schemas.colors import Colors
import random
from datetime import timezone
from sqlalchemy.orm import Session
from app.models.base import get_db




# POST /api/v1/auth/login


routerPack = APIRouter(
    prefix="/packs",
    responses={404: {"page": "Not found"}},
)

def range_no_duplicate_in_list(list_selected: list[Cards], list_no_duplicate: list[Cards]):
    value_selected = random.randrange(len(list_selected))
    while (1):
        if (list_selected[value_selected] in list_no_duplicate):
            value_selected = random.randrange(len(list_selected))
        else:
            break
    
    return list_selected[value_selected]



def unpack(user: Users, if_first_pack: bool, session: Session):
        
    cards_user: list[Card_user_schema] = []
    cards_selected: list[Cards] = [] 
    card: Cards
    list_cards = list(session.scalars(select(Cards)).all())
    list_gold = [card for card in list_cards  if card.colors == Colors.GOLD.value["id"]]
    list_purple  = [card for card in list_cards  if card.colors == Colors.PURPLE.value["id"]]
    list_blue = [card for card in list_cards  if card.colors == Colors.BLUE.value["id"]]
    if if_first_pack: 
        #10 : 1 gold, 2 violet, 3 rare, 4 aleatoires 
        for i in range(10):
            if i == 0:
                card = range_no_duplicate_in_list(list_gold, cards_selected)
            elif i < 3:
                card = range_no_duplicate_in_list(list_purple, cards_selected)
            elif i < 6:
                card = range_no_duplicate_in_list(list_blue, cards_selected)
            else:
                card = range_no_duplicate_in_list(list_cards, cards_selected)    
            card_get_exchange = Get_Exchanges(id_card = card.id_card, id_user = user.id_user, is_shiny = (random.randrange(20) == 5) , auction_bet = card.value_exchange, time_acquisition = datetime.datetime.now(timezone.utc), is_auction = False, is_favorite = False)
            session.add(card_get_exchange)
            cards_user.append(Card_user_schema(card=card, card_user=card_get_exchange))
            cards_selected.append(card)
            
    else:
      
        for i in range(10):
            card = range_no_duplicate_in_list(list_cards, cards_selected)       
            card_get_exchange = Get_Exchanges(id_card = card.id_card, id_user = user.id_user, is_shiny = (random.randrange(20) == 5) , auction_bet = card.value_exchange, time_acquisition = datetime.datetime.now(timezone.utc), is_auction = False, is_favorite = False)
            session.add(card_get_exchange)
            cards_user.append(Card_user_schema(card=card, card_user=card_get_exchange))
            cards_selected.append(card)
    user.date_free_pack = datetime.datetime.now(timezone.utc) + datetime.timedelta(milliseconds=60000)
    session.add(user)
    session.commit()
    return cards_user


class PackStatus(BaseModel):
    get_free_pack: bool
    date_new_pack: str


class PackOpenResponse(BaseModel):
    pack: list[Card_user_schema]
    get: PackStatus



    
@routerPack.get(
    "/",
    summary="Check daily free pack availability",
    response_model=PackStatus,
    description="""
Checks whether the authenticated user is eligible to open their daily free pack and returns the next available timestamp.

* **get_free_pack**: `true` if a free pack can currently be claimed.
* **date_new_pack**: Formatted UTC timestamp (`DD/MM/YYYY, HH:MM:SS`) indicating when the next free pack becomes available.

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
    






@routerPack.post(
    "/free",
    summary="Open daily free pack",
    response_model=PackOpenResponse,
    description="""
Opens the authenticated user's daily free pack and grants 10 unique cards.

* **First pack bonus**: Guaranteed `1` Gold, `2` Purple, `3` Blue, and `4` random cards.
* **Subsequent packs**: `10` random unique cards.
* **Cooldown**: Returns `403 Forbidden` if the daily free pack has already been claimed.

**Header required:**
`Authorization: Bearer <TOKENSHASH>`
""",
)
def free_pack(current_user: Annotated[Users, Depends(get_current_user)], db: Annotated[Session, Depends(get_db)]):
    cards = None
    if (current_user.date_free_pack == current_user.date_created):
        cards = unpack(current_user, True, db)
    elif (current_user.date_free_pack < datetime.datetime.now(timezone.utc)):
        cards = unpack(current_user, False, db)
    else:
        raise HTTPException(403, {'detail' :"user can not longer open free pack today", 
                                  'date_new_pack' : current_user.date_free_pack.strftime("%d/%m/%Y, %H:%M:%S")})  
    cards.sort(key=lambda x: x.card.colors)
    return PackOpenResponse(pack=cards, get=PackStatus(get_free_pack=False, date_new_pack=current_user.date_free_pack.strftime("%d/%m/%Y, %H:%M:%S")))

    






@routerPack.post(
    "/buy",
    response_model=list[Card_user_schema],
    summary="Purchase and open a card pack",
    description="""
Opens a standard pack and grants 10 unique random cards sorted by rarity (`colors` from `0` to `4`), with a 1-in-20 chance per card to be shiny.

**Header required:**
`Authorization: Bearer <TOKENSHASH>`
""",
)
def buy_pack(current_user: Annotated[Users, Depends(get_current_user)],  db: Annotated[Session, Depends(get_db)]):
    #api crypto
    cards = unpack(current_user, False, db)
    cards.sort(key=lambda x: x.card.colors)
    return cards



