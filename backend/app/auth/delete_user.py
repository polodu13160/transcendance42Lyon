from app.models.classes.Users import Users
from sqlalchemy.orm import Session

def delete_user(user: Users, db: Session):
    for i in user.ass_get_exchange:
        db.delete(i)
    db.delete(user)