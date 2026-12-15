from fastapi_mail import FastMail, MessageSchema, ConnectionConfig
import os
from dotenv import load_dotenv

load_dotenv()

mail_conf = ConnectionConfig(
        MAIL_USERNAME=os.getenv("EMAIL_USER"),
        MAIL_PASSWORD=os.getenv("EMAIL_PASS"),
        MAIL_FROM=os.getenv("SENDER_MAIL"),
        MAIL_FROM_NAME="my gatcha games",
        MAIL_PORT=int(os.getenv("EMAIL_PORT")),
        MAIL_SERVER=os.getenv("SMTP_SERVER"),
        MAIL_STARTTLS=True,
        MAIL_SSL_TLS=False,
        USE_CREDENTIALS=True,
        VALIDATE_CERTS=True
    )