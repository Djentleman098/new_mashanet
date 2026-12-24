"""Use short, serialized connections to the database selected by the launcher."""
from contextlib import contextmanager
from threading import RLock

import duckdb
from src.config import DB_PATH

LOCK = RLock()


@contextmanager
def get_db_connection():
    with LOCK:
        if not DB_PATH.is_file():
            raise FileNotFoundError("The configured DuckDB database is missing.")
        conn = duckdb.connect(str(DB_PATH))
        try:
            yield conn
        finally:
            conn.close()


def get_table_names():
    """Return list of table names in the database."""
    with get_db_connection() as conn:
        result = conn.execute(
            "SELECT table_name FROM information_schema.tables WHERE table_schema='main' ORDER BY table_name"
        ).fetchall()
        return [row[0] for row in result]
