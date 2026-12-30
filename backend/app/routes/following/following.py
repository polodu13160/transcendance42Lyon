from app.models.classes.Users import Users, follow
from sqlalchemy.orm import Session
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy import delete, select
from fastapi import APIRouter, Depends, HTTPException, status
from app.models.base import get_db
from typing import Annotated
from app.routes.auth.auth import get_current_user
from app.schemas.User import UserPublic

routerFollowing = APIRouter(
    prefix="/following"
)

@routerFollowing.post(
        "/follow_unfollow_user",
)
def follow_unfollow_user(db: Annotated[Session, Depends(get_db)], current_user: Annotated[Session, Depends(get_current_user)], followed_id: int) -> bool:
    if current_user.id_user == followed_id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Auto-following is forbiden")
    if db.get(Users, followed_id) is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    removed = db.execute(
        delete(follow).where(follow.c.id_follower == current_user.id_user, follow.c.id_followed == followed_id)
    ).rowcount == 1

    if not removed:
        db.execute(
            insert(follow).values(id_follower=current_user.id_user, id_followed=followed_id).on_conflict_do_nothing()
        )
    db.commit()
    return not removed

@routerFollowing.post(
        "/get_followers",
        response_model=list[UserPublic],
)
def get_followers(db: Annotated[Session, Depends(get_db)], user_id: int, limit: int = 50, offset: int = 0):
    stmt = (
        select(Users).join(follow, follow.c.id_follower == Users.id_user).where(follow.c.id_followed == user_id).order_by(Users.nick_name).limit(limit).offset(offset)
    )
    return list(db.scalars(stmt))

@routerFollowing.post(
        "/get_followings",
        response_model=list[UserPublic],
)
def get_followings(db: Annotated[Session, Depends(get_db)], user_id: int, limit: int = 50, offset: int = 0):
    stmt = (
        select(Users).join(follow, follow.c.id_followed == Users.id_user).where(follow.c.id_follower == user_id).order_by(Users.nick_name).limit(limit).offset(offset)
    )
    return list(db.scalars(stmt))

def is_following(db: Session, follower_id: int, followed_id: int) -> bool:
    stmt = select(follow).where(
        follow.c.id_follower == follower_id,
        follow.c.id_followed == followed_id,
    )
    return db.execute(stmt).first() is not None