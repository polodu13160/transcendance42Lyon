from fastapi import FastAPI
from fastapi_mail import FastMail, MessageSchema, ConnectionConfig
from starlette.responses import JSONResponse
from app.models.classes.Users import Users
from sqlalchemy.orm import Session
# import os
# from dotenv import load_dotenv
import random
from datetime import datetime, timedelta, timezone
from app.set_mail.set_mail import mail_conf
# load_dotenv()

CODE_TTL = timedelta(minutes=5)

# app = FastAPI()

# mail_conf = ConnectionConfig(
#         MAIL_USERNAME=os.getenv("EMAIL_USER"),
#         MAIL_PASSWORD=os.getenv("EMAIL_PASS"),
#         MAIL_FROM=os.getenv("SENDER_MAIL"),
#         MAIL_FROM_NAME="my gatcha games",
#         MAIL_PORT=int(os.getenv("EMAIL_PORT")),
#         MAIL_SERVER=os.getenv("SMTP_SERVER"),
#         MAIL_STARTTLS=True,
#         MAIL_SSL_TLS=False,
#         USE_CREDENTIALS=True,
#         VALIDATE_CERTS=True
#     )

async def send_2FA_mail(db: Session, user : Users):
    user.code_sent = random.randrange(100000, 999999)
    user.code_expire_at = datetime.now(timezone.utc) + CODE_TTL
    template = """
        <html>
        <body>
        

<p>Hi """+str(user.nick_name)+""" !
        <br>Welcome to My Gatcha Games</p>
        Here is your verification code :
        """+str(user.code_sent)+"""

        </body>
        </html>
        """

    message = MessageSchema(
        subject="Fastapi-Mail module",
        recipients=[user.user_email],
        body=template,
        subtype="html"
    )
    fm = FastMail(mail_conf)
    await fm.send_message(message)
    db.add(user)
    db.commit()
    return JSONResponse(status_code=200, content={"message":"email has been sent"})

# async def resend_2FA_mail(db: Session, user: Users):
#     return send_2FA_mail(db, user)

# @routerAuth.post(
#         "/verify_2FA",
#         dependencies=[Depends(check_auth)],
#         summary="Verify code sent",
#         description="",
# )
# def verify_2FA(db: Session, user: Users, code: int) -> bool:
#     if datetime.now(timezone.utc) < user.code_expire_at and code == user.code_sent:
#         create_session(user, db)
#         return True
#     else:
#         raise HTTPException(status_code=400, detail="invalid/expired verification code")
