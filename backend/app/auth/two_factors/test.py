import asyncio
from app.auth.auth import create_user
from app.models.base import SessionLocal
from app.auth.two_factors.email_check import send_verification_mail, verify_mail
from app.auth.sessions import create_session
import logging

with SessionLocal() as db:
    gaut, token = create_user(db, "Gautier", "Ducurtil", "gaducurt", "gautier.ducurtil@gmail.com", "password")
    # check_mail(gaut)
    # send_mail(gaut, db)
    # jo, token = create_user(db, "Jo", "piq", "jpiquet", "jpiquet@student.42lyon.fr", "password")
    # paul, token = create_user(db, "paul", "petr", "pde-petr", "pde-petr@student.42lyon.fr", "password")
    # kais, token = create_user(db, "kais", "ram", "karamire", "karamire@student.42lyon.fr", "password")
    # lucas, token = create_user(db, "luc", "pay", "lpaysant", "lpaysant@student.42lyon.fr", "password")
    asyncio.run(send_verification_mail(db, gaut))
    # code = input()
    # compare_code(gaut, input())
    verify_mail(gaut, input())
    create_session(gaut, db)

logging.basicConfig(level=logging.DEBUG)