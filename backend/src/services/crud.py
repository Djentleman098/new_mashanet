import re
from uuid import UUID
from fastapi import APIRouter, HTTPException, Request
from src.db.database import get_db_connection
from src.services.auth import verify_permission, current_username
from src.config import TABLES

router = APIRouter(prefix='/api/crud', tags=['Table CRUD'])

IDENTIFIER_RE = re.compile(r'^[a-zA-Z_][a-zA-Z0-9_]*$')

DOCUMENT_VIRTUAL_TABLES = {
    'documents_torah': 'torah',
    'documents_hadracha': 'hadracha',
    'documents_hatmaa': 'hadracha',
    'documents_segal': 'segal',
    'documents_tachkirim': 'tachkirim',
}


def validate_identifier(name: str) -> str:
    """Validate that identifier matches safe alphanumeric SQL name pattern."""
    if not name or not isinstance(name, str) or not IDENTIFIER_RE.match(name):
        raise HTTPException(400, f'Invalid identifier: {name}')
    return name


def validate_uuid_str(val: str) -> str:
    """Validate and normalize UUID string to prevent injection via ID parameters."""
    if not val:
        raise HTTPException(400, 'UUID is required')
    try:
        return str(UUID(str(val).strip()))
    except (ValueError, TypeError):
        raise HTTPException(400, f'Invalid UUID format: {val}')


def resolve_real_table(table_name: str) -> str:
    real_table = 'documents' if table_name in DOCUMENT_VIRTUAL_TABLES else table_name
    validate_identifier(real_table)
    if real_table not in TABLES:
        raise HTTPException(404, f'Unknown table: {table_name}')
    return real_table


def quote(s):
    validate_identifier(s)
    return f'"{s}"'


def get_table_columns(conn, table_name: str, write: bool = False):
    """Get valid columns for a table from database schema."""
    real_table = resolve_real_table(table_name)
    describe_result = conn.execute(f'describe "{real_table}"').fetchall()
    cols = {r[0] for r in describe_result if IDENTIFIER_RE.match(r[0])}
    if write:
        cols -= {'uuid', 'created_at', 'updated_at', 'deleted_at'}
    return cols


def insert_junction(conn, rel_table, parent_col, parent_id, child_col, child_ids):
    """Insert many-to-many junction table records securely."""
    if rel_table not in TABLES:
        return
    validate_identifier(rel_table)
    validate_identifier(parent_col)
    validate_identifier(child_col)
    valid_parent_uuid = validate_uuid_str(parent_id)

    # Validate that columns belong to junction table schema
    cols = get_table_columns(conn, rel_table)
    if parent_col not in cols or child_col not in cols:
        raise HTTPException(400, f'Invalid column for junction table {rel_table}')

    if isinstance(child_ids, (list, tuple, set)):
        for cid in child_ids:
            if cid:
                valid_child_uuid = validate_uuid_str(str(cid))
                conn.execute(
                    f'insert into "{rel_table}" (uuid, "{parent_col}", "{child_col}") values (gen_random_uuid(), ?, ?)',
                    [valid_parent_uuid, valid_child_uuid]
                )


def sync_junction(conn, rel_table, parent_col, parent_id, child_col, child_ids):
    """Synchronize many-to-many junction table records securely."""
    if rel_table not in TABLES:
        return
    validate_identifier(rel_table)
    validate_identifier(parent_col)
    valid_parent_uuid = validate_uuid_str(parent_id)

    cols = get_table_columns(conn, rel_table)
    if parent_col not in cols:
        raise HTTPException(400, f'Invalid column for junction table {rel_table}')

    conn.execute(f'delete from "{rel_table}" where "{parent_col}" = ?', [valid_parent_uuid])
    insert_junction(conn, rel_table, parent_col, valid_parent_uuid, child_col, child_ids)


def extract_relations(table_name: str, payload: dict):
    """Extract relation fields (e.g. domain_uuids) and return them."""
    real_table = resolve_real_table(table_name)
    relations = {}
    if real_table == 'documents':
        if 'domain_uuids' in payload:
            relations['document_domain'] = ('document_uuid', 'domain_uuid', payload.pop('domain_uuids'))
        if 'subject_uuids' in payload:
            relations['document_subject'] = ('document_uuid', 'subject_uuid', payload.pop('subject_uuids'))
    elif real_table == 'references':
        if 'domain_uuids' in payload:
            relations['reference_domain'] = ('reference_uuid', 'domain_uuid', payload.pop('domain_uuids'))
        if 'subject_uuids' in payload:
            relations['reference_subject'] = ('reference_uuid', 'subject_uuid', payload.pop('subject_uuids'))
    elif real_table == 'system_versions':
        if 'subject_uuids' in payload:
            relations['system_version_subject'] = ('system_version_subject_uuid', 'subject_uuid', payload.pop('subject_uuids'))
        if 'domain_uuids' in payload:
            payload.pop('domain_uuids', None)
    return relations


def prepare_write_payload(table_name: str, cols: set, payload: dict, username: str = None):
    """Clean and map payload fields to valid table columns."""
    real_table = resolve_real_table(table_name)
    clean = {}
    for k, v in payload.items():
        if k in cols:
            clean[k] = v
        elif k == 'order_' and 'order' in cols and 'order' not in payload:
            clean['order'] = v
        elif k == 'order' and 'order_' in cols and 'order_' not in payload:
            clean['order_'] = v

    # Table-specific requirements and column syncing
    if real_table == 'documents':
        sec = payload.get('section_key') or DOCUMENT_VIRTUAL_TABLES.get(table_name) or 'torah'
        orig_tt = payload.get('technical_title') or payload.get('file_path') or payload.get('title') or ''
        if orig_tt.startswith('sec:'):
            _, _, orig_tt = orig_tt[4:].partition('|')
        clean['technical_title'] = f"sec:{sec}|{orig_tt}"

        if 'document_date' in clean and 'documnet_date' in cols and 'documnet_date' not in clean:
            clean['documnet_date'] = clean['document_date']
        elif 'documnet_date' in clean and 'document_date' in cols and 'document_date' not in clean:
            clean['document_date'] = clean['documnet_date']
        if 'username' in cols and not clean.get('username') and username:
            clean['username'] = username

    # Convert empty strings to None for UUID, date, and numeric columns to prevent DuckDB conversion error
    for k, v in list(clean.items()):
        if v == '':
            if k.endswith('_uuid') or k.endswith('_date') or k in ('active_from', 'active_until', 'deleted_at', 'score', 'order', 'order_'):
                clean[k] = None

    return clean


def auto_notify_content_creation(conn, table_name: str, item_uuid, payload: dict, username: str = None):
    """Automatically insert an announcement into updates when new key content is published."""
    title = payload.get('title') or payload.get('technical_title') or ''
    if not title:
        return

    update_title = None
    update_desc = payload.get('description') or ''
    section_key = None
    target_view = None

    if table_name == 'commander_message':
        update_title = f"איגרת פיקודית חדשה: {title}"
        section_key = 'commander'
        target_view = 'koad'
    elif table_name == 'documents':
        sec = payload.get('section_key')
        if not sec and 'technical_title' in payload:
            tt = str(payload['technical_title'])
            if tt.startswith('sec:'):
                sec = tt[4:].split('|')[0]
        sec = sec or 'torah'

        if sec == 'torah':
            update_title = f"מסמך תורה חדש: {title}"
            section_key = 'torah'
            target_view = 'torah'
        elif sec == 'hadracha':
            update_title = f"ערכת הדרכה חדשה: {title}"
            section_key = 'hadracha'
            target_view = 'hatmaa'
        elif sec == 'segal':
            update_title = f"פקודה חיילית חדשה: {title}"
            section_key = 'segal'
            target_view = 'segal'
        elif sec == 'tachkirim':
            update_title = f"תחקיר ולמידה חדש: {title}"
            section_key = 'tachkirim'
            target_view = 'tachkirim'
    elif table_name == 'system_versions':
        update_title = f"גרסת מערכת חדשה: {title}"
        section_key = 'maarachot'
        target_view = 'maarachot'
    elif table_name == 'references':
        update_title = f"אסמכתא / הודעה חדשה: {title}"
        section_key = 'maarachot'
        target_view = 'maarachot'
    elif table_name == 'segal_dashboards':
        update_title = f"דש״ב סגל חדש: {title}"
        section_key = 'segal'
        target_view = 'segal'

    if update_title and section_key:
        conn.execute(
            """
            insert into "updates" (
                uuid, title, description, section_key, active_from, username
            ) values (
                gen_random_uuid(), ?, ?, ?, current_timestamp, ?
            )
            """,
            [update_title, update_desc, section_key, username or 'מערכת']
        )


def enrich_records(conn, table_name: str, records: list):
    """Enrich records with relations, lookups, and human-readable metadata."""
    if not records:
        return records

    record_map = {str(r['uuid']): r for r in records if r.get('uuid')}
    uuids = list(record_map.keys())
    if not uuids:
        return records

    real_table = resolve_real_table(table_name)
    if real_table == 'documents':
        dt_rows = conn.execute('select uuid, title from document_types where deleted_at is null').fetchall()
        dt_map = {str(r[0]): r[1] for r in dt_rows}
        for r in records:
            r['document_type_title'] = dt_map.get(str(r.get('document_type_uuid')), '')
            r['domain_uuids'] = []
            r['domains'] = []
            r['subject_uuids'] = []
            r['subjects'] = []

            # Parse section_key from technical_title
            tt = str(r.get('technical_title') or '')
            if tt.startswith('sec:'):
                sec, _, orig = tt[4:].partition('|')
                r['section_key'] = sec
                r['technical_title'] = orig or r.get('title') or ''
            elif tt in ('torah', 'hadracha', 'segal', 'tachkirim'):
                r['section_key'] = tt
            else:
                r['section_key'] = 'torah'

        dd_rows = conn.execute(
            'select dd.document_uuid, d.uuid, d.title from document_domain dd join domains d on dd.domain_uuid=d.uuid where dd.deleted_at is null and d.deleted_at is null'
        ).fetchall()
        for doc_id, dom_id, dom_title in dd_rows:
            s_doc_id = str(doc_id)
            if s_doc_id in record_map:
                record_map[s_doc_id]['domain_uuids'].append(str(dom_id))
                record_map[s_doc_id]['domains'].append({'uuid': str(dom_id), 'title': dom_title})

        ds_rows = conn.execute(
            'select ds.document_uuid, s.uuid, s.title from document_subject ds join subjects s on ds.subject_uuid=s.uuid where ds.deleted_at is null and s.deleted_at is null'
        ).fetchall()
        for doc_id, sub_id, sub_title in ds_rows:
            s_doc_id = str(doc_id)
            if s_doc_id in record_map:
                record_map[s_doc_id]['subject_uuids'].append(str(sub_id))
                record_map[s_doc_id]['subjects'].append({'uuid': str(sub_id), 'title': sub_title})

    elif table_name == 'references':
        rt_rows = conn.execute('select uuid, title from reference_types where deleted_at is null').fetchall()
        rt_map = {str(r[0]): r[1] for r in rt_rows}
        for r in records:
            r['reference_type_title'] = rt_map.get(str(r.get('reference_type_uuid')), '')
            r['domain_uuids'] = []
            r['domains'] = []
            r['subject_uuids'] = []
            r['subjects'] = []

        rd_rows = conn.execute(
            'select rd.reference_uuid, d.uuid, d.title from reference_domain rd join domains d on rd.domain_uuid=d.uuid where rd.deleted_at is null and d.deleted_at is null'
        ).fetchall()
        for ref_id, dom_id, dom_title in rd_rows:
            s_ref_id = str(ref_id)
            if s_ref_id in record_map:
                record_map[s_ref_id]['domain_uuids'].append(str(dom_id))
                record_map[s_ref_id]['domains'].append({'uuid': str(dom_id), 'title': dom_title})

        rs_rows = conn.execute(
            'select rs.reference_uuid, s.uuid, s.title from reference_subject rs join subjects s on rs.subject_uuid=s.uuid where rs.deleted_at is null and s.deleted_at is null'
        ).fetchall()
        for ref_id, sub_id, sub_title in rs_rows:
            s_ref_id = str(ref_id)
            if s_ref_id in record_map:
                record_map[s_ref_id]['subject_uuids'].append(str(sub_id))
                record_map[s_ref_id]['subjects'].append({'uuid': str(sub_id), 'title': sub_title})

    elif table_name == 'system_versions':
        for r in records:
            r['subject_uuids'] = []
            r['subjects'] = []
        svs_rows = conn.execute(
            'select svs.system_version_subject_uuid, s.uuid, s.title from system_version_subject svs join subjects s on svs.subject_uuid=s.uuid where svs.deleted_at is null and s.deleted_at is null'
        ).fetchall()
        for sv_id, sub_id, sub_title in svs_rows:
            s_sv_id = str(sv_id)
            if s_sv_id in record_map:
                record_map[s_sv_id]['subject_uuids'].append(str(sub_id))
                record_map[s_sv_id]['subjects'].append({'uuid': str(sub_id), 'title': sub_title})

    elif table_name == 'assessments':
        units_rows = conn.execute('select uuid, pkd, ugd, htv, unit from units where deleted_at is null').fetchall()
        units_map = {str(u[0]): {
            'uuid': str(u[0]),
            'pkd': u[1] or '',
            'ugd': u[2] or '',
            'htv': u[3] or '',
            'unit': u[4] or ''
        } for u in units_rows}
        for r in records:
            unit_info = units_map.get(str(r.get('unit_uuid')), {})
            r['unit'] = unit_info
            r['unitName'] = unit_info.get('unit', '')
            r['command'] = unit_info.get('pkd', '')
            hierarchy_parts = [p for p in (unit_info.get('pkd'), unit_info.get('ugd'), unit_info.get('htv')) if p]
            r['hierarchy'] = ' · '.join(hierarchy_parts)
            r['findings'] = r.get('description', '')
            r['date'] = r.get('assessment_date') or r.get('created_at')

    return records


def db_fetch(table_name: str, filters: dict = None, conn=None):
    filters = filters or {}
    real_table = resolve_real_table(table_name)
    section_filter = DOCUMENT_VIRTUAL_TABLES.get(table_name)

    def _do_fetch(active_conn):
        cols = get_table_columns(active_conn, real_table, write=False)
        clean_filters = {k: v for k, v in filters.items() if k in cols and IDENTIFIER_RE.match(k)}
        q = f'select * from "{real_table}" where deleted_at is null'
        params = []
        for k, v in clean_filters.items():
            q += f' and "{k}" = ?'
            params.append(v)
        result = active_conn.execute(q, params)
        columns = [c[0] for c in result.description]
        records = [dict(zip(columns, r)) for r in result.fetchall()]
        enriched = enrich_records(active_conn, real_table, records)
        if section_filter:
            enriched = [r for r in enriched if (r.get('section_key') or 'torah') == section_filter]
        return enriched

    if conn is not None:
        return _do_fetch(conn)
    with get_db_connection() as c:
        return _do_fetch(c)


def db_create(table_name: str, payload: dict, username: str = None):
    real_table = resolve_real_table(table_name)
    p = dict(payload)
    if table_name in DOCUMENT_VIRTUAL_TABLES:
        p['section_key'] = DOCUMENT_VIRTUAL_TABLES[table_name]

    with get_db_connection() as conn:
        write_cols = get_table_columns(conn, real_table, write=True)
        relations = extract_relations(real_table, p)
        clean_payload = prepare_write_payload(table_name, write_cols, p, username=username)
        if not clean_payload:
            raise HTTPException(400, 'Empty payload')

        # Strictly validate all column names are alphanumeric identifiers and exist in write_cols
        col_names = []
        values = []
        for k, v in clean_payload.items():
            validate_identifier(k)
            if k not in write_cols:
                raise HTTPException(400, f'Invalid column: {k}')
            col_names.append(f'"{k}"')
            values.append(v)

        q = f'insert into "{real_table}" ({", ".join(col_names)}) values ({", ".join("?" for _ in col_names)}) returning uuid'
        new_uuid = conn.execute(q, values).fetchone()[0]
        str_uuid = str(new_uuid)
        for rel_table, (parent_col, child_col, child_ids) in relations.items():
            insert_junction(conn, rel_table, parent_col, str_uuid, child_col, child_ids)

        # Trigger automatic update generation for relevant tables
        try:
            auto_notify_content_creation(conn, real_table, str_uuid, clean_payload, username)
        except Exception:
            pass

        return str_uuid


def db_update(table_name: str, record_uuid: str, payload: dict, username: str = None):
    real_table = resolve_real_table(table_name)
    valid_record_uuid = validate_uuid_str(record_uuid)
    p = dict(payload)
    if table_name in DOCUMENT_VIRTUAL_TABLES:
        p['section_key'] = DOCUMENT_VIRTUAL_TABLES[table_name]

    with get_db_connection() as conn:
        write_cols = get_table_columns(conn, real_table, write=True)
        exists = conn.execute(
            f'select 1 from "{real_table}" where uuid = ? and deleted_at is null',
            [valid_record_uuid]
        ).fetchone()
        if not exists:
            raise HTTPException(404, 'Record not found')

        relations = extract_relations(real_table, p)

        # 1. Clear junction rows FIRST to prevent DuckDB foreign key update collisions
        for rel_table, (parent_col, child_col, child_ids) in relations.items():
            validate_identifier(rel_table)
            validate_identifier(parent_col)
            conn.execute(f'delete from "{rel_table}" where "{parent_col}" = ?', [valid_record_uuid])

        clean_payload = prepare_write_payload(table_name, write_cols, p, username=username)
        if clean_payload:
            set_clauses = []
            values = []
            for k, v in clean_payload.items():
                validate_identifier(k)
                if k not in write_cols:
                    raise HTTPException(400, f'Invalid column: {k}')
                set_clauses.append(f'"{k}" = ?')
                values.append(v)
            values.append(valid_record_uuid)
            q = f'update "{real_table}" set {", ".join(set_clauses)}, updated_at=current_timestamp where uuid=?'
            conn.execute(q, values)

        # 2. Insert updated junction records
        for rel_table, (parent_col, child_col, child_ids) in relations.items():
            insert_junction(conn, rel_table, parent_col, valid_record_uuid, child_col, child_ids)

        return True


def db_delete(table_name: str, record_uuid: str):
    real_table = resolve_real_table(table_name)
    valid_record_uuid = validate_uuid_str(record_uuid)
    with get_db_connection() as conn:
        exists = conn.execute(
            f'select 1 from "{real_table}" where uuid = ? and deleted_at is null',
            [valid_record_uuid]
        ).fetchone()
        if not exists:
            raise HTTPException(404, 'Record not found')
        conn.execute(
            f'update "{real_table}" set deleted_at=current_timestamp, updated_at=current_timestamp where uuid=?',
            [valid_record_uuid]
        )
        return True


def authorize(request, action, table):
    real_table = resolve_real_table(table)
    verify_permission(current_username(request), action, real_table)


@router.get('/{table_name}')
def get_records(table_name: str, request: Request):
    authorize(request, 'get', table_name)
    return db_fetch(table_name, dict(request.query_params))


@router.post('/{table_name}/sync')
def sync_relation_records(table_name: str, payload: dict, request: Request):
    real_table = resolve_real_table(table_name)
    authorize(request, 'post', real_table)
    parent_key = payload.get('parentKey')
    parent_uuid = payload.get('parentUuid')
    target_key = payload.get('targetKey')
    target_uuids = payload.get('targetUuids', [])
    if not parent_key or not parent_uuid or not target_key:
        raise HTTPException(400, 'Missing sync parameters')
    validate_identifier(parent_key)
    validate_identifier(target_key)
    valid_parent_uuid = validate_uuid_str(parent_uuid)
    with get_db_connection() as conn:
        sync_junction(conn, real_table, parent_key, valid_parent_uuid, target_key, target_uuids or [])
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
