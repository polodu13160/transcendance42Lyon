from typing import Annotated

from fastapi import Depends, HTTPException
from sqlalchemy.orm import Session, make_transient

from app.models import Get_Exchanges
from app.models.base import get_db
from app.routes.collections.collections import routerCollections, get_owned_card
from app.core.env import URL_CRYPTO, PORT_CRYPTO, BACKEND_CRYPTO_WALLET
from app.models.classes.Users import Users
from pydantic import BaseModel
import requests
import enum
import datetime
from fastapi import BackgroundTasks
from app.routes.auth.auth import get_current_user
from app.models.base import SessionLocal
from app.schemas.Cards import Get_exchange_schema

class EnumTransfertBackend(enum.IntEnum):
    GIVE = 1
    TAKE =2

class EnumLeaderBoard(enum.IntEnum):
    SELL = 2
    BUY = 1



class SchemaTransfert(BaseModel):
    from_key: str | None
    to: str
    amount: str

class SchemaLeaderBoard(BaseModel):
    tournament_id: int
    player: str
    card_count: float





def check_and_update_avax_user(user: Users):
    try:
        response = requests.post(
            f"{URL_CRYPTO}:{PORT_CRYPTO}/api/token/avaxcheck",
            timeout=10, json={"player": user.address_wallet} 
        )
        response.raise_for_status()
    except requests.RequestException:
        pass
        # raise HTTPException(
        #             status_code=502,
        #             detail="Error Blockchain",
        #         )
        
    

        

def value_account(user: Users)->int | str:
    try:
        response = requests.get(
            f"{URL_CRYPTO}:{PORT_CRYPTO}/api/token/balance/{user.address_wallet}",
            timeout=10
        )
        response.raise_for_status()
    except requests.RequestException as e:
        print("ddd")
        return "error"
    return int(response.json()["balance"])



def transfert_crypto(value: int, user: Users, give_or_take: EnumTransfertBackend, card: dict[str, any], var_update_leaderboard: EnumLeaderBoard | None = None):
    with SessionLocal() as db:
        try:
            response = requests.post(
                f"{URL_CRYPTO}:{PORT_CRYPTO}/api/token/transfer",
                timeout=10, json=SchemaTransfert(from_key=(user.key_private_wallet if give_or_take == EnumTransfertBackend.TAKE else None), 
                                                 to=(BACKEND_CRYPTO_WALLET if give_or_take == EnumTransfertBackend.TAKE  else user.address_wallet),
                                                 amount=str(value * (10 ** 18))).model_dump(mode="json")
            )
            response.raise_for_status()
            if (var_update_leaderboard is not None):
                update_leaderboard(value, var_update_leaderboard, user)
                

            
        except requests.RequestException as e:
            card["id_user"] = user.id_user
            db.add(Get_Exchanges(**card))
            # print(e)
            print(e.response.text)
            db.commit()
            # raise HTTPException(
            #                     status_code=502,
            #                     detail="Error Blockchain",
            #                 )


# 1 = achat 
# 2 = vente
def update_leaderboard(total_value: int, leader_board: EnumLeaderBoard, user:Users):
    try:
        response = requests.post(
             f"{URL_CRYPTO}:{PORT_CRYPTO}/api/score/record",
             timeout=10, json=SchemaLeaderBoard(tournament_id=int(datetime.datetime.now(datetime.timezone.utc).strftime('%m%Y') + str(leader_board)),
                                                    player=user.address_wallet, card_count=total_value).model_dump(mode="json")
            )
        response.raise_for_status()
    except requests.RequestException:
        pass
        # raise HTTPException(
        #                     status_code=502,
        #                     detail="Error Blockchain",
        #                 )

    

        

@routerCollections.delete(
    "/sell/{id_getexchange}",
    dependencies=[Depends(get_owned_card)],
    summary="Sell an owned card",
    description="""
Removes a specific card instance from the authenticated user's collection and returns its exchange value.

> **Important:** `id_card_user` refers to the user's card ownership record ID (`id_getexchanges` / `card_user.id_getexchanges`), **not** the generic catalog card ID (`id_card`).

### Path Parameters
* **id_card_user**: Unique ID of the owned card instance (`id_getexchanges`).

**Header required:**
`Authorization: Bearer <TOKENSHASH>`
""",
)
def sell_card(
    card_exchange: Annotated[Get_Exchanges, Depends(get_owned_card)], 
    db: Annotated[Session, Depends(get_db)], background_tasks: BackgroundTasks, current_user: Annotated[Users, Depends(get_current_user)]
):
    #appel offre crypto sur value exchange


    card_name = card_exchange.card.name
    exchange_value = card_exchange.card.value_exchange
    card_register = Get_exchange_schema.model_validate(card_exchange)
    card_register.id_getexchanges = None
    db.delete(card_exchange)
    background_tasks.add_task(transfert_crypto, exchange_value, current_user,
                              EnumTransfertBackend.GIVE,
                              card_register.model_dump(exclude_none=True), EnumLeaderBoard.SELL)
    # background_tasks.add_task(update_leaderboard, exchange_value, 
    #                           EnumLeaderBoard.SELL, current_user)
    db.commit()
    account_value = value_account(current_user)
    return {"card_name": card_name, 
            "value_account_crypto": ((account_value + exchange_value)
                                     if (type(account_value) is int)
                                     else account_value)}
