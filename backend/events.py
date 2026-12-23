from fastapi_utilities import repeat_every
from typing import Annotated
from sqlalchemy.orm import Session
from app.models.base import SessionLocal
from app.models import Users

from sqlalchemy import select
from app.models import Get_Exchanges
import datetime
from app.core.func_call_api_crypto.func import transfert_crypto, EnumTransfertBackend, EnumLeaderBoard, update_leaderboard

@repeat_every(seconds=2*60)
def check_market():
    with SessionLocal() as db:
        revoked_cards = db.scalars(select(Get_Exchanges).where(Get_Exchanges.time_limit_auction < datetime.datetime.now(datetime.timezone.utc)).where(Get_Exchanges.is_auction == True)).all()
        for card in revoked_cards:
            if card.id_user_auction != None:
                last_user = db.get(Users, card.id_user)
                new_user = db.get(Users, card.id_user_auction)
                if (transfert_crypto(card.auction_bet, last_user, EnumTransfertBackend.GIVE, card, EnumLeaderBoard.SELL) == 0):
                    card.id_user = card.id_user_auction
                    card.time_limit_auction = None
                    card.is_auction = False
                    card.time_acquisition = datetime.datetime.now(datetime.timezone.utc)
                    card.collection_name = None
                    temp_card_value_auction = card.auction_bet
                    card.auction_bet = None
                    card.id_user_auction = None
                    card.is_favorite = False
                    db.add(card)
                    db.commit()
                    update_leaderboard(temp_card_value_auction, EnumLeaderBoard.BUY, new_user)
            else:
                card.time_limit_auction = None
                card.is_auction = False
                card.is_favorite = False
                db.add(card)
                db.commit()
            

    
