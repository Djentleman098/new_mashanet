"""One permissions policy and two explicit launch contexts. Never load deployment .env files."""
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
IIS_MODE = os.environ.get('MASHANET_IIS') == '1'
DEV_MODE = os.environ.get('MASHANET_MODE') == 'development'
DEV_USERNAME = os.environ.get('DEV_USERNAME', '').strip()

if IIS_MODE == DEV_MODE:
    raise RuntimeError('Start with dev.py locally or the configured IIS runtime on the server.')


def server_path(name):
    path = Path(os.environ.get(name, '').strip())
    if not path.is_absolute():
        raise RuntimeError(f'IIS requires an absolute {name}.')
    return path.resolve()


if IIS_MODE:
    DB_PATH = server_path('DB_PATH')
    FILES_PATH = server_path('FILES_PATH')
else:
    if any(os.environ.get(k) for k in ('MASHANET_IIS', 'IIS_PROXY_SECRET', 'IIS_AUTH_DOMAIN',
                                       'DB_PATH', 'FILES_PATH')):
        raise RuntimeError('Use a clean local environment without server configuration.')
    if (ROOT / 'runtime.py').exists() or not (ROOT / 'dev.py').is_file():
        raise RuntimeError('Development mode requires a separate source checkout.')
    if DEV_USERNAME not in ('dev-admin', 'dev-editor', 'dev-reader'):
        raise RuntimeError('Use dev.py to select a local test user.')
    DB_PATH = ROOT / '.local' / 'dev.duckdb'
    FILES_PATH = ROOT / '.local' / 'files'
    for path in (DB_PATH, FILES_PATH):
        if path.resolve() != path:
            raise RuntimeError('Development storage must stay in the checkout.')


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
    'usage_logs', 'navigation_tabs'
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
