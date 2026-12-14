from app.models.base import Base
from sqlalchemy.orm import Mapped, mapped_column
from app.core.env import SECRET_KEY
import datetime
from sqlalchemy import String, Integer, DateTime, ForeignKey, Boolean, Index, text
from sqlalchemy import func, BigInteger
from sqlalchemy.orm import relationship
from sqlalchemy_utils import StringEncryptedType
from sqlalchemy_utils.types.encrypted.encrypted_type import AesGcmEngine


class Users(Base):
    __tablename__ = "users"
    __table_args__ = (
        Index(
            "uq_users_individual_address_wallet",
            "address_wallet",
            unique=True,
            postgresql_where=text("uses_shared_wallet = false"),
        ),
    )
    #relation
    ass_history_cards: Mapped[list["History_cards"]] = relationship()
    ass_get_exchange: Mapped[list["Get_Exchanges"]] = relationship(back_populates="user")
    purchases: Mapped[list["Purchases"]]= relationship(secondary= "buy",back_populates="users")

    #column
    id_user: Mapped[int] = mapped_column(primary_key=True, type_= BigInteger, autoincrement=True)
    last_name: Mapped[str] = mapped_column(type_= String(100), nullable=False)
    first_name: Mapped[str] = mapped_column(type_= String(100), nullable=False)
    nick_name: Mapped[str] = mapped_column(type_=String(100), nullable= False, unique=True)
    date_created: Mapped[datetime.datetime] = mapped_column(type_= DateTime(timezone=True), default=func.now())
    address_wallet: Mapped[str | None] = mapped_column(type_= String, nullable= True)
    uses_shared_wallet: Mapped[bool] = mapped_column(Boolean, default=False, server_default=text("false"), nullable=False)
    key_private_wallet: Mapped[str | None] = mapped_column(StringEncryptedType(String, SECRET_KEY, AesGcmEngine), nullable=True)
    date_free_pack: Mapped[datetime.datetime] = mapped_column(type_= DateTime(True), default=func.now())

    # For authentification
    user_email: Mapped[str] = mapped_column(String(255), unique=True, index=False)
    password_hash: Mapped[str | None]
    is_email_verified: Mapped[bool] = mapped_column(default=False)

    code_sent: Mapped[str] = mapped_column(type_=String, nullable=True)
    code_expire_at: Mapped[datetime.datetime] = mapped_column(type_=DateTime(True), nullable=True)
