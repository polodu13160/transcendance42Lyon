import asyncio
from app.auth.auth import create_user
from app.models.base import SessionLocal
from app.auth.two_factors.email_check import send_mail
import logging

with SessionLocal() as db:
    gaut, token = create_user(db, "Gautier", "Ducurtil", "gaducurt", "gaducurt@student.42lyon.fr", "password")
    asyncio.run(send_mail(gaut))
    # print("\n---------------\n")
    # asyncio.run(send_mail(gaut))
    # print("\n---------------\n")
    # asyncio.run(send_mail(gaut))
    # print("\n---------------\n")
    # asyncio.run(send_mail(gaut))
    # print("\n---------------\n")
    # asyncio.run(send_mail(gaut))
    # print("\n---------------\n")

logging.basicConfig(level=logging.DEBUG)