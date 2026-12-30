from typing import Annotated
from fastapi import Depends
from sqlalchemy.orm import Session
from app.models import Users, Get_Exchanges
from app.models.base import get_db
from app.schemas.Cards import Card_user_schema
from app.schemas.User import Profile_schema, UserPost, UserPublic
from app.routes.auth.auth import get_current_user
from app.routes.packs.packs import unpack
from app.routes.packs.packs import routerPacks
from sqlalchemy import select
from fastapi import BackgroundTasks, HTTPException, status
from app.routes.profile.profile import  routerProfile
from app.routes.following.following import is_following



@routerProfile.get(
    "/page/{username}",
    response_model=Profile_schema,
    summary="see profile and favorites cards",
    description="""
    Return value profile and cards favorites
    
    - set the name of user in url (ex : **/page/karabistrouille**)

    indicator if is your profile and if your profile the password is None 
    (if its not your profile this part is set false for security)
    
    **Header required:**
    `Authorization: Bearer <TOKENSHASH>`
    """,
    )
def profile(username: str, current_user: Annotated[Users, Depends(get_current_user)],  db: Annotated[Session, Depends(get_db)]):
    user = db.scalar(select(Users).where(Users.nick_name == username))
    if user == None:
        raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="username not exist",
                )
    if user.id_user == current_user.id_user:
        is_your_profile = True
        following = None
    else :
        is_your_profile = False
        following = is_following(db, current_user.id_user, user.id_user)

    favorites_card = db.scalars(select(Get_Exchanges).where(Get_Exchanges.id_user == user.id_user).where(Get_Exchanges.is_favorite == True).where(Get_Exchanges.is_auction == False)).all()
    return  Profile_schema(user= (UserPost.model_validate(user) if is_your_profile else UserPublic.model_validate(user)), favorites_cards=[Card_user_schema(card=i.card, card_user=i) for i in favorites_card], is_your_profile=is_your_profile, is_not_passwd=False if is_your_profile == False else (user.password_hash is None), follow= following)
    
