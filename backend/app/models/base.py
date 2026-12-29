from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase
from app.core.env import DATABASE_URL
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker


engine = create_engine(f"postgresql://{DATABASE_URL}")

engine_assync = create_async_engine(
    f"postgresql+asyncpg://{DATABASE_URL}"
)


SessionLocalAssync = async_sessionmaker(engine_assync, expire_on_commit=False)

SessionLocal = sessionmaker(engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


class Base(DeclarativeBase):
    pass


