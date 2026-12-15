from app.auth.auth import create_user
from app.models.base import SessionLocal

with SessionLocal() as db:
    admin1, token = create_user(db, "admin1", "admin1", "admin1", "admin1@admin.com", "admin")
    admin2, token = create_user(db, "admin2", "admin2", "admin2", "admin2@admin.com", "admin")
    admin3, token = create_user(db, "admin3", "admin3", "admin3", "admin3@admin.com", "admin")
    admin4, token = create_user(db, "admin4", "admin4", "admin4", "admin4@admin.com", "admin")
