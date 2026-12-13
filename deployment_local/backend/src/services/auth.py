import time
import getpass
import os
from fastapi import APIRouter, HTTPException, Request
from ldap3 import Server, Connection, SUBTREE, NTLM, Tls
from ldap3.utils.conv import escape_filter_chars
import ssl
from src.config import (
    AD_SERVER, AD_DOMAIN, AD_SERVICE_USER, AD_SERVICE_PASSWORD, AD_SEARCH_BASE,
    SCREEN_MAP, ROLE_PERMISSIONS, VIRTUAL_TO_PHYSICAL_TABLE, ADMIN_ONLY_TABLES
)
from src.db.database import get_db_connection

router = APIRouter(prefix='/api/auth', tags=['Auth'])

_ROLES_CACHE = {}


def clear_roles_cache():
    _ROLES_CACHE.clear()


def current_username(request: Request):
    """
    Extract real authenticated Windows username.
    1. Checks headers from IIS Windows Authentication (IWA / Kerberos / NTLM):
       - remote-user, x-remote-user, auth-user
    2. If running locally outside IIS:
       - Detects the actual logged-in Windows OS username via os.getenv('USERNAME') or getpass.getuser()
    3. Normalizes by stripping domain prefix (e.g. CORP\\s8638260 -> s8638260, LAPTOP\\johna -> johna)
    """
    raw_user = (
        request.headers.get('remote-user') or
        request.headers.get('x-remote-user') or
        request.headers.get('auth-user')
    )
    if not raw_user or not raw_user.strip():
        try:
            raw_user = os.getenv('USERNAME') or getpass.getuser() or 'guest'
        except Exception:
            raw_user = 'guest'

    return raw_user.split('\\')[-1].split('@')[0].strip().lower()


def roles_for(username: str):
    """Get roles for a username from the database with short-lived memory caching."""
    bare_username = username.split('\\')[-1].split('@')[0].strip().lower()
    now = time.time()
    if bare_username in _ROLES_CACHE:
        cached_time, cached_roles = _ROLES_CACHE[bare_username]
        if now - cached_time < 5.0:
            return cached_roles

    with get_db_connection() as conn:
        roles = [r[0] for r in conn.execute(
            'select distinct r.role from auth a join role r on a.role_uuid=r.uuid '
            'where (lower(a.username)=lower(?) or lower(a.username)=lower(?)) '
            'and a.deleted_at is null and r.deleted_at is null',
            [username, bare_username]
        ).fetchall()]
    _ROLES_CACHE[bare_username] = (now, roles)
    return roles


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
    roles = roles_for(username)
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

    raise HTTPException(403, f"משתמש '{username}' אינו מורשה לבצע פעולה '{action}' על '{resource}'")



def get_user_details_from_ad(username: str):
    """Get user details from Active Directory."""
    if not AD_SERVER:
        return None
    if not AD_SERVER.startswith('ldaps://'):
        raise HTTPException(503, 'Configure LDAPS')
    server = Server(AD_SERVER, use_ssl=True, tls=Tls(validate=ssl.CERT_REQUIRED), connect_timeout=5)
    with Connection(server, user=f'{AD_DOMAIN}\\{AD_SERVICE_USER}', password=AD_SERVICE_PASSWORD,
                    authentication=NTLM, auto_bind=True, receive_timeout=10) as conn:
        attrs = ['displayName', 'mail', 'department', 'title', 'telephoneNumber', 'memberOf']
        conn.search(AD_SEARCH_BASE, f'(sAMAccountName={escape_filter_chars(username)})',
                    search_scope=SUBTREE, attributes=attrs)
        if not conn.entries:
            return None
        e = conn.entries[0].entry_attributes_as_dict

        def first(k):
            return str(e[k][0]) if e.get(k) else 'N/A'
        return dict(
            username=username,
            full_name=first('displayName'),
            email=first('mail'),
            department=first('department'),
            job_title=first('title'),
            phone=first('telephoneNumber'),
            groups=e.get('memberOf', [])
        )


@router.get('/me')
def get_current_windows_user(request: Request):
    """
    Get current authenticated user info.
    Returns username, full AD details (if AD is configured), roles, is_admin status, and allowed entities.
    """
    username = current_username(request)
    user_roles = roles_for(username)
    is_admin = 'מנהלן' in user_roles
    allowed_entities = compute_allowed_entities(user_roles)

    details = get_user_details_from_ad(username) if AD_SERVER else {'username': username}
    return {
        'username': username,
        'details': details or {'username': username},
        'roles': user_roles,
        'is_admin': is_admin,
        'allowed_entities': allowed_entities
    }


@router.get('/roles')
def get_roles(request: Request):
    """Get all available roles in the system."""
    with get_db_connection() as conn:
        roles = conn.execute(
            'select uuid, role from role where deleted_at is null order by role'
        ).fetchall()
    return [{'uuid': r[0], 'role': r[1]} for r in roles]


@router.get('/me/full')
def get_user_full_info(request: Request):
    """
    Get complete user information including all details.
    Includes roles, permissions, allowed entities, and AD details if available.
    """
    username = current_username(request)
    user_roles = roles_for(username)
    is_admin = 'מנהלן' in user_roles
    allowed_entities = compute_allowed_entities(user_roles)
    ad_details = get_user_details_from_ad(username) if AD_SERVER else {'username': username}
    return {
        'username': username,
        'roles': user_roles,
        'is_admin': is_admin,
        'is_read_only': False,
        'allowed_entities': allowed_entities,
        'ad_details': ad_details,
    }


@router.post('/activity')
async def log_activity(request: Request):
    """
    Log user activity for usage monitoring.
    action_type: 'session_start' (כניסה לאתר) | 'page_view' (כניסה לעמוד)
    """
    try:
        body = await request.json()
    except Exception:
        body = {}

    action_type = body.get('action_type') or 'page_view'
    page_name = body.get('page_name') or ''
    details = body.get('details') or ''
    username = body.get('username') or current_username(request)

    with get_db_connection() as conn:
        conn.execute(
            """
            insert into "usage_logs" (uuid, username, action_type, page_name, details, created_at, updated_at)
            values (gen_random_uuid(), ?, ?, ?, ?, current_timestamp, current_timestamp)
            """,
            [username, action_type, page_name, details]
        )
    return {'status': 'success', 'username': username, 'action_type': action_type, 'page_name': page_name}


@router.get('/activity')
def get_activity_logs(request: Request, limit: int = 100):
    """Get recent activity and usage logs."""
    username = current_username(request)
    with get_db_connection() as conn:
        rows = conn.execute(
            'select uuid, created_at, username, action_type, page_name, details from usage_logs where deleted_at is null order by created_at desc limit ?',
            [limit]
        ).fetchall()
        cols = ['uuid', 'created_at', 'username', 'action_type', 'page_name', 'details']
        return [dict(zip(cols, r)) for r in rows]



@router.get('/diagnostic')
def get_auth_diagnostic(request: Request):
    """
    Get diagnostic information about current authentication and authorization.
    This endpoint provides detailed information about the authentication flow,
    identity resolution, and authorization status for debugging purposes.
    """
    dev_mode = bool(DEV_USERNAME)
    raw_identity = None
    normalized_username = None
    domain = None
    upn = None
    email = None
    display_name = None
    ad_attributes = {}
    auth_source = 'development' if dev_mode else 'production (IIS)'
    auth_status = 'success' if dev_mode else 'awaiting_validation'

    try:
        # Try to get current username
        username = current_username(request)
        normalized_username = username
        if dev_mode:
            raw_identity = f"DEV_USERNAME: {DEV_USERNAME}"
            domain = AD_DOMAIN if AD_DOMAIN else None
            upn = f"{username}@{AD_DOMAIN}" if AD_DOMAIN else f"{username}@local"
            email = f"{username}@organization.com"  # Simulated for dev
            display_name = f"User {username}"
        else:
            # In production, the raw identity comes from IIS headers
            raw_identity = request.headers.get('remote-user') or request.headers.get('x-remote-user')
            if raw_identity:
                parts = raw_identity.split('\\')
                if len(parts) == 2:
                    domain = parts[0]
                    normalized_username = parts[1]
                else:
                    normalized_username = raw_identity
            upn = f"{username}@{AD_DOMAIN}" if AD_DOMAIN else None
            email = f"{username}@organization.com"  # Would come from AD in production
            display_name = username

        # Get AD details if available
        if not dev_mode:
            try:
                ad_details = get_user_details_from_ad(username)
                if ad_details:
                    ad_attributes = ad_details
                    email = ad_details.get('email', email)
                    display_name = ad_details.get('full_name', display_name)
                    domain = AD_DOMAIN if AD_DOMAIN else None
            except Exception:
                pass

        # Get roles from database
        user_roles = roles_for(normalized_username or username)
        is_admin = 'מנהלן' in user_roles

        # Get authorized screens
        authorized_screens = []
        for screen_id, tables in SCREEN_MAP.items() if 'SCREEN_MAP' in dir(__import__('src.config')) else []:
            try:
                verify_permission(normalized_username or username, 'get', 'screen')
                authorized_screens.append(screen_id)
            except Exception:
                continue

        # Get effective permissions
        effective_permissions = []
        if is_admin:
            effective_permissions.append('full_admin')
        else:
            effective_permissions.append('custom')

        return {
            'status': 'success',
            'authentication': {
                'mode': 'development' if dev_mode else 'production',
                'source': auth_source,
                'status': auth_status,
                'raw_identity': raw_identity,
                'normalized_username': normalized_username,
                'domain': domain,
                'upn': upn,
                'email': email,
                'display_name': display_name,
                'ad_attributes': ad_attributes,
                'dev_username_configured': bool(DEV_USERNAME),
            },
            'authorization': {
                'user_exists': bool(user_roles),
                'matched_record': bool(user_roles),
                'internal_user_id': None,  # Would be from DB
                'roles': user_roles,
                'effective_permissions': effective_permissions,
                'authorized_screens': authorized_screens,
                'authorized_operations': ['get', 'create', 'update', 'delete'] if is_admin else
                                      (['get', 'get_file'] if is_read_only else ['get']),
                'resolution_status': 'success' if user_roles else 'no_roles',
            },
            'integration': {
                'identity_received': bool(raw_identity or dev_mode),
                'identity_normalized': bool(normalized_username),
                'authorization_record_found': bool(user_roles),
                'using_development_mode': dev_mode,
                'ad_retrieval_successful': bool(ad_attributes) if not dev_mode else 'not_attempted',
                'errors': [],
            },
        }
    except Exception as e:
        error_msg = str(e)
        return {
            'status': 'error',
            'authentication': {
                'mode': 'development' if dev_mode else 'production',
                'source': auth_source,
                'status': 'failed',
                'raw_identity': None,
                'normalized_username': None,
                'domain': None,
                'upn': None,
                'email': None,
                'display_name': None,
                'ad_attributes': {},
                'dev_username_configured': bool(DEV_USERNAME),
            },
            'authorization': {
                'user_exists': False,
                'matched_record': False,
                'internal_user_id': None,
                'roles': [],
                'effective_permissions': [],
                'authorized_screens': [],
                'authorized_operations': [],
                'resolution_status': 'failed',
            },
            'integration': {
                'identity_received': False,
                'identity_normalized': False,
                'authorization_record_found': False,
                'using_development_mode': dev_mode,
                'ad_retrieval_successful': False,
                'errors': [error_msg],
            },
            'error_message': error_msg,
        }
