
import duckdb
from pathlib import Path

# Configuration
DB_PATH = r"db\mashanet.duckdb"
USERNAME = "יהונתן"

# Verify database exists
if not Path(DB_PATH).is_file():
    raise FileNotFoundError(DB_PATH)

with duckdb.connect(DB_PATH) as conn:

    # Create admin role if missing
    conn.execute("""
        INSERT INTO role (role)
        SELECT 'מנהלן'
        WHERE NOT EXISTS (
            SELECT 1 FROM role
            WHERE role = 'מנהלן'
              AND deleted_at IS NULL
        )
    """)

    # Get admin role UUID
    role_uuid = conn.execute("""
        SELECT uuid
        FROM role
        WHERE role = 'מנהלן'
          AND deleted_at IS NULL
    """).fetchone()[0]

    # Grant admin permissions
    conn.execute("""
        INSERT INTO auth (username, role_uuid)
        SELECT ?, ?
        WHERE NOT EXISTS (
            SELECT 1 FROM auth
            WHERE lower(username) = lower(?)
              AND role_uuid = ?
              AND deleted_at IS NULL
        )
    """, [USERNAME, role_uuid, USERNAME, role_uuid])

    print(f"Admin permissions ensured for: {USERNAME}")
