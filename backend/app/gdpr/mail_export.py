from app.models.classes.Users import Users
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.set_mail.set_mail import mail_conf
from fastapi_mail import FastMail, MessageSchema
import os
from app.gdpr.gen_pdf import generate_export_pdf
from app.gdpr.gen_json import generate_export_json
import tempfile
from pathlib import Path

async def mail_export(user: Users):

    name = "Export_" + user.first_name + "_" + user.last_name + ".pdf"
    # with tempfile.NamedTemporaryFile() as tmp:
    #     pdf_export_path = Path(tmp) / name

    pdf_export_path = generate_export_pdf(user, name)
    # json_export_path = generate_export_json(user, json_export_path)

    try:
        template = """
            <html>
            <body>
            

    <p>Hello """+str(user.first_name)+""",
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
            attachments=[pdf_export_path] #, json_export_path]
        )
        fm = FastMail(mail_conf)
        await fm.send_message(message)
    finally:
        for path in [pdf_export_path]: #, json_export_path]:
            if os.path.exists(path):
                os.remove(path)
