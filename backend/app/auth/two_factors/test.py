import asyncio
from app.auth.auth import create_user
from app.models.base import SessionLocal
from app.auth.two_factors.email_check import send_mail

with SessionLocal() as db:
    gaut = create_user(db, "Gautier", "Ducurtil", "gaducurt", "gaducurt@student.42lyon.fr", "password")
    asyncio(send_mail(gaut))