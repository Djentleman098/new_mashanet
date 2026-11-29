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

# Ensure the database directory exists
_db_path = Path(DB_PATH)
_db_path.parent.mkdir(parents=True, exist_ok=True)

LOCK = RLock()


@contextmanager
def get_db_connection():
    """Get a database connection with automatic directory creation."""
    with LOCK:
        conn = duckdb.connect(str(DB_PATH))
        try:
            yield conn
        finally:
            conn.close()
