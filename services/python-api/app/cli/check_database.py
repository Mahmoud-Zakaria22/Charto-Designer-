import sys
import time

from sqlalchemy.exc import SQLAlchemyError

from app.core.database import check_database


def wait_for_database(attempts: int = 12, delay_seconds: float = 1.0) -> bool:
    for attempt in range(1, attempts + 1):
        try:
            check_database()
        except SQLAlchemyError:
            if attempt == attempts:
                return False
            time.sleep(delay_seconds)
        else:
            return True
    return False


def main() -> None:
    if wait_for_database():
        print("PostgreSQL connection valid.")
        return
    print("PostgreSQL connection failed.", file=sys.stderr)
    raise SystemExit(1)
