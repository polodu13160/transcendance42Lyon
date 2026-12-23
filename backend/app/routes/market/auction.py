import datetime
from typing import Annotated

from fastapi import Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.models import Get_Exchanges, Users
from app.models.base import get_db
from app.routes.market.market import routerMarkets
from app.routes.market.market import get_existed_card
from app.routes.auth.auth import get_current_user
from app.schemas.Cards import Card_user_schema
from app.core.func_call_api_crypto.func import transfert_crypto, EnumTransfertBackend, value_account
from app.routes.market.market import manager
from fastapi import BackgroundTasks


@routerMarkets.put(
    "/auction",
    summary="Check cards auctionning",
    response_model=int,
    description="""
bet card if min money

**Header required:**
`Authorization: Bearer <TOKENSHASH>`
""",)
def auctionning_card(value_bet: int,
                     card_get_exch: Annotated[Get_Exchanges, Depends(get_existed_card)], 
                     current_user: Annotated[Users, Depends(get_current_user)],  db: Annotated[Session, Depends(get_db)], task : BackgroundTasks):


    if (card_get_exch.id_user == current_user.id_user):
        raise HTTPException(
                status_code=status.HTTP_406_NOT_ACCEPTABLE,
                detail="no bet your proper card",
            )
    if card_get_exch.time_limit_auction < datetime.datetime.now(datetime.timezone.utc):
        raise HTTPException(
            status_code=status.HTTP_406_NOT_ACCEPTABLE,
            detail="limit time exceed",
        )
    
    if value_bet > 1000000:
        raise HTTPException(
                    status_code=status.HTTP_406_NOT_ACCEPTABLE,
                    detail="bet below 1000001",
                )
    account_value = value_account(current_user) 
    if value_bet > value_account:
        raise HTTPException(
                            status_code=status.HTTP_406_NOT_ACCEPTABLE,
                            detail="insufficient funds ",
                        )
    
    
    else:
        if (value_bet <= card_get_exch.auction_bet):
            raise HTTPException(
                        status_code=status.HTTP_403_FORBIDDEN,
                        detail="value bet must be higher than the card's auction",
            )
        else:
            # crypto envoyer un retrait et si pas possible error 403
            if card_get_exch.id_user_auction != None:
                user_last = db.get(Users, card_get_exch.id_user_auction)
                if user_last != None:
                    task.add_task(transfert_crypto, card_get_exch.auction_bet, user_last, EnumTransfertBackend.GIVE, None, None)
            
            card_get_exch.auction_bet = value_bet
            card_get_exch.id_user_auction = current_user.id_user
            task.add_task(manager.update_card,Card_user_schema(card=card_get_exch.card, card_user=card_get_exch))
            
            task.add_task(transfert_crypto, value_bet , current_user, EnumTransfertBackend.TAKE, card_get_exch.model, None)
            db.add(card_get_exch)
            db.commit()  
            account_value = value_account(current_user)      
    return account_value - value_bet



