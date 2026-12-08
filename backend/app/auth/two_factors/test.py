import asyncio
from app.auth.auth import create_user
from app.models.base import SessionLocal
from app.auth.two_factors.email_check import send_mail
import logging

with SessionLocal() as db:
    gaut, token = create_user(db, "Gautier", "Ducurtil", "gaducurt", "gaducurt@student.42lyon.fr", "password")
    # paul, token = create_user(db, "Paul", "DePetr", "pde-petr", "pde-petr@student.42lyon.fr", "password")
    # kais, token = create_user(db, "kais", "ramirez", "karamire", "karamire@student.42lyon.fr", "password")
    # jo, token = create_user(db, "Jo", "Piquet", "jpiquet", "jpiquet@student.42lyon.fr", "password")
    # lucas, token = create_user(db, "Lucas", "Paysant", "lpaysant", "lpaysant@student.42lyon.fr", "password")
    # ludadam, token = create_user(db, "Lucas", "Dadamo", "lud-adam", "lud-adam@student.42lyon.fr", "password")
    # jules, token = create_user(db, "jules", "weber", "jweber", "jweber@student.42lyon.fr", "password")
    # kiba, token = create_user(db, "kiba", "barru", "kbarru", "kbarru@student.42lyon.fr", "password")
    # abetemps, token = create_user(db, "ach", "bet", "abetemps", "abetemps@student.42lyon.fr", "password")
    asyncio.run(send_mail(gaut))
    # asyncio.run(send_mail(paul))
    # asyncio.run(send_mail(kais))
    # asyncio.run(send_mail(jo))
    # asyncio.run(send_mail(lucas))
    # asyncio.run(send_mail(ludadam))
    # asyncio.run(send_mail(jules))
    # asyncio.run(send_mail(kiba))
    # asyncio.run(send_mail(abetemps))

logging.basicConfig(level=logging.DEBUG)