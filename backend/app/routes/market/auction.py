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
from app.core.func_call_api_crypto.func import transfert_crypto, EnumTransfertBackend
from app.routes.market.market import manager


@routerMarkets.put(
    "/auction",
    summary="Check cards auctionning",
    response_model=dict,
    description="""
bet card if min money

**Header required:**
`Authorization: Bearer <TOKENSHASH>`
""",)
def auctionning_card(value_bet: int,
                     card_get_exch: Annotated[Get_Exchanges, Depends(get_existed_card)], 
                     current_user: Annotated[Users, Depends(get_current_user)],  db: Annotated[Session, Depends(get_db)],):

    if (card_get_exch.id_user == current_user.id_user):
        raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="no bet your proper card",
            )
    if card_get_exch.time_limit_auction < datetime.datetime.now(datetime.timezone.utc):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="limit time exceed",
        )
    
    else:
        if (value_bet <= card_get_exch.auction_bet):
            raise HTTPException(
                        status_code=status.HTTP_403_FORBIDDEN,
                        detail="value bet must be higher than the card's auction",
            )
        else:
            # crypto envoyer un retrait et si pas possible error 403
            card_get_exch.auction_bet = value_bet
            card_get_exch.id_user_auction = current_user.id_user
            
            if transfert_crypto(value_bet, current_user, EnumTransfertBackend.TAKE, None, None) == 1:
                db.rollback()
                raise HTTPException(
                                        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                                        detail="Crypto Backend is not Available",
                            ) 
            manager.update_card(Card_user_schema(card=card_get_exch.card, card_user=card_get_exch))
            db.add(card_get_exch)
            db.commit()        
    return {"name_card": card_get_exch.card.name, "value_account_crypto": card_get_exch.auction_bet}  



