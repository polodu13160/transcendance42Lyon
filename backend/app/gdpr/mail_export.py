from app.models.classes.Users import Users
from app.set_mail.set_mail import mail_conf
from fastapi_mail import FastMail, MessageSchema
import os
from app.gdpr.gen_pdf import generate_export_pdf

async def mail_export(user: Users):

    name_pdf = "Export_" + user.first_name + "_" + user.last_name + ".pdf"
    # name_json = "Export_" + user.first_name + "_" + user.last_name + ".json"

    pdf_export_path = generate_export_pdf(user, name_pdf)
    # json_export_path = generate_export_json(user, name_json)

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
