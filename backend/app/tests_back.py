from fastapi import Depends
from sqlalchemy.orm import Session
from typing import Annotated
from app.models.base import get_db
from app.auth.sessions import get_user_from_token
from fastapi import HTTPException
# from app.following import follow_user, unfollow_user, get_followers, get_followings

def edit_nickname(new_nickname: str, db: Annotated[Session, Depends(get_db)], user: Annotated[Session, Depends(get_user_from_token)]):
    if user.is_email_verified:
        user.nick_name = new_nickname
        try:
            db.commit()
        except IntegrityError:
            raise HTTPException(409, "Nickname already used")
    else:
        raise HTTPException(403, "Email is not verified")

# def test_follow(db: Session):

#     print("-----Test 1-----\n")

#     follow_user(db, 160, 159)
#     follow_user(db, 161, 159)
#     follow_user(db, 162, 159)

#     follow_user(db, 159, 160)
#     follow_user(db, 161, 160)
#     follow_user(db, 161, 160)

#     print("-----Followers of gaducurt-----\n")
#     print(get_followers(db, 159))
#     print("-----Following of gaducurt-----\n")
#     print(get_followings(db, 159))
#     print("\n-----Followers of pde-petr-----\n")
#     print(get_followers(db, 160))
#     print("-----Following of pde-petr-----\n")
#     print(get_followings(db, 160))
#     print("\n-----Followers of jpiquet-----\n")
#     print(get_followers(db, 161))
#     print("-----Following of jpiquet-----\n")
#     print(get_followings(db, 161))
#     print("\n-----Followers of karamire-----\n")
#     print(get_followers(db, 162))
#     print("-----Following of kqramire-----\n")
#     print(get_followings(db, 162))

#     print("-----Test 1-----\n")

#     unfollow_user(db, 160, 159)

#     unfollow_user(db, 159, 160)
#     unfollow_user(db, 162, 160)

#     print("-----Followers of gaducurt-----\n")
#     print(get_followers(db, 159))
#     print("-----Following of gaducurt-----\n")
#     print(get_followings(db, 159))
#     print("\n-----Followers of pde-petr-----\n")
#     print(get_followers(db, 160))
#     print("-----Following of pde-petr-----\n")
#     print(get_followings(db, 160))
#     print("\n-----Followers of jpiquet-----\n")
#     print(get_followers(db, 161))
#     print("-----Following of jpiquet-----\n")
#     print(get_followings(db, 161))
#     print("\n-----Followers of karamire-----\n")
#     print(get_followers(db, 162))
#     print("-----Following of karamire-----\n")
#     print(get_followings(db, 162))