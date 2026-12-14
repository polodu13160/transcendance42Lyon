from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy_utils import StringEncryptedType
from sqlalchemy_utils.types.encrypted.encrypted_type import AesGcmEngine

from app.core.env import SECRET_KEY
from app.models.base import Base


class DevelopmentWallet(Base):
    __tablename__ = "development_wallets"

    name: Mapped[str] = mapped_column(String, primary_key=True)
    address_wallet: Mapped[str] = mapped_column(String, nullable=False, unique=True)
    key_private_wallet: Mapped[str] = mapped_column(
        StringEncryptedType(String, SECRET_KEY, AesGcmEngine), nullable=False
    )
