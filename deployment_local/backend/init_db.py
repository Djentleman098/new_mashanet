import argparse
import os
import sys
from pathlib import Path

# Add the parent directory of this file to the path for imports
# This allows importing from src/ module
script_dir = Path(__file__).resolve().parent
if str(script_dir) not in sys.path:
    sys.path.insert(0, str(script_dir))

from src.config import ROOT
from src.db.database import get_db_connection

# Use DB_DIR from environment or default to ROOT/db
DB_DIR = Path(os.environ.get('DB_DIR', ROOT / 'db'))


def init_database(admin_username=None, seed_data=False):
    """Initialize the database with schema and optional admin user."""
    print(f"Database directory: {DB_DIR}")
    print(f"Root directory: {ROOT}")

    with get_db_connection() as conn:
        # Run schema
        schema_path = DB_DIR / 'schema.sql'
        if schema_path.exists():
            print(f"Loading schema from {schema_path}")
            conn.execute(schema_path.read_text(encoding='utf-8'))
        else:
            print(f"Warning: Schema file not found at {schema_path}")

        # Initialize admin if specified
        if admin_username:
            print(f"Creating admin user: {admin_username}")
            conn.execute('begin')
            try:
                for role in ('admin', 'read_only'):
                    conn.execute(
                        'insert into role (role) select ? where not exists (select 1 from role where role=? and deleted_at is null)',
                        [role, role]
                    )
                admin_role_uuid = conn.execute(
                    'select uuid from role where role=? and deleted_at is null', ['admin']
                ).fetchone()
                if admin_role_uuid:
                    conn.execute(
                        """insert into auth (username, role_uuid)
                           select ?, ? where not exists (
                               select 1 from auth a
                               where lower(a.username)=lower(?) and a.role_uuid=? and a.deleted_at is null
                           )""",
                        [admin_username, admin_role_uuid[0], admin_username, admin_role_uuid[0]]
                    )
                conn.execute('commit')
                print(f"Admin user '{admin_username}' initialized with admin role")
            except Exception as e:
                conn.execute('rollback')
                raise

    print('Database initialized successfully')

    # Seed development data if requested
    if seed_data:
        seed_path = DB_DIR / 'seed_data.sql'
        if seed_path.exists():
            print('Seeding development data...')
            with get_db_connection() as conn:
                conn.execute(seed_path.read_text(encoding='utf-8'))
            print('Seed data loaded successfully')
        else:
            print('Warning: Seed file not found at', seed_path)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Initialize the Mashanet database')
    parser.add_argument('--admin', help='Explicitly grant initial admin role to this username')
    parser.add_argument('--seed', action='store_true', help='Also seed development data')
    args = parser.parse_args()

    init_database(args.admin, args.seed)
