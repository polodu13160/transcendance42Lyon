import hashlib
import datetime
from typing import Annotated
from fastapi import HTTPException, status, Depends
from sqlalchemy import cast, select, String
from sqlalchemy.orm import Session
from app.models import Users, Cards, Get_Exchanges, Notifs, UserSession
from app.models.classes.Notifs import ColorsEnumNotifs
from app.models.base import get_db
from app.routes.collections.collections import filter, CollectionFilterParams
from typing import Annotated
from fastapi import Depends, WebSocket
from sqlalchemy.orm import Session
from app.schemas.Cards import Card_user_schema
from fastapi.encoders import jsonable_encoder
from collections import Counter
from app.models.base import SessionLocalAssync
from sqlalchemy.ext.asyncio import AsyncSession

from fastapi import APIRouter

routerNotifs = APIRouter(
    prefix="/notifs",
    responses={404: {"page": "Not found"}},
)


def create_notifs(user_id: int, message: str, 
                  colors: ColorsEnumNotifs, db: Session):
    notif = Notifs(date_deleted=(datetime.datetime.now(datetime.timezone()) 
                    + datetime.timedelta(days=3)),
                    message=message,
                    id_user=user_id,
                    colors=colors)
    db.add(notif)
    db.commit(notif)
    return notif




class ConnectionManagerNotifsConnected:
    def __init__(self):
        self.userconnected: dict[WebSocket, int] = {} #int is user_id for Websocket
        self.users_see_profiles: dict[WebSocket, int] = {}  #int is user_id that Websocket see

#a l'exterieur 
    def see_profile(self, websocket: WebSocket, user_id):
        self.users_see_profiles[websocket] = user_id

#a lexterieur
    def disconnect_see_profile(self, websocket: WebSocket):
        self.users_see_profiles.pop(websocket)

#a l'interieur 
    async def disconnect_user_connected(self, websocket: WebSocket):
        user_id_disconnect = self.userconnected.pop(websocket, None)
        if user_id_disconnect is None:
            return
        res = Counter(self.userconnected.values())
        if user_id_disconnect in res:
            return
        else:
            for ws, i in self.users_see_profiles.items():
                if i == user_id_disconnect:
                        await ws.send_json({user_id_disconnect: False})


    async def all_messages(user_id: int, websocket: WebSocket, db: AsyncSession):
        result = await db.scalars(select(Notifs).where(Notifs.id_user == user_id).order_by(Notifs.date_created.desc))
        values = result.all()
        for i in values:
            if i.send_front is False:
                i.send_front = True
                db.add(i)
            if i.date_deleted is not None and i.date_deleted < datetime.datetime.now(datetime.timezone()):
                db.delete(i)
            
        await db.commit()
        await websocket.send_json(jsonable_encoder(values))

    async def user_by_token(self, websocket: WebSocket, db: AsyncSession):
        token = await websocket.receive_text()
        user = await db.scalars(select(UserSession).where(
            UserSession.token_hash == hashlib.sha256(token.encode())
            .hexdigest())).first()
        if (user is None):
            await websocket.close(code=1008, reason="Not authenticated")
            return None
        else:
            return user

 #a l'interieur
    async def connect_user(self, websocket: WebSocket, user_id: int):
        if user_id in self.userconnected.values():
            self.userconnected[websocket] = user_id
            self.all_messages(user_id, websocket)
            return
        else :
            self.userconnected[websocket] = user_id
            for ws, i in self.users_see_profiles.items():
                if i == user_id:
                    await ws.send_json({user_id: True})
                

#a lexterieur
    async def update_new_message_profile(self, user_id: int, message: Notifs):
        value: list[WebSocket] = []
        for ws, user_connect_id in self.userconnected.items():
            if user_id == user_connect_id:
                value.append(WebSocket)
        if not value:
            return
        else:
            try:
                await ws.send_json(jsonable_encoder([message]))
            except:
                await ws.close(1006, "send error")
                self.userconnected.pop(ws, None)


managerNotifsConnected = ConnectionManagerNotifsConnected()




