from fastapi_utilities import repeat_every
from typing import Annotated
from sqlalchemy.orm import Session
from app.models.base import SessionLocal

from sqlalchemy import select
from app.models import Get_Exchanges
import datetime

@repeat_every(seconds=2*60)
async def check_market():
    with SessionLocal() as db:
        revoked_cards = db.scalars(select(Get_Exchanges).where(Get_Exchanges.time_limit_auction < datetime.datetime.now(datetime.timezone.utc)).where(Get_Exchanges.is_auction == True)).all()
        for card in revoked_cards:
            if card.id_user_auction != None:
                last_user = card.id_user
                new_user =  card.id_user_auction
                card.id_user = card.id_user_auction
                card.time_limit_auction = None
                card.is_auction = False
                #appel crypto pour versement user et leaderboard pour lautre 
                card.time_acquisition = datetime.datetime.now(datetime.timezone.utc)
                card.collection_name = None
                card.id_user_auction = None
                card.is_favorite = False
            else:
                card.time_limit_auction = None
                card.is_auction = False
            db.add(card)
        db.commit()            
    print("db success revoked card delay market")



    
