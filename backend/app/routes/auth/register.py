from app.routes.auth.auth import routerAuth, check_auth
from app.schemas.User import UserAuth, UserRegister

from typing import Annotated
from app.models.base import get_db
from fastapi import Depends, Request
from sqlalchemy.orm import Session
from sqlalchemy import select
from fastapi import HTTPException
from app.models import Users
from sqlalchemy.exc import IntegrityError
from app.auth.auth import create_user
from app.auth.two_factors.email_check import send_verification_mail
from starlette.requests import Request


# async def fetch_data(session, url):
#     print(f"Starting task: {url}")
#     async with session.get(url) as response:
#         await asyncio.sleep(1)  # Simulating a delay
#         data = await response.json()
#         print(f"Completed task: {url}")
#         return data

# async def main():
#     urls = [
#         'https://api.github.com/',
#         'https://api.spacexdata.com/v4/launches/latest',
#         'https://jsonplaceholder.typicode.com/todos/1'
#     ]

    
#     async with aiohttp.ClientSession() as session:
#         tasks = [fetch_data(session, url) for url in urls]
#         results = await asyncio.gather(*tasks)
        
#         for result in results:
#             print(result)

# if __name__ == '__main__':
#     start_time = time.time()
#     asyncio.run(main())
#     print(f"Total time taken: {time.time() - start_time} seconds")



# def create_wallet(user:Users):

def create_wallet_user(user: Users) -> int:
    response = requests.get(f"{URL_CRYPTO}:{PORT_CRYPTO}/api/token/createwallet")
    response.raise_for_status()
    print(response.content)




    




@routerAuth.post(
    "/register",
    dependencies=[Depends(check_auth)],
    summary="Register a new user account",
    description="""
Creates a new user account and returns a Bearer access token and user profile.

> **Warning:** `nick_name`, `user_email`, and `id_wallet` must be unique (returns `409 Conflict` if already taken). Returns `403 Forbidden` if already authenticated.
""",
)
def register(body: UserRegister, db: Annotated[Session, Depends(get_db)], request: Request): 
    try:
        # recuperer id wallet crypto 
        user, token = create_user(db, body.first_name, body.last_name,
                                  body.nick_name, body.user_email,
                                  body.password)
    except IntegrityError as i:
        error_msg = str(i.orig).lower()
        print("DEBUG INTEGRITY ERROR:", error_msg)
        # pos = 
        if (i.args[0].find('user_email') != -1):
            msg = "Email error"
        elif (i.args[0].find('nick_name') != -1):
            msg = "Nickname error"
        else:
            msg = "Error"
        raise HTTPException(
            status_code=409,
            detail=msg)
    send_verification_mail(db, user)
    return UserAuth(user=user, access_token=token, token_type="bearer") # Le front doit rediriger vers verify_mail

