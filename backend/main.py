from fastapi import FastAPI, dependencies
from sqlalchemy.orm import Session
from app.core.env import ENVIRONMENT
from app.factories.users_factories import createUsersFactory
from contextlib import asynccontextmanager
import subprocess
from sqlalchemy_utils import create_database, database_exists
from app.scripts.recover_igdb import run
from app.models.base import engine, SessionLocal
from prometheus_fastapi_instrumentator import Instrumentator
from app.routes import routerAuth, routerCollections, routerMarkets, routerPacks, routerOAuth, routerWallet, routerProfile , routerGDPR, routerManage #, routerFollowing
from app.routes.utils import routerUtils
from app.routes.health import routerHealth
# from app.routes.collections import routerCollection
from sqlalchemy import inspect
from app.models import Cards
from sqlalchemy import select
from app.schemas.colors import Colors
from fastapi.middleware.cors import CORSMiddleware
from events import check_market
from starlette.middleware.sessions import SessionMiddleware
import os
from app.auth.auth import create_default_admin

@asynccontextmanager
async def lifespan(app: FastAPI):

    try:
        if not database_exists(engine.url):
            create_database(engine.url)
        if not (inspect(engine).has_table("cards", "public")):
            print("Bdd created success")
            subprocess.run(["uv", "run", "alembic", "upgrade", "head"], 
                           check=True)
            print("Bdd tables created")
            run()
            print("Bdd data cards created with success")
            # if (ENVIRONMENT != 'PROD'):
            #     createUsersFactory(10)
        with SessionLocal() as db:
            await create_default_admin(db)
        await check_market()
        yield
    except Exception as e:
        print(e)
        raise
    finally:
        pass

app = FastAPI(title="Bdd", lifespan=lifespan)
Instrumentator(
    excluded_handlers=["/heath", "/health/ready"]
).instrument(app).expose(app)



origins = [

    "http://localhost:8000",
    "http://localhost:8080",
    "https://localhost:8080",
    "https://localhost:5173",
    "http://localhost:5173",
    "https://localhost"
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)




Instrumentator().instrument(app).expose(app)
prefix = '/api/v1'

app.include_router(router=routerAuth, prefix=prefix, tags=["auth"])
app.include_router(router=routerPacks, prefix=prefix, tags=["pack"])
app.include_router(router=routerUtils, prefix=prefix, tags=["utils"])
# app.include_router(router=routerCollection, prefix=prefix, tags=["collection"])
app.include_router(router=routerHealth, tags=["health"])
app.include_router(router=routerCollections, prefix=prefix, tags=["collection"])
app.include_router(router=routerMarkets, prefix=prefix ,tags=["market"])
app.include_router(router=routerWallet, prefix=prefix ,tags=["wallet"])
app.include_router(router=routerProfile, prefix=prefix ,tags=["profile"])
app.include_router(router=routerGDPR, prefix=prefix ,tags=["gdpr"])
app.include_router(router=routerManage, prefix=prefix ,tags=["manage"])
# app.include_router(router=routerFollowing, prefix=prefix ,tags=["following"])

app.add_middleware(SessionMiddleware, secret_key=os.environ["SESSION_SECRET"], session_cookie="oauth_state", https_only=False)
app.include_router(routerOAuth)


# @app.get("/")
# def read_root():
#     return {"Bravo tu t'es connecté a l'api"}


# @app.get("/items/{item_id}")
# def read_item(item_id: int, q: str | None = None):
#     q = "kdfsjkdfjkdfjkjdf"
#     return {"item_id": item_id, "q": q}
