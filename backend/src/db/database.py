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
_migrations_applied = False


def _ensure_schema_migrations(conn):
    """Ensure all expected columns exist in database tables."""
    global _migrations_applied
    if _migrations_applied:
        return
    try:
        tables = {
            r[0]
            for r in conn.execute(
                "SELECT table_name FROM information_schema.tables WHERE table_schema='main'"
            ).fetchall()
        }

        if 'units' in tables:
            cols = {r[0] for r in conn.execute('describe "units"').fetchall()}
            if 'unit_code' not in cols:
                conn.execute('alter table "units" add column unit_code varchar')

        if 'assessments' in tables:
            cols = {r[0] for r in conn.execute('describe "assessments"').fetchall()}
            if 'file_path' not in cols:
                conn.execute('alter table "assessments" add column file_path varchar')
            if 'score' not in cols:
                conn.execute('alter table "assessments" add column score decimal(5,1)')
            if 'original_filename' not in cols:
                conn.execute('alter table "assessments" add column original_filename varchar')

        if 'documents' in tables:
            cols = {r[0] for r in conn.execute('describe "documents"').fetchall()}
            if 'unit_uuid' not in cols:
                conn.execute('alter table "documents" add column unit_uuid uuid')
            if 'original_filename' not in cols:
                conn.execute('alter table "documents" add column original_filename varchar')

        if 'segal_dashboards' in tables:
            cols = {r[0] for r in conn.execute('describe "segal_dashboards"').fetchall()}
            if 'dashboard_date' not in cols:
                conn.execute('alter table "segal_dashboards" add column dashboard_date timestamp default current_timestamp')
            if 'original_filename' not in cols:
                conn.execute('alter table "segal_dashboards" add column original_filename varchar')

        if 'gallery_images' in tables:
            cols = {r[0] for r in conn.execute('describe "gallery_images"').fetchall()}
            if 'image_date' not in cols:
                conn.execute('alter table "gallery_images" add column image_date timestamp')

        if 'commander_message' in tables:
            cols = {r[0] for r in conn.execute('describe "commander_message"').fetchall()}
            if 'original_filename' not in cols:
                conn.execute('alter table "commander_message" add column original_filename varchar')

        if 'references' in tables:
            cols = {r[0] for r in conn.execute('describe "references"').fetchall()}
            if 'original_filename' not in cols:
                conn.execute('alter table "references" add column original_filename varchar')

        if 'league_scores' in tables:
            cols = {r[0] for r in conn.execute('describe "league_scores"').fetchall()}
            if 'unit_code' not in cols:
                conn.execute('alter table "league_scores" add column unit_code varchar')
            if 'unit_uuid' not in cols:
                conn.execute('alter table "league_scores" add column unit_uuid uuid')

        _migrations_applied = True
    except Exception as e:
        print(f"Schema migration note: {e}")


def close_shared_connection():
    """Explicitly close the shared connection if open."""
    global _shared_conn, _migrations_applied
    with LOCK:
        if _shared_conn is not None:
            try:
                _shared_conn.close()
            except Exception:
                pass
            _shared_conn = None
            _migrations_applied = False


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
            _ensure_schema_migrations(_shared_conn)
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
