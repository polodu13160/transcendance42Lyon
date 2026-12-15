import tempfile
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from app.models.classes.Users import Users

def generate_pdf(user: Users)->str:

    with tempfile.NamedTemporaryFile(
        suffix=".pdf",
        delete=False
    ) as file:
        file_path = file.name

    pdf = canvas.Canvas(file_path, pagesize=A4)
    pdf.setFont("Helvetica-Bold", 18)
    pdf.drawString(50, 800, "Personal Data Export")
    
    pdf.setFont("Helvetica", 12)

    data = [
        f"Firstname: {user.first_name}",
        f"Lastname: {user.last_name}",
        f"Nickname: {user.nick_name}",
        f"Creation date: {user.date_created}",
        f"Email: {user.user_email}",
        f"Wallet address: {user.address_wallet}"
    ]

    y = 750

    for line in data:
        pdf.drawString(50, y, line)
        y -= 25

    pdf.save()
    return file_path
