from app.models.classes.Users import Users
from app.set_mail.set_mail import mail_conf
from fastapi_mail import FastMail, MessageSchema
import os
from app.gdpr.gen_pdf import generate_export_pdf
from anyio import from_thread

def mail_nickname(user: Users):

    template = """
        <html>
        <body>
        

<p>Hello """+str(user.first_name)+""",
        <br>You have edited your nickname !<br>
        Your new nickname is """+str(user.nick_name)+"""<br>
        </body>
        </html>
        """

    message = MessageSchema(
        subject="Fastapi-Mail module",
        recipients=[user.user_email],
        body=template,
        subtype="html",
    )
    fm = FastMail(mail_conf)
    from_thread.run(fm.send_message, message)

def mail_reset_password(user: Users):
    
    template = """
        <html>
        <body>
        

<p>Hello """+str(user.first_name)+""",
        <br>We can comfirm, you have edited your password !<br>
        </body>
        </html>
        """

    message = MessageSchema(
        subject="Fastapi-Mail module",
        recipients=[user.user_email],
        body=template,
        subtype="html",
    )
    fm = FastMail(mail_conf)
    from_thread.run(fm.send_message, message)