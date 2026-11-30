from fastapi import APIRouter, HTTPException, Request
from src.db.database import get_db_connection
from src.services.auth import verify_permission, current_username
from src.config import TABLES

router = APIRouter(prefix='/api/crud', tags=['Table CRUD'])


def quote(s):
    return '"' + s.replace('"', '""') + '"'


def get_table_columns(conn, table_name: str, write: bool = False):
    """Get valid columns for a table."""
    if table_name not in TABLES:
        raise HTTPException(404, 'Unknown table')
    describe_result = conn.execute('describe ' + quote(table_name)).fetchall()
    cols = {r[0] for r in describe_result}
    if write:
        cols -= {'uuid', 'created_at', 'updated_at', 'deleted_at'}
    return cols


def sync_junction(conn, rel_table, parent_col, parent_id, child_col, child_ids):
    """Synchronize many-to-many junction table records."""
    if rel_table not in TABLES:
        return
    conn.execute(f'delete from {quote(rel_table)} where {quote(parent_col)} = ?', [parent_id])
    if isinstance(child_ids, (list, tuple, set)):
        for cid in child_ids:
            if cid:
                conn.execute(
                    f'insert into {quote(rel_table)} (uuid, {quote(parent_col)}, {quote(child_col)}) values (gen_random_uuid(), ?, ?)',
                    [parent_id, str(cid)]
                )


def extract_and_sync_relations(conn, table_name: str, record_uuid: str, payload: dict):
    """Extract relation fields (e.g. domain_uuids) and sync junction tables."""
    relations = {}
    if table_name == 'documents':
        if 'domain_uuids' in payload:
            relations['document_domain'] = ('document_uuid', 'domain_uuid', payload.pop('domain_uuids'))
        if 'subject_uuids' in payload:
            relations['document_subject'] = ('document_uuid', 'subject_uuid', payload.pop('subject_uuids'))
    elif table_name == 'references':
        if 'domain_uuids' in payload:
            relations['reference_domain'] = ('reference_uuid', 'domain_uuid', payload.pop('domain_uuids'))
        if 'subject_uuids' in payload:
            relations['reference_subject'] = ('reference_uuid', 'subject_uuid', payload.pop('subject_uuids'))

    for rel_table, (parent_col, child_col, child_ids) in relations.items():
        sync_junction(conn, rel_table, parent_col, record_uuid, child_col, child_ids)


def prepare_write_payload(table_name: str, cols: set, payload: dict, username: str = None):
    """Clean and map payload fields to valid table columns."""
    clean = {}
    for k, v in payload.items():
        if k in cols:
            clean[k] = v
        elif k == 'order_' and 'order' in cols and 'order' not in payload:
            clean['order'] = v
        elif k == 'order' and 'order_' in cols and 'order_' not in payload:
            clean['order_'] = v

    # Table-specific requirements and column syncing
    if table_name == 'documents':
        if not clean.get('technical_title'):
            clean['technical_title'] = clean.get('file_path') or clean.get('title') or 'document'
        if 'document_date' in clean and 'documnet_date' in cols and 'documnet_date' not in clean:
            clean['documnet_date'] = clean['document_date']
        elif 'documnet_date' in clean and 'document_date' in cols and 'document_date' not in clean:
            clean['document_date'] = clean['documnet_date']
        if 'username' in cols and not clean.get('username') and username:
            clean['username'] = username

    return clean


def db_fetch(table_name: str, filters: dict = None):
    filters = filters or {}
    with get_db_connection() as conn:
        cols = get_table_columns(conn, table_name, write=False)
        clean_filters = {k: v for k, v in filters.items() if k in cols}
        q = 'select * from ' + quote(table_name) + ' where deleted_at is null'
        for k in clean_filters:
            q += ' and ' + quote(k) + ' = ?'
        result = conn.execute(q, list(clean_filters.values()))
        columns = [c[0] for c in result.description]
        return [dict(zip(columns, r)) for r in result.fetchall()]


def db_create(table_name: str, payload: dict, username: str = None):
    with get_db_connection() as conn:
        write_cols = get_table_columns(conn, table_name, write=True)
        # Extract relation fields
        p = dict(payload)
        clean_payload = prepare_write_payload(table_name, write_cols, p, username=username)
        if not clean_payload:
            raise HTTPException(400, 'Empty payload')

        q = 'insert into ' + quote(table_name) + ' (' + ', '.join(map(quote, clean_payload)) + ') values (' + ', '.join('?' for _ in clean_payload) + ') returning uuid'
        new_uuid = conn.execute(q, list(clean_payload.values())).fetchone()[0]
        extract_and_sync_relations(conn, table_name, new_uuid, p)
        return new_uuid


def db_update(table_name: str, record_uuid: str, payload: dict, username: str = None):
    with get_db_connection() as conn:
        write_cols = get_table_columns(conn, table_name, write=True)
        p = dict(payload)
        clean_payload = prepare_write_payload(table_name, write_cols, p, username=username)
        if clean_payload:
            q = 'update ' + quote(table_name) + ' set ' + ', '.join(quote(k) + ' = ?' for k in clean_payload) + ', updated_at=current_timestamp where uuid=? and deleted_at is null returning uuid'
            if not conn.execute(q, [*clean_payload.values(), record_uuid]).fetchone():
                raise HTTPException(404, 'Record not found')
        extract_and_sync_relations(conn, table_name, record_uuid, p)
        return True


def db_delete(table_name: str, record_uuid: str):
    with get_db_connection() as conn:
        if table_name not in TABLES:
            raise HTTPException(404, 'Unknown table')
        if not conn.execute('update ' + quote(table_name) + ' set deleted_at=current_timestamp, updated_at=current_timestamp where uuid=? and deleted_at is null returning uuid', [record_uuid]).fetchone():
            raise HTTPException(404, 'Record not found')
        return True


def authorize(request, action, table):
    verify_permission(current_username(request), action, table)


@router.get('/{table_name}')
def get_records(table_name: str, request: Request):
    authorize(request, 'get', table_name)
    return db_fetch(table_name, dict(request.query_params))


@router.post('/{table_name}/sync')
def sync_relation_records(table_name: str, payload: dict, request: Request):
    authorize(request, 'post', table_name)
    parent_key = payload.get('parentKey')
    parent_uuid = payload.get('parentUuid')
    target_key = payload.get('targetKey')
    target_uuids = payload.get('targetUuids', [])
    if not parent_key or not parent_uuid or not target_key:
        raise HTTPException(400, 'Missing sync parameters')
    with get_db_connection() as conn:
        sync_junction(conn, table_name, parent_key, parent_uuid, target_key, target_uuids or [])
    return {'status': 'synced'}


@router.post('/{table_name}')
def create_record(table_name: str, payload: dict, request: Request):
    user = current_username(request)
    authorize(request, 'post', table_name)
    return {'status': 'inserted', 'uuid': db_create(table_name, payload, username=user)}


@router.patch('/{table_name}/{record_uuid}')
def update_record(table_name: str, record_uuid: str, payload: dict, request: Request):
    user = current_username(request)
    authorize(request, 'patch', table_name)
    db_update(table_name, record_uuid, payload, username=user)
    return {'status': 'updated'}


@router.delete('/{table_name}/{record_uuid}')
def delete_record(table_name: str, record_uuid: str, request: Request):
    authorize(request, 'delete', table_name)
    db_delete(table_name, record_uuid)
    return {'status': 'deleted'}
