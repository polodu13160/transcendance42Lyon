import json
import tempfile
from app.models.classes.Users import Users

def generate_export_json(user: Users)->str:

    user_data = {
        "Firstname":user.first_name,
        "Lastname":user.last_name,
        "Nickname":user.nick_name,
        "Acount creation date":user.date_created.isoformat(),
        "Email":user.user_email,
        "Wallet address":user.address_wallet
    }
    with tempfile.NamedTemporaryFile(
        mode="w",
        suffix=".json",
        encoding="utf-8",
        delete=False
    ) as file:
        json.dump(user_data, file, indent=4, ensure_ascii=False)
        return file.name
