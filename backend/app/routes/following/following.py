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
        summary="Follow or unfollow a user",
        description="""
Toggle the follow status between the authenticated user and `followed_id`.

    - **followed_id**: ID of the target user

    Returns `true` if the user is followed after the call, `false` otherwise.

    Errors: `400` when trying to follow yourself, `404` if the user does not exist.
"""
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

@routerFollowing.get(
        "/get_followers",
        response_model=list[UserPublic],
        summary="List a user's followers",
        description="""
Return the users who follow `user_id`, sorted by nickname.

    - **user_id**: ID of the user being viewed
    - **limit**: maximum number of results (default: 50)
    - **offset**: number of results to skip, for pagination

    Returns an empty list if there are no followers or if the user does not exist.
"""
)
def get_followers(db: Annotated[Session, Depends(get_db)], current_user: Annotated[Session, Depends(get_current_user)]):
    limit = 50
    offset = 0
    stmt = (
        select(Users).join(follow, follow.c.id_follower == Users.id_user).where(follow.c.id_followed == current_user.id_user).order_by(Users.nick_name).limit(limit).offset(offset)
    )
    return list(db.scalars(stmt))

@routerFollowing.get(
        "/get_followings",
        response_model=list[UserPublic],
        summary="List the users someone follows",
        description="""
Return the users followed by `user_id`, sorted by nickname.

    - **user_id**: ID of the user being viewed
    - **limit**: maximum number of results (default: 50)
    - **offset**: number of results to skip, for pagination

    Returns an empty list if the user follows no one or does not exist.
"""
)
def get_followings(db: Annotated[Session, Depends(get_db)], current_user: Annotated[Session, Depends(get_current_user)]):
    limit = 50
    offset = 0
    stmt = (
        select(Users).join(follow, follow.c.id_followed == Users.id_user).where(follow.c.id_follower == current_user.id_user).order_by(Users.nick_name).limit(limit).offset(offset)
    )
    return list(db.scalars(stmt))

def is_following(db: Session, follower_id: int, followed_id: int) -> bool:
    stmt = select(follow).where(
        follow.c.id_follower == follower_id,
        follow.c.id_followed == followed_id,
    )
    return db.execute(stmt).first() is not None