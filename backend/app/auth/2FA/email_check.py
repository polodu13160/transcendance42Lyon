from fastapi import FastAPI
from fastapi_mail import FastMail, MessageSchema, ConnectionConfig
from starlette.requests import Request
from starlette.responses import JSONResponse
from pydantic import EmailStr, BaseModel
from typing import List

app = FastAPI()

class EmailSchema(BaseModel):
    email: List[EmailStr]

conf = ConnectionConfig(
        MAIL_USERNAME="username",
        MAIL_PASSWORD="password",
        MAIL_FROM="admin@my-gatcha-games.com",
        MAIL_FROM_NAME="my gatcha games",
        MAIL_PORT=587,
        MAIL_SERVER="smtp-relay.brevo.com",
        MAIL_TLS=True,
        MAIL_SSL=False
    )

@app.post("/email_verif")
async def send_mail(email: EmailSchema):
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
        recipients=email.model_dump().get("email"),
        body=template,
        subtype="html"
    )

    fm = FastMail(conf)
    await fm.send_message(message)
    return JSONResponse(status_code=200, content={"message":"email has been sent"})
