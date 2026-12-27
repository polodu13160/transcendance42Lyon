from app.models.base import Base
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy import DateTime, func, String, BigInteger, Enum
import datetime
import enum

class ColorsEnumNotifs(enum.IntEnum):
    Red = 1
    Green = 0



class Notifs(Base):
    __tablename__ = "notifs"
    id_notif: Mapped[int] = mapped_column(primary_key=True, type_= BigInteger)
    date_deleted: Mapped[datetime.datetime] = mapped_column(DateTime(timezone=True))
    date_created: Mapped[datetime.datetime] = mapped_column(type_= DateTime(timezone=True), default=func.now())
    message: Mapped[str] = mapped_column(String(500))
    colors: Mapped[ColorsEnumNotifs] = mapped_column(Enum(ColorsEnumNotifs))       
