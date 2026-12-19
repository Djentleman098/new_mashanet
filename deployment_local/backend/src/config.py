import os
from pathlib import Path
from dotenv import load_dotenv


def load_env_file():
    """Load the .env file and return the root path."""
    script_path = Path(__file__).resolve()

    # In both source repo and deployments, config.py is at <ROOT>/backend/src/config.py
    root_candidate = None
    if len(script_path.parents) >= 3:
        candidate = script_path.parents[2]
        if (candidate / 'backend').exists():
            root_candidate = candidate

    if root_candidate is None:
        for parent in script_path.parents:
            if (parent / 'db').exists() and (parent / 'backend').exists():
                root_candidate = parent
                break

    if root_candidate is None:
        root_candidate = script_path.parents[2] if len(script_path.parents) >= 3 else Path.cwd()

    # Load .env file from application root or backend directory
    env_paths = [
        root_candidate / 'backend' / '.env',
        root_candidate / '.env',
    ]

    for env_path in env_paths:
        if env_path.is_file():
            load_dotenv(env_path)
            break

    return root_candidate


# Load .env first, then set ROOT
ROOT = load_env_file()

# Helper to get env var or default path (relative paths always resolve against ROOT)
def get_env_path(name, default_rel_path):
    value = os.getenv(name, '').strip()
    if value:
        p = Path(value)
        return (p if p.is_absolute() else (ROOT / p)).resolve()
    return (ROOT / default_rel_path).resolve()

# Environment variables
DB_PATH = get_env_path('DB_PATH', 'db/mashanet.duckdb')
FILES_PATH = get_env_path('FILES_PATH', 'db/files')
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
    'tachkirim': ['assessments', 'units', 'documents', 'reviews', 'domains', 'subjects'],
    'hatmaa': ['documents', 'domains', 'subjects', 'document_types', 'categories', 'references'],
    'contact': ['contact'],
    'tacharut': ['assessments', 'units', 'league_scores'],
    'segal': ['segal_dashboards', 'documents', 'domains', 'subjects', 'document_types', 'categories'],
    'gallery': ['gallery_images', 'gallery_subjects'],
    'moreshet': ['moreshet_articles', 'moreshet_periods', 'moreshet_milestones', 'categories', 'subjects'],
}

# List of all tables in the database
TABLES = (
    'visits', 'role', 'auth', 'links', 'categories', 'subjects', 'updates', 'contact',
    'commander_message', 'domains', 'document_types', 'documents', 'document_subject',
    'document_domain', 'reference_types', 'references', 'reference_subject',
    'reference_domain', 'system_versions', 'system_version_subject', 'system_version_document',
    'units', 'assessments', 'reviews', 'league_scores',
    'segal_dashboards', 'gallery_subjects', 'gallery_images', 'moreshet_articles',
    'moreshet_periods', 'moreshet_milestones',
    'usage_logs'
)

# Role-Based Access Control (RBAC) Permissions Matrix
# Maps organizational roles to the tables and entities they are authorized to manage / edit
ROLE_PERMISSIONS = {
    'מנהלן': ['*'],
    'ענף תוה"ד': [
        'updates',
        'commander_message',
        'documents_torah',
        'documents_tachkirim',
        'reviews',
        'moreshet_articles',
        'moreshet_periods',
        'moreshet_milestones',
        'documents',
    ],
    'ענף תוב"ם': [
        'links',
        'updates',
        'documents_hadracha',
        'documents_hatmaa',
        'references',
        'system_versions',
        'league_scores',
        'contact',
        'gallery_images',
        'documents',
    ],
    'ענף כ"א': [
        'updates',
        'documents_segal',
        'segal_dashboards',
        'documents',
    ],
    'ענף ביקורת אכ"א': [
        'updates',
        'assessments',
    ],
    'בה"ד 11': [
        'updates',
        'moreshet_articles',
        'moreshet_periods',
        'moreshet_milestones',
    ],
    'רמ"ד הו"ב': [
        'documents_tachkirim',
        'reviews',
        'documents',
    ],
}

# Physical database tables for virtual section tables
VIRTUAL_TO_PHYSICAL_TABLE = {
    'documents_torah': 'documents',
    'documents_hadracha': 'documents',
    'documents_hatmaa': 'documents',
    'documents_segal': 'documents',
    'documents_tachkirim': 'documents',
}

# Administrative tables strictly reserved for מנהלן
ADMIN_ONLY_TABLES = {'auth', 'role', 'usage_logs', 'visits'}

