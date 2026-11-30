from app.models import UserSession, Users
from app.models.base import SessionLocal

def clear_usersession_tab():
    with SessionLocal() as db:
        db.query(UserSession).delete()
        db.query(Users).delete()
        db.commit()

clear_usersession_tab()