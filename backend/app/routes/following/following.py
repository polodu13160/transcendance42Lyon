from app.models.classes.Users import Users, follow
from sqlalchemy.orm import Session
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy import delete, select
from fastapi import APIRouter, Depends, status

routerFollowing = APIRouter(
    prefix="/following"
)

@routerFollowing.post(
        "/follow_user",
)
def follow_user(db: Session, follower_id: int, followed_id: int) -> bool:
    if follower_id == followed_id:
        raise ValueError("Auto-following is forbiden")
    if db.get(Users, followed_id) is None:
        raise LookupError("User not found")

    stmt = (
        insert(follow).values(id_follower=follower_id, id_followed=followed_id).on_conflict_do_nothing()
    )
    result = db.execute(stmt)
    db.commit()
    return result.rowcount == 1

@routerFollowing.post(
        "/unfollow_user",
)
def unfollow_user(db: Session, follower_id: int, followed_id: int) -> bool:
    stmt = (
        delete(follow).where(follow.c.id_follower == follower_id, follow.c.id_followed == followed_id)
    )
    result = db.execute(stmt)
    db.commit()
    return result.rowcount == 1

@routerFollowing.post(
        "/get_followers",
)
def get_followers(db: Session, user_id: int, limit: int = 50, offset: int = 0) -> list[Users]:
    stmt = (
        select(Users).join(follow, follow.c.id_follower == Users.id_user).where(follow.c.id_followed == user_id).order_by(Users.nick_name).limit(limit).offset(offset)
    )
    return list(db.scalars(stmt))

@routerFollowing.post(
        "/get_followings"
)
def get_followings(db: Session, user_id: int, limit: int = 50, offset: int = 0) -> list[Users]:
    stmt = (
        select(Users).join(follow, follow.c.id_followed == Users.id_user).where(follow.c.id_follower == user_id).order_by(Users.nick_name).limit(limit).offset(offset)
    )
    return list(db.scalars(stmt))