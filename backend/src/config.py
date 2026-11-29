import os
from pathlib import Path
from dotenv import load_dotenv


def get_root_path():
    """Get the root path of the application.

    This function handles multiple scenarios:
    1. Running from source: backend/src/config.py -> root/
    2. Running from deployment: deployment/backend/src/config.py -> deployment/
    3. Running directly from root: root/backend/src/config.py -> root/
    """
    # Get the script's directory
    script_path = Path(__file__).resolve()

    # If running from a deployment package or source
    # The script would be at root/backend/src/config.py
    if script_path.name == 'config.py' and script_path.parent.name == 'src':
        # Go up two levels: src/ -> backend/ -> root/
        candidate = script_path.parent.parent
        if (candidate / 'db').exists() or (candidate / 'frontend').exists():
            return candidate

    # Check parent directories for a root-like structure
    for parent in script_path.parents:
        # Look for a directory containing both 'db' and 'backend' folders
        # or a directory with 'db' that has a 'schema.sql'
        if (parent / 'db' / 'schema.sql').exists():
            return parent
        if (parent / 'backend' / 'src').exists() and (parent / 'db').exists():
            return parent
        if (parent / 'frontend' / 'dist').exists() and (parent / 'backend').exists():
            return parent

    # If running from a deployment package with separate structure
    for parent in script_path.parents:
        if (parent / 'db').exists():
            return parent

    # Fallback to parent of backend directory
    if script_path.parent.parent.name == 'backend':
        candidate = script_path.parent.parent.parent
        if (candidate / 'db').exists():
            return candidate

    # Last fallback: check if we're in backend directory
    cwd = Path.cwd()
    if cwd.name == 'backend':
        candidate = cwd.parent
        if (candidate / 'db').exists():
            return candidate

    return Path.cwd()


ROOT = get_root_path()

# Load environment file from multiple possible locations
env_paths = [
    ROOT / 'backend' / '.env',
    ROOT / '.env',
    Path.cwd() / '.env',
]

for env_path in env_paths:
    if env_path.exists():
        load_dotenv(env_path)
        break

# Default paths
default_db_path = ROOT / 'db' / 'mashanet.duckdb'
default_files_path = ROOT / 'db' / 'files'

# Helper to get env var or default (handles empty string from .env)
def get_env_path(name, default):
    value = os.getenv(name, '')
    if value and value.strip():
        return Path(value).resolve()
    return Path(default).resolve()

# Environment variables
DB_PATH = get_env_path('DB_PATH', str(default_db_path))
FILES_PATH = get_env_path('FILES_PATH', str(default_files_path))
AD_SERVER = os.getenv('AD_SERVER', '').strip()
AD_DOMAIN = os.getenv('AD_DOMAIN', '').strip()
AD_SERVICE_USER = os.getenv('AD_SERVICE_USER', '').strip()
AD_SERVICE_PASSWORD = os.getenv('AD_SERVICE_PASSWORD', '')
AD_SEARCH_BASE = os.getenv('AD_SEARCH_BASE', '').strip()
DEV_USERNAME = os.getenv('DEV_USERNAME', '').strip()

# Screen configuration - maps view names to their data requirements
SCREEN_MAP = {
    'home': ['commander_message', 'domains', 'categories', 'updates', 'links'],
    'torah': ['documents', 'domains', 'subjects', 'document_types', 'categories', 'references'],
    'asmachta': ['references', 'domains', 'subjects', 'reference_types', 'links'],
    'maarachot': ['system_versions', 'domains', 'subjects', 'documents', 'system_version_subject', 'system_version_document'],
    'bikoret': ['assessments', 'units', 'documents', 'categories'],
    'tachkirim': ['assessments', 'units', 'documents', 'reviews'],
    'hatmaa': ['documents', 'domains', 'subjects', 'document_types', 'categories', 'references'],
}

# List of all tables in the database
TABLES = (
    'visits', 'role', 'auth', 'links', 'categories', 'subjects', 'updates', 'contact',
    'commander_message', 'domains', 'document_types', 'documents', 'document_subject',
    'document_domain', 'reference_types', 'references', 'reference_subject',
    'reference_domain', 'system_versions', 'system_version_subject', 'system_version_document',
    'units', 'assessments', 'reviews', 'league_scores'
)
