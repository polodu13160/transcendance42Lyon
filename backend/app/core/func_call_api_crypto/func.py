

from app.models import Get_Exchanges
from app.core.env import URL_CRYPTO, PORT_CRYPTO, BACKEND_CRYPTO_WALLET
from app.models.classes.Users import Users
from pydantic import BaseModel
import requests
import enum
import datetime

from app.models.base import SessionLocal
from fastapi import HTTPException, status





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
    card_count: int





def check_and_update_avax_user(user: Users):
    try:
        response = requests.post(
            f"{URL_CRYPTO}:{PORT_CRYPTO}/api/token/avaxcheck",
            timeout=10, json={"player": user.address_wallet} 
        )
        response.raise_for_status()
        return 0
    except requests.RequestException:
        return 1
        # raise HTTPException(
        #             status_code=502,
        #             detail="Error Blockchain",
        #         )
        
    

        

def value_account(user: Users)->int:
    try:
        response = requests.get(
            f"{URL_CRYPTO}:{PORT_CRYPTO}/api/token/balance/{user.address_wallet}",
            timeout=10
        )
        response.raise_for_status()
    except requests.RequestException as e:
        print(e)
        raise HTTPException(
                    status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                    detail="Crypto error",
                )

    return int(response.json()['balance'])



def transfert_crypto(value: int, user: Users, give_or_take: EnumTransfertBackend, card: dict[str, any] | None = None ,var_update_leaderboard: EnumLeaderBoard | None = None) -> int:
    with SessionLocal() as db:
        try:
            response = requests.post(
                f"{URL_CRYPTO}:{PORT_CRYPTO}/api/token/transfer", json=SchemaTransfert(from_key=(user.key_private_wallet if give_or_take == EnumTransfertBackend.TAKE else None), 
                                                 to=(BACKEND_CRYPTO_WALLET if give_or_take == EnumTransfertBackend.TAKE  else user.address_wallet),
                                                 amount=str(value * (10 ** 18))).model_dump(mode="json")
            )
            response.raise_for_status()
            if (var_update_leaderboard is not None):
                update_leaderboard(value, var_update_leaderboard, user)
            return 0
                

            
        except requests.RequestException as e:
            if card != None:
                db.add(Get_Exchanges(**card))
                db.commit()
            return 1
            # raise HTTPException(
            #                     status_code=502,
            #                     detail="Error Blockchain",
            #                 )


# 1 = achat 
# 2 = vente
def update_leaderboard(total_value: int, leader_board: EnumLeaderBoard, user:Users):
    response = requests.post(
         f"{URL_CRYPTO}:{PORT_CRYPTO}/api/scores/record",
         timeout=10, json=SchemaLeaderBoard(tournament_id=int(datetime.datetime.now(datetime.timezone.utc).strftime('%m%Y') + str(leader_board)),
                                                player=user.address_wallet, card_count=total_value).model_dump(mode="json")
        )
    response.raise_for_status()
    return 0
   
        # raise HTTPException(
        #                     status_code=502,
        #                     detail="Error Blockchain",
        #                 )

    
