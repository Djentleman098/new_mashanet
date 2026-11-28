import duckdb
from src.config import DB_PATH
from threading import RLock
from contextlib import contextmanager
LOCK = RLock()
@contextmanager
def get_db_connection():
    with LOCK:
        conn = duckdb.connect(DB_PATH)
        try:
            yield conn
        finally:
            conn.close()
