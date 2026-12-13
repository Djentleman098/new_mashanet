import duckdb
import os
import sys
from pathlib import Path

# Get the parent directory of src (which is the backend directory)
_backend_dir = Path(__file__).resolve().parent.parent

# Add the backend directory to path to allow imports from src
if str(_backend_dir) not in sys.path:
    sys.path.insert(0, str(_backend_dir))

from src.config import DB_PATH
from threading import RLock
from contextlib import contextmanager

LOCK = RLock()
_shared_conn = None


def close_shared_connection():
    """Explicitly close the shared connection if open."""
    global _shared_conn
    with LOCK:
        if _shared_conn is not None:
            try:
                _shared_conn.close()
            except Exception:
                pass
            _shared_conn = None


@contextmanager
def get_db_connection():
    """Get a database connection with automatic directory creation and connection reuse.

    DuckDB connection is kept open under RLock to eliminate the overhead
    of re-opening the database file on every query while keeping thread safety.
    """
    global _shared_conn
    with LOCK:
        Path(DB_PATH).parent.mkdir(parents=True, exist_ok=True)
        if _shared_conn is None:
            _shared_conn = duckdb.connect(str(DB_PATH))
        try:
            yield _shared_conn
        except Exception:
            try:
                _shared_conn.close()
            except Exception:
                pass
            _shared_conn = None
            raise


def get_table_names():
    """Return list of table names in the database."""
    with get_db_connection() as conn:
        result = conn.execute(
            "SELECT table_name FROM information_schema.tables WHERE table_schema='main' ORDER BY table_name"
        ).fetchall()
        return [row[0] for row in result]
