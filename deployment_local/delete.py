
import duckdb
from pathlib import Path

# Configuration
DB_PATH = r"db\mashanet.duckdb"
USERNAME = "יהונתן"

# Verify database exists
if not Path(DB_PATH).is_file():
    raise FileNotFoundError(DB_PATH)

with duckdb.connect(DB_PATH) as conn:

    deleted = conn.execute("""
        DELETE FROM auth
        WHERE lower(username) = lower(?)
        RETURNING username
    """, [USERNAME]).fetchall()

    print(f"User: {USERNAME}")
    print(f"Deleted records: {len(deleted)}")
