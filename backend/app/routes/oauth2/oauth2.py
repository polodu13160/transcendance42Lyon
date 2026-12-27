from authlib.integrations.starlette_client import OAuth
from authlib.integrations.base_client.errors import OAuthError
from fastapi import HTTPException, Depends, APIRouter, status
# from fastapi.responses import JSONResponse

# from starlette.middleware.sessions import SessionMiddleware
from starlette.requests import Request
from starlette.concurrency import run_in_threadpool

import os
from app.auth.auth import oauth_login

from app.routes.auth.auth import check_auth
from app.schemas.User import UserAuth

import traceback
from app.models.base import get_db
from typing import Annotated
from sqlalchemy.orm import Session

'''
Étapes :
1- Le Client demande l'autorisation au Authorization Server
2- L'Authorization Server lui renvoit un token
3- Le Client donne ce token au Resource Server
4- Le Resource Server lui donne les ressources
5- Le Client check si le User existe déjà dans la DB
6- S'il existe il est authentifié
7- S'il n'existe pas il est créé
'''

routerOAuth = APIRouter()

oauth = OAuth() # Crée un objet OAuth() -->

oauth.register( # Register the remote application
    name='github',
    client_id=os.environ["GITHUB_CLIENT_ID"],
    client_secret=os.environ["GITHUB_CLIENT_SECRET"],
    access_token_url='https://github.com/login/oauth/access_token', # Authorization Server called by my server (Back Channel).
    authorize_url='https://github.com/login/oauth/authorize', # Authorization Server called by the browser (Front Channel).
    api_base_url='https://api.github.com/', # Resource Server called by my server.
    client_kwargs={'scope': 'user:email'},
)

@routerOAuth.get(
        "/login/github",
)
async def login_github(request: Request): # Génère un State, le stock dans un cookie de session et repond par une redirection.
    redirect_uri = request.url_for('github_callback') 
    return await oauth.github.authorize_redirect(request, redirect_uri)

@routerOAuth.get(
        "/auth/github",
)
async def github_callback(request: Request, db: Annotated[Session, Depends(get_db)]):
    try:
        token = await oauth.github.authorize_access_token(request)
    except OAuthError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="OAuth failed",
        )
    
    resp = await oauth.github.get("user", token=token)
    resp.raise_for_status()
    profile = resp.json()

    resp = await oauth.github.get("user/emails", token=token)
    resp.raise_for_status()
    email = next((e["email"] for e in resp.json() if e["primary"] and e["verified"]), None)
    if email is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail="No verified primary email on this GitHub account",
        )

    try:
        user, session_token = await run_in_threadpool(
            oauth_login, db, email.lower(), profile["login"], profile.get("name")
        )
    except Exception:
        traceback.print_exc()
        raise
    return UserAuth(user=user, access_token=session_token, token_type="bearer")
