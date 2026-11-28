import argparse
import os
from pathlib import Path
from src.config import ROOT
from src.db.database import get_db_connection

# In Docker, ROOT might be / instead of /app, so use explicit path
DB_DIR = Path(os.environ.get('DB_DIR', '/app/db'))

parser = argparse.ArgumentParser()
parser.add_argument('--admin', help='Explicitly grant initial admin role to this username')
parser.add_argument('--seed', action='store_true', help='Also seed development data')
args = parser.parse_args()

with get_db_connection() as conn:
    # Run schema - use explicit path for Docker compatibility
    schema_path = DB_DIR / 'schema.sql'
    conn.execute(schema_path.read_text(encoding='utf-8'))

    # Initialize admin if specified
    if args.admin:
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
                    [args.admin, admin_role_uuid[0], args.admin, admin_role_uuid[0]]
                )
            conn.execute('commit')
        except Exception:
            conn.execute('rollback')
            raise

print('Database initialized')

# Seed development data if requested
if args.seed:
    seed_path = DB_DIR / 'seed_data.sql'
    if seed_path.exists():
        print('Seeding development data...')
        with get_db_connection() as conn:
            conn.execute(seed_path.read_text(encoding='utf-8'))
        print('Seed data loaded successfully')
    else:
        print('Warning: Seed file not found at', seed_path)
