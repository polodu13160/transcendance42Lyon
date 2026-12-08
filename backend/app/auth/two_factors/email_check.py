from fastapi import FastAPI
from fastapi_mail import FastMail, MessageSchema, ConnectionConfig
from starlette.requests import Request
from starlette.responses import JSONResponse
from pydantic import EmailStr, BaseModel
from typing import List
import os
from app.models.classes import Users

app = FastAPI()

class EmailSchema(BaseModel):
    email: List[EmailStr]

conf = ConnectionConfig(
        MAIL_USERNAME=os.getenv("EMAIL_USER"),
        MAIL_PASSWORD=os.getenv("EMAIL_PASS"),
        MAIL_FROM=os.getenv("SENDER_MAIL"),
        MAIL_FROM_NAME="my gatcha games",
        MAIL_PORT=os.getenv("EMAIL_PORT"),
        MAIL_SERVER=os.getenv("SMTP_SERVER"),
        MAIL_TLS=True,
        MAIL_SSL=False
    )

@app.post("/email_verif")
async def send_mail(user : Users):
    template = """
        <html>
        <body>
        

<p>Hi !!!
        <br>Thanks for using fastapi mail, keep using it..!!!</p>


        </body>
        </html>
        """

    message = MessageSchema(
        subject="Fastapi-Mail module",
        # recipients=email.model_dump().get("email"),
        recipients=user.user_email,
        body=template,
        subtype="html"
    )

    fm = FastMail(conf)
    await fm.send_message(message)
    return JSONResponse(status_code=200, content={"message":"email has been sent"})
