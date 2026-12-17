from dotenv import load_dotenv
import os

load_dotenv()

DATABASE_URL = os.environ.get("DATABASE_URL")
if not DATABASE_URL:
    raise ValueError(".env is not good : : DATABASE_URL is required")

CLIENT_ID = os.environ.get("CLIENT_ID")
if not CLIENT_ID:
    raise ValueError(".env is not good : CLIENT_ID is required")

CLIENT_SECRET = os.environ.get("CLIENT_SECRET")
if not CLIENT_SECRET:
    raise ValueError(".env is not good : CLIENT_SECRET is required")
GRANT_TYPE = os.environ.get("GRANT_TYPE")
if not GRANT_TYPE:
    raise ValueError(".env is not good : GRANT_TYPE is required")
ENVIRONMENT = os.environ.get("ENVIRONMENT")
if not ENVIRONMENT:
    raise ValueError(".env is not good : ENVIRONMENT is required")
URL_CRYPTO = os.environ.get("URL_CRYPTO")
if not URL_CRYPTO:
    raise ValueError(".env is not good : URL_CRYPTO is required")
PORT_CRYPTO = os.environ.get("PORT_CRYPTO")
if not PORT_CRYPTO:
    raise ValueError(".env is not good : PORT_CRYPTO is required")
BACKEND_PRIVATE_KEY = os.environ.get("BACKEND_PRIVATE_KEY")
if not BACKEND_PRIVATE_KEY:
    raise ValueError(".env is not good : BACKEND_PRIVATE_KEY is required")
BACKEND_CRYPTO_WALLET = os.environ.get("BACKEND_CRYPTO_WALLET")
if not BACKEND_CRYPTO_WALLET:
    raise ValueError(".env is not good : BACKEND_CRYPTO_WALLET is required")
SECRET_KEY = os.environ.get("SECRET_KEY")
if not SECRET_KEY:
    raise ValueError(".env is not good : SECRET_KEY is required")

GITHUB_CLIENT_ID = os.environ.get("GITHUB_CLIENT_ID")
if not GITHUB_CLIENT_ID:
    raise ValueError(".env is not good : GITHUB_CLIENT_ID is required")

GITHUB_CLIENT_SECRET = os.environ.get("GITHUB_CLIENT_SECRET")
if not GITHUB_CLIENT_SECRET:
    raise ValueError(".env is not good : GITHUB_CLIENT_SECRET is required")

SESSION_SECRET = os.environ.get("SESSION_SECRET")
if not SESSION_SECRET:
    raise ValueError(".env is not good : SESSION_SECRET is required")

EMAIL_USER = os.environ.get("EMAIL_USER")
if not EMAIL_USER:
    raise ValueError(".env is not good : EMAIL_USER is required")

EMAIL_PASS = os.environ.get("EMAIL_PASS")
if not EMAIL_PASS:
    raise ValueError(".env is not good : EMAIL_PASS is required")

SENDER_MAIL = os.environ.get("SENDER_MAIL")
if not SENDER_MAIL:
    raise ValueError(".env is not good : SENDER_MAIL is required")

EMAIL_PORT = os.environ.get("EMAIL_PORT")
if not EMAIL_PORT:
    raise ValueError(".env is not good : EMAIL_PORT is required")

SMTP_SERVER = os.environ.get("SMTP_SERVER")
if not SMTP_SERVER:
    raise ValueError(".env is not good : SMTP_SERVER is required")
