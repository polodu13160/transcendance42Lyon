from app.models.classes.Users import Users
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.set_mail.set_mail import mail_conf
from fastapi_mail import FastMail, MessageSchema
import os
from app.gdpr.gen_pdf import generate_pdf
from app.gdpr.gen_json import generate_json

async def mail_export(db: Session, user: Users):

    pdf_path = generate_pdf(user)
    json_path = generate_json(user)

    try:
        template = """
            <html>
            <body>
            

    <p>Hello, 
            <br>You have submitted a request to export your personal data.<br>
            Here they are :</p>
            Firstname : """+str(user.first_name)+"""<br>
            Lastname : """+str(user.last_name)+"""<br>
            Nickname : """+str(user.nick_name)+"""<br>
            Acount creation date : """+str(user.date_created)+"""<br>
            Email : """+str(user.user_email)+"""<br>
            Adress wallet : """+str(user.address_wallet)+"""<br><br>
            You can download the document as an attachment.
            </body>
            </html>
            """

        message = MessageSchema(
            subject="Fastapi-Mail module",
            recipients=[user.user_email],
            body=template,
            subtype="html",
            attachments=[pdf_path, json_path]
        )
        fm = FastMail(mail_conf)
        await fm.send_message(message)
    finally:
        for path in [pdf_path, json_path]:
            if os.path.exists(path):
                os.remove(path)
    # return JSONResponse(status_code=200, content={"message":"email has been sent"})
    # return
