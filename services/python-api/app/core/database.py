from functools import lru_cache

from sqlalchemy import Engine, create_engine, text

from app.core.config import get_settings


def create_database_engine(database_url: str | None = None) -> Engine:
    url = database_url or get_settings().database_url
    connect_args = {"connect_timeout": 5} if url.startswith("postgresql+psycopg://") else {}
    return create_engine(url, pool_pre_ping=True, connect_args=connect_args)


@lru_cache
def get_engine() -> Engine:
    return create_database_engine()


def check_database(engine: Engine | None = None) -> None:
    active_engine = engine or get_engine()
    with active_engine.connect() as connection:
        connection.execute(text("SELECT 1"))
