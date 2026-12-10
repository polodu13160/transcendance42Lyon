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
from app.schemas.Cards import Get_exchange_schema_private
from app.core.func_call_api_crypto.func import transfert_crypto, EnumLeaderBoard, EnumTransfertBackend, value_account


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
    card_register = Get_exchange_schema_private.model_validate(card_exchange)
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
