from typing import Annotated

from fastapi import Depends
from sqlalchemy.orm import Session

from app.models import Users
from app.models.base import get_db
from app.models import Notifs
from app.routes.auth.auth import get_current_user
from app.routes.notifs_and_connected.notifs import (
    routerNotifs, managerNotifsConnected)
from fastapi import WebSocket, WebSocketDisconnect
from app.models.base import SessionLocalAssync




@routerNotifs.get(
    "/get_notifs_and_connected_user",
    response_model=list[Notifs],
    summary="get notifs for user and notify others that he is online or disconnected thanks to connexion ws",
    description="""

    It is ws end point for to receive all notifs and notify others the user is connected or disconnected thanks to connexion ws.


**For first connexion**
`send to text the token`
`receive all notifs by date created desc`


***After first connexion***
`receive  news notifs`
""",
)
async def nothing2():
    pass



@routerNotifs.websocket()
async def notifs_and_connect(websocket: WebSocket):
    init: bool = True
    try:
        while True:
            if init is True:
                await websocket.accept()
                async with SessionLocalAssync() as db:
                    user = await managerNotifsConnected.user_by_token(websocket, db)
                    if user is None:
                        return
                    await managerNotifsConnected.connect_user(websocket, user.id_user)
                init = False
            await websocket.receive_text()
    except WebSocketDisconnect:
        managerNotifsConnected.disconnect(websocket)
    except Exception as exc:
        print("WS /ws/list error:", exc)
        managerNotifsConnected.disconnect(websocket)
        try:
            await websocket.close(code=1011, reason="Internal error")
        except Exception:
            pass




