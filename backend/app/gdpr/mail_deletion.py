from app.models.classes.Users import Users
from app.set_mail.set_mail import mail_conf
from fastapi_mail import FastMail, MessageSchema
import os
from app.gdpr.gen_pdf import generate_del_pdf
from anyio import from_thread

async def mail_deletion(user: Users):

    name_pdf = "Deletion_" + user.first_name + "_" + user.last_name + ".pdf"

    pdf_del_path = generate_del_pdf(user, name_pdf)

    try:
        template = """
            <html>
            <body>
            

    <p>Hello """+str(user.first_name)+""",
            <br>You have submitted a request to delete your personal data.<br>
            Here they are :</p>
            Firstname : """+str(user.first_name)+"""<br>
            Lastname : """+str(user.last_name)+"""<br>
            Nickname : """+str(user.nick_name)+"""<br>
            Acount creation date : """+str(user.date_created)+"""<br>
            Email : """+str(user.user_email)+"""<br>
            Adress wallet : """+str(user.address_wallet)+"""<br><br>
            We can comfirm that this data has been completly deleted.
            Please note that deleting this data will also result in the deletion of your account.
            You can download the document as an attachment.
            </body>
            </html>
            """

        message = MessageSchema(
            subject="Fastapi-Mail module",
            recipients=[user.user_email],
            body=template,
            subtype="html",
            attachments=[pdf_del_path]
        )
        fm = FastMail(mail_conf)
        from_thread.run(fm.send_message(message))
    finally:
        for path in [pdf_del_path]:
            if os.path.exists(path):
                os.remove(path)
