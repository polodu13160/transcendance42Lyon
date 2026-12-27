from app.models.base import Base
from sqlalchemy.orm import Mapped, mapped_column
from app.core.env import SECRET_KEY
import datetime
from sqlalchemy import String, Integer, DateTime, ForeignKey
from sqlalchemy import func, BigInteger
from sqlalchemy import Table, Column, CheckConstraint
from sqlalchemy.orm import relationship
from sqlalchemy_utils import StringEncryptedType
from sqlalchemy_utils.types.encrypted.encrypted_type import AesGcmEngine

follow = Table(
    "follow",
    Base.metadata,
    Column("id_follower", BigInteger, ForeignKey("users.id_user", ondelete="CASCADE"), primary_key=True),
    Column("id_followed", BigInteger, ForeignKey("users.id_user", ondelete="CASCADE"), primary_key=True),
    CheckConstraint("id_follower <> id_followed", name="ck_no_self_follow")
)

class Users(Base):
    __tablename__ = "users"
    #relation
    ass_history_cards: Mapped[list["History_cards"]] = relationship()
    ass_get_exchange: Mapped[list["Get_Exchanges"]] = relationship(back_populates="user")
    purchases: Mapped[list["Purchases"]]= relationship(secondary= "buy",back_populates="users")
    notifs: Mapped[list["Notifs"]] = relationship(back_populates="user")

    #column
    id_user: Mapped[int] = mapped_column(primary_key=True, type_= BigInteger, autoincrement=True)
    last_name: Mapped[str] = mapped_column(type_= String(100), nullable=False)
    first_name: Mapped[str] = mapped_column(type_= String(100), nullable=False)
    nick_name: Mapped[str] = mapped_column(type_=String(100), nullable= False, unique=True)
    date_created: Mapped[datetime.datetime] = mapped_column(type_= DateTime(timezone=True), default=func.now())
    address_wallet: Mapped[str | None] = mapped_column(type_= String, nullable= True)
    key_private_wallet: Mapped[str | None] = mapped_column(StringEncryptedType(String, SECRET_KEY, AesGcmEngine), nullable=True)
    date_free_pack: Mapped[datetime.datetime] = mapped_column(type_= DateTime(True), default=func.now())
    image_profile_url: Mapped[str | None] = mapped_column(type_=String(200), nullable=True)

    # For authentification
    user_email: Mapped[str] = mapped_column(String(255), unique=True, index=False)
    password_hash: Mapped[str | None]
    is_email_verified: Mapped[bool] = mapped_column(default=False)

    code_sent: Mapped[str] = mapped_column(type_=String, nullable=True)
    code_expire_at: Mapped[datetime.datetime] = mapped_column(type_=DateTime(True), nullable=True)
    _2fa_valid_untill: Mapped[datetime.datetime | None] = mapped_column(type_=DateTime(True), nullable=True)

    nb_data_exports_today: Mapped[int] = mapped_column(type_=Integer, nullable=True)
    date_of_third_export: Mapped[datetime.datetime] = mapped_column(type_=DateTime(True), nullable=True)

    followers: Mapped[list["Users"]] = relationship(
        secondary=follow,
        primaryjoin=lambda: Users.id_user == follow.c.id_followed,
        secondaryjoin=lambda: Users.id_user == follow.c.id_follower,
        back_populates="following"
    )
    following: Mapped[list["Users"]] = relationship(
        secondary=follow,
        primaryjoin=lambda: Users.id_user == follow.c.id_follower,
        secondaryjoin=lambda: Users.id_user == follow.c.id_followed,
        back_populates="followers"
    )