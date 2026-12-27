from fastapi import FastAPI, HTTPException, status
from fastapi_mail import FastMail, MessageSchema, ConnectionConfig
from starlette.responses import JSONResponse
from app.models.classes.Users import Users
from sqlalchemy.orm import Session
# import os
# from dotenv import load_dotenv
import random
from datetime import datetime, timedelta, timezone
from app.set_mail.set_mail import mail_conf
from anyio import from_thread
# load_dotenv()

CODE_TTL = timedelta(minutes=5)

app = FastAPI()

def send_verification_mail(db: Session, user : Users):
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
    try:
        fm = FastMail(mail_conf)
        from_thread.run(fm.send_message, message)
        db.add(user)
        db.commit()
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Could not send the email",
        )
    # return JSONResponse(status_code=200, content={"message":"email has been sent"})
