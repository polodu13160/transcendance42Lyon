from fastapi import FastAPI, dependencies
from sqlalchemy.orm import Session
from app.core.env import ENVIRONMENT
from app.factories.users_factories import createUsersFactory
from contextlib import asynccontextmanager
import subprocess
from sqlalchemy_utils import create_database, database_exists
from app.scripts.recover_igdb import run
from app.models.base import engine
from prometheus_fastapi_instrumentator import Instrumentator
from app.routes.auth import routerAuth

from starlette.middleware.sessions import SessionMiddleware
from app.auth.oauth.oauth import router as oauth_router
import os

@asynccontextmanager
async def lifespan(app: FastAPI):

    try:
        if not database_exists(engine.url):
            create_database(engine.url)
            print("Bdd created success")
            subprocess.run(["uv", "run", "alembic", "upgrade", "head"], 
                           check=True)
            print("Bdd tables created")
            run()
            print("Bdd data cards createds with success")
            if (ENVIRONMENT != 'PROD'):
                createUsersFactory(10)
        yield
    except Exception as e:
        print(e)
    finally:
        pass

app = FastAPI(title="Bdd", lifespan=lifespan)
Instrumentator().instrument(app).expose(app)

prefix = '/api/v1'

app.include_router(router=routerAuth, prefix=prefix, tags=["auth"])

@app.get("/health")
def health():
    return {"status": "ok"}

app.add_middleware(SessionMiddleware, secret_key=os.environ["SESSION_SECRET"], session_cookie="oauth_state")
app.include_router(oauth_router)


# @app.get("/")
# def read_root():
#     return {"Bravo tu t'es connecté a l'api"}


# @app.get("/items/{item_id}")
# def read_item(item_id: int, q: str | None = None):
#     q = "kdfsjkdfjkdfjkjdf"
#     return {"item_id": item_id, "q": q}