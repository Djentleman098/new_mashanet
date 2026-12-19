import argparse
import os
import sys
from pathlib import Path

# Add the parent directory of this file to the path for imports
# This allows importing from src/ module
script_dir = Path(__file__).resolve().parent
if str(script_dir) not in sys.path:
    sys.path.insert(0, str(script_dir))

from src.config import ROOT, DB_PATH, DEV_USERNAME, TABLES
from src.db.database import get_db_connection, get_table_names


def init_database(admin_username=None, seed_data=False):
    """Initialize the database with schema and optional admin user."""
    print(f"Root directory: {ROOT}")

    # Get expected tables from config
    from src.config import TABLES

    # Apply schema to database (CREATE TABLE IF NOT EXISTS is idempotent)
    with get_db_connection() as conn:
        schema_path = ROOT / 'db' / 'schema.sql'
        if not schema_path.exists():
            schema_path = Path(DB_PATH).parent / 'schema.sql'
        if schema_path.exists():
            print(f"Loading schema from {schema_path}")
            conn.execute(schema_path.read_text(encoding='utf-8'))
        else:
            print(f"ERROR: Schema file not found at {schema_path}")
            return False

    # Verify all tables were created
    created_tables = set(get_table_names())
    expected_tables = set(TABLES)
    missing_tables = expected_tables - created_tables

    if missing_tables:
        print(f"ERROR: Schema initialization incomplete. Missing tables: {sorted(missing_tables)}")
        print(f"       Created tables: {sorted(created_tables)}")
        return False

    print(f"All {len(expected_tables)} tables created successfully.")

    # Ensure required columns exist on all tables
    with get_db_connection() as conn:
        for tbl in ('system_versions', 'references', 'contact', 'commander_message', 'units', 'assessments', 'documents', 'segal_dashboards', 'gallery_images', 'league_scores', 'moreshet_articles'):
            try:
                cols = {r[0] for r in conn.execute(f'describe "{tbl}"').fetchall()}
            except Exception:
                continue
            if tbl in ('system_versions', 'references', 'assessments') and 'file_path' not in cols:
                conn.execute(f'alter table "{tbl}" add column file_path varchar')
            if tbl == 'assessments':
                if 'score' not in cols:
                    conn.execute('alter table "assessments" add column score decimal(5,1)')
            if tbl == 'units' and 'unit_code' not in cols:
                conn.execute('alter table "units" add column unit_code varchar')
            if tbl == 'documents' and 'unit_uuid' not in cols:
                conn.execute('alter table "documents" add column unit_uuid uuid')
            if tbl == 'segal_dashboards' and 'dashboard_date' not in cols:
                conn.execute('alter table "segal_dashboards" add column dashboard_date timestamp default current_timestamp')
            if tbl == 'gallery_images' and 'image_date' not in cols:
                conn.execute('alter table "gallery_images" add column image_date timestamp')
            if tbl in ('documents', 'commander_message', 'references', 'segal_dashboards', 'assessments') and 'original_filename' not in cols:
                conn.execute(f'alter table "{tbl}" add column original_filename varchar')
            if tbl == 'league_scores':
                if 'unit_code' not in cols:
                    conn.execute('alter table "league_scores" add column unit_code varchar')
                if 'unit_uuid' not in cols:
                    conn.execute('alter table "league_scores" add column unit_uuid uuid')
            if tbl == 'moreshet_articles':
                if 'article_type' not in cols:
                    conn.execute('alter table "moreshet_articles" add column article_type varchar default \'main\'')
            if tbl == 'contact':
                if 'category' not in cols:
                    conn.execute('alter table "contact" add column category varchar')
                if 'matkal_ext' not in cols:
                    conn.execute('alter table "contact" add column matkal_ext varchar')
            if tbl == 'commander_message':
                if 'display_mode' not in cols:
                    conn.execute('alter table "commander_message" add column display_mode varchar default \'text\'')

    # Initialize all standard branch roles (removed admin and read_only)
    ALL_ROLES = [
        'מנהלן',
        'ענף תוה"ד',
        'ענף תוב"ם',
        'ענף כ"א',
        'ענף ביקורת אכ"א',
        'בה"ד 11',
        'רמ"ד הו"ב',
    ]
    with get_db_connection() as conn:
        # Deactivate / soft-delete obsolete roles 'admin' and 'read_only'
        conn.execute(
            "update role set deleted_at=current_timestamp where role in ('admin', 'read_only') and deleted_at is null"
        )
        for r in ALL_ROLES:
            conn.execute(
                'insert into role (role) select ? where not exists (select 1 from role where role=? and deleted_at is null)',
                [r, r]
            )

    # Initialize admin users (assigned strictly to מנהלן)
    admin_candidates = set(filter(None, [admin_username, DEV_USERNAME, os.getenv('USERNAME'), 'johna', 'admin', 'יהונתן']))
    with get_db_connection() as conn:
        admin_role_row = conn.execute(
            "select uuid from role where role='מנהלן' and deleted_at is null"
        ).fetchone()
        if admin_role_row:
            for candidate in admin_candidates:
                print(f"Ensuring admin user permissions: {candidate}")
                conn.execute(
                    """insert into auth (username, role_uuid)
                       select ?, ? where not exists (
                           select 1 from auth a
                           where lower(a.username)=lower(?) and a.role_uuid=? and a.deleted_at is null
                       )""",
                    [candidate, admin_role_row[0], candidate, admin_role_row[0]]
                )
    print("Admin users initialized successfully")

    # Seed branch sample users for seamless local and production permissions
    BRANCH_TEST_USERS = [
        ('s8638260', 'ענף תוה"ד'),
        ('tohad_user', 'ענף תוה"ד'),
        ('tovam_user', 'ענף תוב"ם'),
        ('ka_user', 'ענף כ"א'),
        ('aka_user', 'ענף ביקורת אכ"א'),
        ('bahad11_user', 'בה"ד 11'),
        ('hov_user', 'רמ"ד הו"ב'),
    ]
    with get_db_connection() as conn:
        for u, r_name in BRANCH_TEST_USERS:
            r_uuid = conn.execute('select uuid from role where role=? and deleted_at is null', [r_name]).fetchone()
            if r_uuid:
                conn.execute(
                    """insert into auth (username, role_uuid)
                       select ?, ? where not exists (
                           select 1 from auth a
                           where lower(a.username)=lower(?) and a.role_uuid=? and a.deleted_at is null
                       )""",
                    [u, r_uuid[0], u, r_uuid[0]]
                )

    print('Database initialization completed successfully')

    # Seed development data if requested
    if seed_data:
        seed_path = ROOT / 'db' / 'seed_data.sql'
        if not seed_path.exists():
            seed_path = Path(DB_PATH).parent / 'seed_data.sql'
        if seed_path.exists():
            print(f'Seeding development data from {seed_path}...')
            with get_db_connection() as conn:
                conn.execute(seed_path.read_text(encoding='utf-8'))
            print('Seed data loaded successfully')
        else:
            print('Warning: Seed file not found at', seed_path)

    return True


def validate_database():
    """Validate that the database has all expected tables, creating missing ones non-destructively."""
    from src.config import TABLES

    db_path = Path(DB_PATH)

    if not db_path.exists():
        print(f"ERROR: Database file not found at {db_path}")
        return False

    # Apply schema to ensure any newly added tables exist (non-destructive)
    with get_db_connection() as conn:
        schema_path = ROOT / 'db' / 'schema.sql'
        if not schema_path.exists():
            schema_path = Path(DB_PATH).parent / 'schema.sql'
        if schema_path.exists():
            conn.execute(schema_path.read_text(encoding='utf-8'))

    existing_tables = set(get_table_names())
    expected_tables = set(TABLES)
    missing_tables = expected_tables - existing_tables
    extra_tables = existing_tables - expected_tables

    if missing_tables:
        print(f"ERROR: Database missing {len(missing_tables)} expected tables: {sorted(missing_tables)}")
        return False

    if extra_tables:
        print(f"WARNING: Database contains {len(extra_tables)} unexpected tables: {sorted(extra_tables)}")

    print(f"Validation passed: Database has all {len(expected_tables)} expected tables.")
    return True


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Initialize the Mashanet database')
    parser.add_argument('--admin', help='Explicitly grant initial admin role to this username')
    parser.add_argument('--seed', action='store_true', help='Also seed development data')
    parser.add_argument('--validate', action='store_true', help='Validate existing database instead of initializing')
    args = parser.parse_args()

    if args.validate:
        success = validate_database()
        sys.exit(0 if success else 1)

    success = init_database(args.admin, args.seed)
    sys.exit(0 if success else 1)
