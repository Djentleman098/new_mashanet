from src.db.database import get_table_names
from src.config import ROLE_PERMISSIONS, ADMIN_ONLY_TABLES, VIRTUAL_TO_PHYSICAL_TABLE
from fastapi import APIRouter, HTTPException, Request
from src.config import DEV_USERNAME, IIS_MODE
from src.db.database import get_db_connection
from src.services import iis_identity

router = APIRouter(prefix='/api/auth', tags=['Auth'])


def current_username(request: Request):
    """Read only the identity checked by the selected application middleware."""
    if IIS_MODE:
        account = getattr(request.state, 'iis_account', None)
        if not account or not iis_identity.DOMAIN or not account[1]:
            raise HTTPException(401, 'Windows user not identified by IIS')
        if account[0].casefold() != (iis_identity.DOMAIN + '\\' + account[1]).casefold():
            raise HTTPException(403, 'Windows domain not allowed')
        return account[1]

    if getattr(request.state, 'dev_user', None) != DEV_USERNAME:
        raise HTTPException(403, 'Local identity missing')
    return DEV_USERNAME


def profile_for(request, username):
    if IIS_MODE:
        return iis_identity.profile(request)
    names = {'dev-admin': 'מנהלן פיתוח', 'dev-editor': 'עורך פיתוח', 'dev-reader': 'קורא פיתוח'}
    return dict(username=username, full_name=names[username], email='', department='פיתוח',
                job_title='', phone='', groups=[])


# Enumerate content explicitly. New resources stay private until reviewed.
CONTENT_RESOURCES = frozenset({
    'links', 'categories', 'subjects', 'updates', 'contact', 'commander_message',
    'domains', 'document_types', 'documents', 'document_subject', 'document_domain',
    'reference_types', 'references', 'reference_subject', 'reference_domain',
    'system_versions', 'system_version_subject', 'system_version_document',
    'units', 'assessments', 'reviews', 'league_scores', 'segal_dashboards',
    'gallery_subjects', 'gallery_images', 'moreshet_articles', 'moreshet_periods', 'moreshet_milestones',
})


def roles_for(username: str):
    if not username or (IIS_MODE and not iis_identity.DOMAIN):
        raise HTTPException(403, 'Verified identity required')
    bare = username.strip()
    qualified = iis_identity.DOMAIN + '\\' + bare if IIS_MODE else bare
    with get_db_connection() as conn:
        return [r[0] for r in conn.execute(
            'select distinct r.role from auth a join role r on a.role_uuid=r.uuid '
            'where (lower(a.username)=lower(?) or lower(a.username)=lower(?)) '
            'and a.deleted_at is null and r.deleted_at is null order by r.role',
            [bare, qualified]).fetchall()]

def compute_allowed_entities(roles: list) -> list:
    """Compute the list of allowed entity keys for a given set of roles."""
    if 'מנהלן' in roles:
        return ['*']

    allowed = set()
    for role in roles:
        role_items = ROLE_PERMISSIONS.get(role, [])
        for item in role_items:
            allowed.add(item)
    return sorted(list(allowed))


def verify_permission(username: str, action: str, resource: str):
    """
    Verify user has permission for action on resource.
    - Public read (get, get_file) is permitted for general resources for everyone.
    - Sensitive admin resources ('auth', 'role', 'usage_logs', 'visits') require מנהלן.
    - Write/manage actions ('post', 'put', 'patch', 'delete', 'manage') require matching role in ROLE_PERMISSIONS.
    """
    return verify_role_access(username, roles_for(username), action, resource)


def verify_role_access(username: str, roles: list, action: str, resource: str):
    """Apply the same policy using roles from the current request."""
    is_admin = 'מנהלן' in roles

    # Sensitive administrative resources strictly require מנהלן
    if resource in ADMIN_ONLY_TABLES:
        if is_admin:
            return True
        raise HTTPException(403, 'Administrative access required for this table')

    # Public read access for general tables
    if action in ('get', 'get_file'):
        return True

    # Admin has full unrestricted access
    if is_admin:
        return True

    # Write / edit / delete / manage actions: check ROLE_PERMISSIONS
    resolved_res = VIRTUAL_TO_PHYSICAL_TABLE.get(resource, resource)
    for role in roles:
        allowed = ROLE_PERMISSIONS.get(role, [])
        if '*' in allowed or resource in allowed or resolved_res in allowed:
            return True

    raise HTTPException(403, f"משתמש '{username}' אינו מורשה לבצע פעולה '{action}' על '{resource}'")


def ui_access(roles):
    allowed = compute_allowed_entities(roles)
    return dict(roles=roles, is_admin='מנהלן' in roles, allowed_entities=allowed,
                can_edit_content=bool(allowed),is_read_only=not bool(allowed),
                role_source='duckdb-iis-v1' if IIS_MODE else 'duckdb-dev-v1')

@router.get('/me')
def get_current_windows_user(request: Request):
    username=current_username(request)
    return dict(username=username,details=profile_for(request, username),**ui_access(roles_for(username)))

@router.get('/me/full')
def get_user_full_info(request: Request):
    username=current_username(request)
    return dict(username=username,ad_details=profile_for(request, username),**ui_access(roles_for(username)))

@router.get('/roles')
def get_roles(request: Request):
    """Get all available roles in the system."""
    username = current_username(request)
    verify_permission(username, 'get', 'role')
    with get_db_connection() as conn:
        roles = conn.execute(
            'select uuid, role from role where deleted_at is null order by role'
        ).fetchall()
    return [{'uuid': r[0], 'role': r[1]} for r in roles]


_USAGE_LOGS_COLUMNS_CHECKED = False


@router.post('/activity')
async def log_activity(request: Request):
    """
    Log user activity for usage monitoring.
    action_type: 'session_start' (כניסה לאתר) | 'page_view' (כניסה לעמוד) | 'session_end' (יציאה מהאתר)
    """
    global _USAGE_LOGS_COLUMNS_CHECKED
    try:
        raw_body = await request.body()
        if raw_body:
            import json
            body = json.loads(raw_body.decode('utf-8'))
        else:
            body = {}
    except Exception:
        body = {}

    action_type = body.get('action_type') or 'page_view'
    page_name = body.get('page_name') or ''
    details = body.get('details') or ''
    session_id = body.get('session_id') or None
    duration_seconds = body.get('duration_seconds')
    try:
        duration_seconds = int(duration_seconds) if duration_seconds is not None else None
    except (ValueError, TypeError):
        duration_seconds = None

    username = current_username(request)

    try:
        with get_db_connection() as conn:
            if not _USAGE_LOGS_COLUMNS_CHECKED:
                try:
                    conn.execute('ALTER TABLE "usage_logs" ADD COLUMN IF NOT EXISTS session_id VARCHAR')
                    conn.execute('ALTER TABLE "usage_logs" ADD COLUMN IF NOT EXISTS duration_seconds INTEGER')
                    _USAGE_LOGS_COLUMNS_CHECKED = True
                except Exception:
                    pass

            was_updated = False
            if action_type == 'session_end' and session_id:
                res = conn.execute(
                    """
                    update "usage_logs"
                    set duration_seconds = ?, details = ?, updated_at = current_timestamp
                    where session_id = ? and action_type = 'session_start'
                    """,
                    [duration_seconds, details, session_id]
                )
                was_updated = bool(res.rowcount > 0)

            if not was_updated:
                conn.execute(
                    """
                    insert into "usage_logs" (uuid, username, action_type, page_name, details, session_id, duration_seconds, created_at, updated_at)
                    values (gen_random_uuid(), ?, ?, ?, ?, ?, ?, current_timestamp, current_timestamp)
                    """,
                    [username, action_type, page_name, details, session_id, duration_seconds]
                )
        return {'status': 'success', 'username': username, 'action_type': action_type, 'page_name': page_name}
    except Exception:
        return {'status': 'unavailable'}


@router.get('/activity')
def get_activity_logs(request: Request, limit: int = 100):
    """Get recent activity and usage logs."""
    username = current_username(request)
    verify_permission(username, 'get', 'usage_logs')
    if 'usage_logs' not in get_table_names():
        return []
    limit = max(1, min(limit, 1000))
    with get_db_connection() as conn:
        rows = conn.execute(
            'select uuid, created_at, username, action_type, page_name, details from usage_logs where deleted_at is null order by created_at desc limit ?',
            [limit]
        ).fetchall()
        cols = ['uuid', 'created_at', 'username', 'action_type', 'page_name', 'details']
        return [dict(zip(cols, r)) for r in rows]
