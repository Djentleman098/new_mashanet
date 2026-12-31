from src.db.database import get_table_names
from urllib.parse import urlsplit
from contextlib import contextmanager
import io
import csv
import zipfile
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta
import re
from uuid import UUID
from fastapi import APIRouter, HTTPException, Request, UploadFile, File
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


RELATIONS = {
    'document_domain': ('document_uuid', 'domain_uuid'),
    'document_subject': ('document_uuid', 'subject_uuid'),
    'reference_domain': ('reference_uuid', 'domain_uuid'),
    'reference_subject': ('reference_uuid', 'subject_uuid'),
    'system_version_subject': ('system_version_subject_uuid', 'subject_uuid'),
    'system_version_document': ('system_version_subject_uuid', 'document_uuid'),
}


@contextmanager
def content_transaction():
    with get_db_connection() as conn:
        conn.execute('BEGIN TRANSACTION')
        try:
            yield conn
            conn.execute('COMMIT')
        except Exception:
            conn.execute('ROLLBACK')
            raise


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
    """Synchronize many-to-many junction table records."""
    if RELATIONS.get(rel_table) != (parent_col, child_col):
        raise HTTPException(400, 'Unsupported relation')
    if not isinstance(child_ids, list):
        raise HTTPException(400, 'Invalid relationship list')
    try:
        parent_id = str(UUID(str(parent_id)))
        child_ids = list(dict.fromkeys(str(UUID(str(v))) for v in child_ids))
    except ValueError:
        raise HTTPException(400, 'Invalid relationship identifier') from None
    conn.execute(f'delete from {quote(rel_table)} where {quote(parent_col)} = ?', [parent_id])
    insert_junction(conn, rel_table, parent_col, parent_id, child_col, child_ids)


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

    if username and real_table in ('updates', 'documents'):
        clean['username'] = username
    for field in ('link', 'link_url', 'file_path'):
        value = clean.get(field)
        if value:
            if not isinstance(value, str) or any(ord(c) < 32 for c in value):
                raise HTTPException(400, 'Invalid link')
            try:
                parsed = urlsplit(value.strip())
            except ValueError:
                raise HTTPException(400, 'Invalid link') from None
            if parsed.scheme not in ('', 'http', 'https', 'mailto', 'tel'):
                raise HTTPException(400, 'Unsupported link type')
    # Table-specific requirements and column syncing
    if real_table == 'documents':
        sec = payload.get('section_key') or DOCUMENT_VIRTUAL_TABLES.get(table_name) or 'torah'
        orig_tt = payload.get('original_filename') or payload.get('technical_title') or payload.get('file_path') or payload.get('title') or ''
        if orig_tt.startswith('sec:'):
            _, _, orig_tt = orig_tt[4:].partition('|')
        clean['technical_title'] = f"sec:{sec}|{orig_tt}"

        if 'document_date' in clean and 'documnet_date' in cols and 'documnet_date' not in clean:
            clean['documnet_date'] = clean['document_date']
        elif 'documnet_date' in clean and 'document_date' in cols and 'document_date' not in clean:
            clean['document_date'] = clean['documnet_date']
        if 'username' in cols and not clean.get('username') and username:
            clean['username'] = username

    if real_table == 'league_scores':
        unit_id = payload.get('unit_uuid')
        unit_code = payload.get('unit_code')
        if (unit_id or unit_code) and (not clean.get('unit') or not clean.get('pkd')):
            with get_db_connection() as conn:
                q = 'select uuid, pkd, ugd, htv, unit, unit_code from units where deleted_at is null and '
                if unit_id:
                    row = conn.execute(q + 'uuid = ?', [unit_id]).fetchone()
                else:
                    row = conn.execute(q + 'trim(unit_code) = ?', [str(unit_code).strip()]).fetchone()
                if row:
                    if 'unit_uuid' in cols:
                        clean['unit_uuid'] = row[0]
                    clean['pkd'] = row[1] or ''
                    clean['ugd'] = row[2] or ''
                    clean['htv'] = row[3] or ''
                    clean['unit'] = row[4] or ''
                    if 'unit_code' in cols:
                        clean['unit_code'] = row[5] or ''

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
            ' and cast(dd.document_uuid as varchar) in (select unnest(?))', [uuids]
        ).fetchall()
        for doc_id, dom_id, dom_title in dd_rows:
            s_doc_id = str(doc_id)
            if s_doc_id in record_map:
                record_map[s_doc_id]['domain_uuids'].append(str(dom_id))
                record_map[s_doc_id]['domains'].append({'uuid': str(dom_id), 'title': dom_title})

        ds_rows = conn.execute(
            'select ds.document_uuid, s.uuid, s.title from document_subject ds join subjects s on ds.subject_uuid=s.uuid where ds.deleted_at is null and s.deleted_at is null'
            ' and cast(ds.document_uuid as varchar) in (select unnest(?))', [uuids]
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
            ' and cast(rd.reference_uuid as varchar) in (select unnest(?))', [uuids]
        ).fetchall()
        for ref_id, dom_id, dom_title in rd_rows:
            s_ref_id = str(ref_id)
            if s_ref_id in record_map:
                record_map[s_ref_id]['domain_uuids'].append(str(dom_id))
                record_map[s_ref_id]['domains'].append({'uuid': str(dom_id), 'title': dom_title})

        rs_rows = conn.execute(
            'select rs.reference_uuid, s.uuid, s.title from reference_subject rs join subjects s on rs.subject_uuid=s.uuid where rs.deleted_at is null and s.deleted_at is null'
            ' and cast(rs.reference_uuid as varchar) in (select unnest(?))', [uuids]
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
            ' and cast(svs.system_version_subject_uuid as varchar) in (select unnest(?))', [uuids]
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


OPTIONAL_TABLES = frozenset(('navigation_tabs', 'usage_logs', 'moreshet_periods', 'moreshet_milestones'))

def section_condition(section, params):
    """Filter before fetching rows. Match the legacy technical_title decoder."""
    test = """(case
        when starts_with(technical_title, 'sec:')
            then coalesce(nullif(split_part(substr(technical_title, 5), '|', 1), ''), 'torah')
        when technical_title in ('torah','hadracha','segal','tachkirim') then technical_title
        else 'torah' end)"""
    params.append(section)
    if section == 'hadracha':
        return test + " in (?, 'hatmaa')"
    return test + ' = ?'


def db_fetch(table_name: str, filters: dict = None, conn=None):
    filters = filters or {}
    real_table = resolve_real_table(table_name)
    section_filter = DOCUMENT_VIRTUAL_TABLES.get(table_name)

    if real_table in OPTIONAL_TABLES and real_table not in get_table_names():
        return []

    def _do_fetch(active_conn):
        cols = get_table_columns(active_conn, real_table, write=False)
        clean_filters = {k: v for k, v in filters.items() if k in cols and IDENTIFIER_RE.match(k)}
        if filters and not clean_filters:
            return []
        q = f'select * from "{real_table}" where deleted_at is null'
        params = []
        for k, v in clean_filters.items():
            q += f' and "{k}" = ?'
            params.append(v)
        if section_filter:
            q += ' and ' + section_condition(section_filter, params)
        result = active_conn.execute(q, params)
        columns = [c[0] for c in result.description]
        records = [dict(zip(columns, r)) for r in result.fetchall()]
        enriched = enrich_records(active_conn, real_table, records)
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

    with content_transaction() as conn:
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

        invalidate_caches()
        return str_uuid


def invalidate_caches():
    try:
        from src.services.page_reads import clear_view_cache
        clear_view_cache()
    except Exception:
        pass


import duckdb

def _prepare_document_patch(conn, doc, fields, relations):
    # Called inside content_transaction. Never run the form's unchanged foreign
    # key through SET. DuckDB may rewrite that update as a delete+insert.
    if 'document_type_uuid' in fields:
        current = conn.execute(
            'select document_type_uuid from documents where uuid=? and deleted_at is null',
            [doc]).fetchone()
        if not current:
            raise HTTPException(404, 'Record not found')
        new = fields['document_type_uuid']
        if new not in ('', None):
            try:
                new = str(UUID(str(new).strip()))
            except (ValueError, TypeError):
                raise HTTPException(400, 'Invalid document type identifier') from None
        else:
            new = None
        old = str(current[0]).lower() if current[0] is not None else None
        if old == new:
            fields.pop('document_type_uuid')
        else:
            fields['document_type_uuid'] = new

    # A form round trip must not delete and recreate unchanged junction rows.
    # For changed selections preserve existing link IDs and soft-deleted history.
    delta = []
    for rel, (parent, child, values) in relations.items():
        if rel not in ('document_domain', 'document_subject') or RELATIONS.get(rel) != (parent, child):
            raise HTTPException(400, 'Unsupported document relation')
        if not isinstance(values, list):
            raise HTTPException(400, 'Invalid document selection list')
        try:
            wanted = set(str(UUID(str(v).strip())) for v in values)
        except (ValueError, TypeError):
            raise HTTPException(400, 'Invalid document selection identifier') from None
        table, pk, ck = quote(rel), quote(parent), quote(child)
        selected = conn.execute(
            f'select {ck} from {table} where {pk}=? and deleted_at is null', [doc]).fetchall()
        have = {str(row[0]).lower() for row in selected if row[0] is not None}
        delta.append((rel, parent, child, sorted(have - wanted), sorted(wanted - have)))
    return delta


def _apply_document_selections(conn, doc, delta):
    for rel, parent, child, removed, added in delta:
        for key in removed:
            conn.execute(
                f'delete from {quote(rel)} where {quote(parent)}=? and {quote(child)}=? and deleted_at is null',
                [doc, key])
        if added:
            insert_junction(conn, rel, parent, doc, child, added)


def _document_failure(exc):
    # Expose categories only. No paths, SQL text, names, identifiers or row values.
    if isinstance(exc, duckdb.ConstraintException):
        reason = str(exc).lower()
        if 'still referenced' in reason:
            return HTTPException(409, 'DOC_REFERENCED: linked records prevent this change')
        if 'foreign key' in reason:
            return HTTPException(409, 'DOC_REFERENCE: refresh type, domain and subject selections')
        if 'not null' in reason:
            return HTTPException(400, 'DOC_REQUIRED: required value missing')
        return HTTPException(409, 'DOC_CONSTRAINT: database constraint conflict')
    if isinstance(exc, (duckdb.CatalogException, duckdb.BinderException)):
        return HTTPException(400, 'DOC_SCHEMA: check document and link table definitions')
    if isinstance(exc, (duckdb.ConversionException, duckdb.InvalidInputException)):
        return HTTPException(400, 'DOC_VALUE: check date and identifier formats')
    if isinstance(exc, (duckdb.IOException, duckdb.PermissionException)):
        return HTTPException(503, 'DOC_STORAGE: check disk, file access and DB lock')
    if isinstance(exc, duckdb.TransactionException):
        return HTTPException(409, 'DOC_TRANSACTION: refresh the record and retry')
    return HTTPException(400, 'DOC_DATABASE: operation failed')


def db_update(table_name: str, record_uuid: str, payload: dict, username: str = None):
    real_table = resolve_real_table(table_name)
    valid_record_uuid = validate_uuid_str(record_uuid)
    p = dict(payload)
    if table_name in DOCUMENT_VIRTUAL_TABLES:
        p['section_key'] = DOCUMENT_VIRTUAL_TABLES[table_name]

    with content_transaction() as conn:
        write_cols = get_table_columns(conn, real_table, write=True)
        exists = conn.execute(
            f'select 1 from "{real_table}" where uuid = ? and deleted_at is null',
            [valid_record_uuid]
        ).fetchone()
        if not exists:
            raise HTTPException(404, 'Record not found')

        relations = extract_relations(real_table, p)

        doc_delta = []
        if real_table == 'documents':
            doc_delta = _prepare_document_patch(conn, valid_record_uuid, p, relations)
            relations = {}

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

        if doc_delta:
            _apply_document_selections(conn, valid_record_uuid, doc_delta)
        invalidate_caches()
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
        invalidate_caches()
        return True


def authorize(request, action, table):
    real_table = resolve_real_table(table)
    verify_permission(current_username(request), action, real_table)
    if action != 'get' and real_table in OPTIONAL_TABLES and real_table not in get_table_names():
        raise HTTPException(409, 'Feature unavailable on the current storage version')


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
    if 'targetUuids' not in payload or not isinstance(target_uuids, list):
        raise HTTPException(400, 'Invalid relationship list')
    if not parent_key or not parent_uuid or not target_key:
        raise HTTPException(400, 'Missing sync parameters')
    validate_identifier(parent_key)
    validate_identifier(target_key)
    valid_parent_uuid = validate_uuid_str(parent_uuid)
    with content_transaction() as conn:
        sync_junction(conn, real_table, parent_key, valid_parent_uuid, target_key, target_uuids or [])
    return {'status': 'synced'}


def parse_excel_or_csv_rows(file_bytes: bytes, filename: str):
    """
    Parse tabular data from .xlsx or .csv/.tsv bytes.
    Returns a list of rows: [[col1, col2, col3, ...], ...].
    """
    fn_lower = (filename or '').lower()
    if fn_lower.endswith('.xlsx'):
        rows = []
        with zipfile.ZipFile(io.BytesIO(file_bytes)) as z:
            shared_strings = []
            if 'xl/sharedStrings.xml' in z.namelist():
                tree = ET.fromstring(z.read('xl/sharedStrings.xml'))
                for si in tree:
                    text_parts = [t.text or '' for t in si.iter() if t.tag.endswith('}t') or t.tag == 't']
                    shared_strings.append(''.join(text_parts))

            sheet_name = 'xl/worksheets/sheet1.xml'
            if sheet_name not in z.namelist():
                sheet_candidates = [n for n in z.namelist() if n.startswith('xl/worksheets/sheet') and n.endswith('.xml')]
                if sheet_candidates:
                    sheet_name = sheet_candidates[0]

            if sheet_name in z.namelist():
                tree = ET.fromstring(z.read(sheet_name))
                for row_elem in tree.iter():
                    if row_elem.tag.endswith('}row') or row_elem.tag == 'row':
                        row_cells = []
                        for cell in row_elem:
                            if cell.tag.endswith('}c') or cell.tag == 'c':
                                cell_type = cell.attrib.get('t', '')
                                val = ''
                                v_elem = None
                                for child in cell:
                                    if child.tag.endswith('}v') or child.tag == 'v':
                                        v_elem = child
                                        break
                                    elif child.tag.endswith('}is') or child.tag == 'is':
                                        t_elems = [t.text or '' for t in child.iter() if t.tag.endswith('}t') or t.tag == 't']
                                        val = ''.join(t_elems)

                                if v_elem is not None:
                                    raw_v = v_elem.text or ''
                                    if cell_type == 's':
                                        try:
                                            idx = int(raw_v)
                                            val = shared_strings[idx] if idx < len(shared_strings) else raw_v
                                        except (ValueError, IndexError):
                                            val = raw_v
                                    else:
                                        val = raw_v
                                row_cells.append(val)
                        if any(c.strip() for c in row_cells if isinstance(c, str)):
                            rows.append(row_cells)
        return rows
    else:
        for enc in ('utf-8-sig', 'utf-8', 'windows-1255', 'iso-8859-8', 'latin1'):
            try:
                text = file_bytes.decode(enc)
                first_line = text.splitlines()[0] if text.splitlines() else ''
                delimiter = '\t' if '\t' in first_line else ','
                reader = csv.reader(io.StringIO(text), delimiter=delimiter)
                return [row for row in reader if any(cell.strip() for cell in row)]
            except UnicodeDecodeError:
                continue
        return []


def parse_score_date(raw_date):
    """Normalize various date formats into YYYY-MM-DD."""
    if not raw_date:
        return datetime.now().strftime('%Y-%m-%d')
    try:
        f = float(raw_date)
        if f > 1000:
            dt = datetime(1899, 12, 30) + timedelta(days=f)
            return dt.strftime('%Y-%m-%d')
    except (ValueError, OverflowError):
        pass

    s = str(raw_date).strip().split('T')[0].split(' ')[0]
    for sep in ('/', '.', '-'):
        if sep in s:
            parts = s.split(sep)
            if len(parts) == 3:
                if len(parts[0]) == 4:
                    return f"{parts[0]}-{parts[1].zfill(2)}-{parts[2].zfill(2)}"
                elif len(parts[2]) == 4:
                    return f"{parts[2]}-{parts[1].zfill(2)}-{parts[0].zfill(2)}"
                elif len(parts[2]) == 2:
                    return f"20{parts[2]}-{parts[1].zfill(2)}-{parts[0].zfill(2)}"
    return s


@router.post('/league_scores/import_excel')
async def import_league_scores_excel(
    request: Request,
    file: UploadFile = File(...)
):
    """
    מנגנון ייבוא ציוני ליגת המשא"ן מקובץ אקסל או CSV.
    עמודה 1: קוד יחידה
    עמודה 2: תאריך
    עמודה 3: ציון
    ההזנה מצליחה אך ורק עבור קודי יחידה הקיימים בטבלת מנהלן שיוך ארגוני (units).
    """
    user = current_username(request)
    verify_permission(user, 'post', 'league_scores')

    content = await file.read()
    rows = parse_excel_or_csv_rows(content, file.filename or '')
    if not rows:
        raise HTTPException(400, 'הקובץ ריק או שאינו בפורמט נתמך (.xlsx, .csv)')

    inserted = 0
    errors = []

    with get_db_connection() as conn:
        all_units = conn.execute(
            'select uuid, pkd, ugd, htv, unit, trim(unit_code) from units where deleted_at is null'
        ).fetchall()
        units_by_code = {}
        for u in all_units:
            code = u[5]
            if code:
                units_by_code[str(code).strip()] = u

        for row_idx, row in enumerate(rows, start=1):
            if len(row) < 3:
                continue
            raw_code = str(row[0]).strip()
            if raw_code.endswith('.0'):
                raw_code = raw_code[:-2]

            if row_idx == 1 and (
                'קוד' in raw_code or 'code' in raw_code.lower() or 'יחידה' in raw_code
            ):
                continue

            if not raw_code:
                continue

            raw_date = row[1]
            raw_score = row[2]

            try:
                score_val = float(str(raw_score).strip())
            except ValueError:
                if row_idx == 1:
                    continue
                errors.append(f"שורה {row_idx}: ציון לא תקין '{raw_score}'")
                continue

            matched_unit = units_by_code.get(raw_code)
            if not matched_unit:
                errors.append(f"שורה {row_idx}: קוד יחידה '{raw_code}' אינו קיים בטבלת שיוך ארגוני")
                continue

            date_str = parse_score_date(raw_date)

            conn.execute(
                '''
                insert into league_scores (
                    uuid, created_at, updated_at, pkd, ugd, htv, unit, score_date, score, unit_code, unit_uuid
                ) values (
                    gen_random_uuid(), current_timestamp, current_timestamp, ?, ?, ?, ?, ?::timestamp, ?, ?, ?
                )
                ''',
                [
                    matched_unit[1] or '',
                    matched_unit[2] or '',
                    matched_unit[3] or '',
                    matched_unit[4] or '',
                    f"{date_str} 08:00:00",
                    score_val,
                    raw_code,
                    matched_unit[0],
                ]
            )
            inserted += 1

    return {
        'status': 'ok',
        'inserted': inserted,
        'failed': len(errors),
        'errors': errors
    }


@router.post('/{table_name}')
def create_record(table_name: str, payload: dict, request: Request):
    user = current_username(request)
    authorize(request, 'post', table_name)
    return {'status': 'inserted', 'uuid': db_create(table_name, payload, username=user)}


@router.patch('/{table_name}/{record_uuid}')
def update_record(table_name: str, record_uuid: str, payload: dict, request: Request):
    user = current_username(request)
    authorize(request, 'patch', table_name)
    try:
        db_update(table_name, record_uuid, payload, username=user)
    except duckdb.Error as exc:
        if resolve_real_table(table_name) != 'documents':
            raise
        raise _document_failure(exc) from None
    return {'status': 'updated'}


@router.delete('/{table_name}/{record_uuid}')
def delete_record(table_name: str, record_uuid: str, request: Request):
    authorize(request, 'delete', table_name)
    db_delete(table_name, record_uuid)
    return {'status': 'deleted'}
