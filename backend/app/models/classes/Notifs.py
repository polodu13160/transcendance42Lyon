from app.models.base import Base
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import DateTime, func, String, BigInteger, Enum, ForeignKey, Boolean
import datetime
import enum

class ColorsEnumNotifs(enum.IntEnum):
    Red = 1
    Green = 0



class Notifs(Base):
    __tablename__ = "notifs"

    user: Mapped["Users"] = relationship(back_populates="notifs")


    id_notif: Mapped[int] = mapped_column(primary_key=True, type_= BigInteger)
    date_deleted: Mapped[datetime.datetime] = mapped_column(DateTime(timezone=True))
    date_created: Mapped[datetime.datetime] = mapped_column(type_= DateTime(timezone=True), default=func.now())
    send_front: Mapped[bool] = mapped_column(type_= Boolean, default=False)
    message: Mapped[str] = mapped_column(String(500))
    id_user: Mapped[int] = mapped_column(ForeignKey("users.id_user", name='fk_user_id_notif_ud'), nullable = False)
    colors: Mapped[ColorsEnumNotifs] = mapped_column(Enum(ColorsEnumNotifs))       
