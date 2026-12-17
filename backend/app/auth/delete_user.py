from app.models.classes.Users import Users
from sqlalchemy.orm import Session

def delete_user(user: Users, db: Session):
    db.delete(user)
    db.commit()