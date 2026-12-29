from fastapi.testclient import TestClient
from main import app

from starlette.websockets import WebSocketDisconnect

def test_websocket(): #
    with TestClient(app) as client:
        with client.websocket_connect("/api/v1/market/ws/list") as websocket:
            websocket.send_text("mettre le token pour teste")
            try:
                data = websocket.receive_json()
                print("5. recu:", data)
                assert True
            except WebSocketDisconnect as exc:
                print("code:", exc.code)
                if exc.code == 4000:
                    assert True
                raise