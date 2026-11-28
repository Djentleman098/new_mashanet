import os
from pathlib import Path
from dotenv import load_dotenv
ROOT = Path(__file__).resolve().parents[2]
load_dotenv(ROOT / 'backend' / '.env')
DB_PATH = os.getenv('DB_PATH', str(ROOT / 'db' / 'mashanet.duckdb'))
FILES_PATH = Path(os.getenv('FILES_PATH', str(ROOT / 'db' / 'files'))).resolve()
AD_SERVER = os.getenv('AD_SERVER', '')
AD_DOMAIN = os.getenv('AD_DOMAIN', '')
AD_SERVICE_USER = os.getenv('AD_SERVICE_USER', '')
AD_SERVICE_PASSWORD = os.getenv('AD_SERVICE_PASSWORD', '')
AD_SEARCH_BASE = os.getenv('AD_SEARCH_BASE', '')
DEV_USERNAME = os.getenv('DEV_USERNAME', '')
SCREEN_MAP = {
    'home': ['commander_message', 'domains', 'categories', 'updates', 'links'],
    'torah': ['documents', 'domains', 'subjects', 'document_types', 'categories', 'references'],
    'asmachta': ['references', 'domains', 'subjects', 'reference_types', 'links'],
    'maarachot': ['system_versions', 'domains', 'subjects', 'documents', 'system_version_subject', 'system_version_document'],
    'bikoret': ['assessments', 'units', 'documents', 'categories'],
    'tachkirim': ['assessments', 'units', 'documents', 'reviews'],
    'hatmaa': ['documents', 'domains', 'subjects', 'document_types', 'categories', 'references'],
}
TABLES = ('visits', 'role', 'auth', 'links', 'categories', 'subjects', 'updates', 'contact', 'commander_message', 'domains', 'document_types', 'documents', 'document_subject', 'document_domain', 'reference_types', 'references', 'reference_subject', 'reference_domain', 'system_versions', 'system_version_subject', 'system_version_document', 'units', 'assessments', 'reviews', 'league_scores')
