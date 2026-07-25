from sqlalchemy import create_engine

from app.core.database import check_database


def test_database_check_executes_a_query() -> None:
    engine = create_engine("sqlite+pysqlite:///:memory:")

    check_database(engine)
