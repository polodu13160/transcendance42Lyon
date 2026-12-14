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



# Default account is seeded on every database; sharing is temporary in development.
ADMIN_USERNAME = os.environ.get("ADMIN_USERNAME", "admin")
ADMIN_EMAIL = os.environ.get("ADMIN_EMAIL", "admin@example.com")
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "admin")
_DEVELOPMENT = ENVIRONMENT.upper() in {"DEV", "DEVELOPMENT", "LOCAL", "TEST"}
DEV_SHARED_WALLET = os.environ.get("DEV_SHARED_WALLET", "true" if _DEVELOPMENT else "false").lower() == "true"
if DEV_SHARED_WALLET and not _DEVELOPMENT:
    raise ValueError("DEV_SHARED_WALLET is only available in development/test")
