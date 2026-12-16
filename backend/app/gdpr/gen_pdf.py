import tempfile
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from app.models.classes.Users import Users
from pathlib import Path

def generate_export_pdf(user: Users, file_path: str)->str:

    # with tempfile.NamedTemporaryFile(
    #     suffix=".pdf",
    #     delete=False
    # ) as file:
    #     file_path = file.name

    pdf = canvas.Canvas(file_path, pagesize=A4)
    pdf.setFont("Helvetica-Bold", 18)
    pdf.drawString(50, 800, "Personal Data Export")
    
    pdf.setFont("Helvetica", 12)
    pdf.drawString(50, 775, "You have submitted a request to export your personal data.")
    pdf.drawString(50, 760, "Here they are :")

    data = [
        f"Firstname: {user.first_name}",
        f"Lastname: {user.last_name}",
        f"Nickname: {user.nick_name}",
        f"Creation date: {user.date_created}",
        f"Email: {user.user_email}",
        f"Wallet address: {user.address_wallet}"
    ]

    y = 740

    for line in data:
        pdf.drawString(50, y, line)
        y -= 15

    pdf.save()
    return file_path

def generate_del_pdf(user: Users)->str:

    with tempfile.NamedTemporaryFile(
        suffix=".pdf",
        delete=False
    ) as file:
        file_path = file.name

    pdf = canvas.Canvas(file_path, pagesize=A4)
    pdf.setFont("Helvetica-Bold", 18)
    pdf.drawString(50, 800, "Personal Data Deletion")
    
    pdf.setFont("Helvetica", 12)
    pdf.drawString(50, 775, "You have submitted a request to delete your personal data.")
    pdf.drawString(50, 760, "Here they are :")

    data = [
        f"Firstname: {user.first_name}",
        f"Lastname: {user.last_name}",
        f"Nickname: {user.nick_name}",
        f"Creation date: {user.date_created}",
        f"Email: {user.user_email}",
        f"Wallet address: {user.address_wallet}"
    ]

    y = 740

    for line in data:
        pdf.drawString(50, y, line)
        y -= 15

    y -= 10
    pdf.drawString(50, y, "We can comfirm that this data has been completly deleted.")
    y -= 15
    pdf.drawString(50, y, "Please note that deleting this data will also result in the deletion of your account.")

    pdf.save()
    return file_path