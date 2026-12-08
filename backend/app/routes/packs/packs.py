from pydantic import BaseModel
from app.models import Users, Cards, Get_Exchanges
from app.schemas.Cards import Card_user_schema
from sqlalchemy import select
from app.schemas.colors import Colors
import random
import datetime
from datetime import timezone
from sqlalchemy.orm import Session
from fastapi import APIRouter, HTTPException, status 
from app.core.func_call_api_crypto.func import update_leaderboard , EnumLeaderBoard
import requests


routerPacks = APIRouter(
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
        for i in range(5):
            if i == 0:
                card = range_no_duplicate_in_list(list_gold, cards_selected)
            elif i < 2:
                card = range_no_duplicate_in_list(list_purple, cards_selected)
            elif i < 3:
                card = range_no_duplicate_in_list(list_blue, cards_selected)
            else:
                card = range_no_duplicate_in_list(list_cards, cards_selected)    
            # 
            # session.add(card_get_exchange)
            # session.flush()

            # cards_user.append(Card_user_schema(card=card, card_user=card_get_exchange))
            cards_selected.append(card)
            
    else:
      
        for i in range(5):
            card = range_no_duplicate_in_list(list_cards, cards_selected)       
            card_get_exchange = Get_Exchanges(id_card = card.id_card, id_user = user.id_user, is_shiny = (random.randrange(20) == 5) , auction_bet = card.value_exchange, time_acquisition = datetime.datetime.now(timezone.utc), is_auction = False, is_favorite = False)
            # session.add(card_get_exchange)
            # session.flush()
            # cards_user.append(Card_user_schema(card=card, card_user=card_get_exchange))
            cards_selected.append(card)


    value_total = 0
    for card in cards_selected:
        card_get_exchange = Get_Exchanges(id_card = card.id_card, id_user = user.id_user, is_shiny = (random.randrange(20) == 5) , auction_bet = card.value_exchange, time_acquisition = datetime.datetime.now(timezone.utc), is_auction = False, is_favorite = False)
        session.add(card_get_exchange)
        value_total += card.value_exchange 
        cards_user.append(Card_user_schema(card=card, card_user=card_get_exchange))

    user.date_free_pack = datetime.datetime.now(timezone.utc) + datetime.timedelta(seconds=20)
    try:
        update_leaderboard(value_total, EnumLeaderBoard.BUY, user)
        session.flush()
        session.add(user)
        session.commit()

    except requests.RequestException as e:
        print(e)
        session.rollback()
        raise HTTPException(
                                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                                detail="Error Backend : Crypto is not available",
                    )
    return cards_user


class PackStatus(BaseModel):
    get_free_pack: bool
    date_new_pack: str


class PackOpenResponse(BaseModel):
    pack: list[Card_user_schema]
    get: PackStatus