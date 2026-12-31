"""Bounded read models for the browser. The legacy CRUD and loader APIs stay available."""
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, HTTPException, Query, Request

from src.db.database import get_db_connection
from src.services.auth import current_username, roles_for, verify_role_access
from src.services.crud import (
    DOCUMENT_VIRTUAL_TABLES, db_fetch, enrich_records, get_table_columns,
    resolve_real_table, section_condition,
)

router = APIRouter()

import time

_SERVER_VIEW_CACHE = {}
_SERVER_CACHE_TTL = 60  # 60 seconds in-memory cache for concurrent multi-user speed


def clear_view_cache():
    _SERVER_VIEW_CACHE.clear()

# Only this view's records are returned. Reference lists have separate projections.
VIEWS = {
    'home': {'links': 'links'},
    'bikoret': {'items': 'assessments'},
    'torah': {'items': 'documents_torah'},
    'hatmaa': {'items': 'documents_hadracha'},
    'tachkirim': {'items': 'documents_tachkirim', 'reviews': 'reviews'},
    'segal': {'dashboards': 'segal_dashboards'},
    'segal_commands': {'military_commands': 'documents_segal'},
    'asmachta': {'items': 'references'},
    'maarachot': {'items': 'system_versions'},
    'contact': {'contacts': 'contact'},
    'moreshet': {'articles': 'moreshet_articles', 'periods': 'moreshet_periods',
                 'milestones': 'moreshet_milestones'},
    'tacharut': {'aca_inspections': 'assessments'},
    'bulletins': {'updates': 'updates'},
}
DOC_KEYS = ('domains', 'subjects', 'document_types')
VIEW_KEYS = {
    'torah': DOC_KEYS, 'hatmaa': DOC_KEYS, 'tachkirim': ('units', 'domains'),
    'asmachta': ('domains', 'subjects', 'reference_types', 'links'),
    'maarachot': ('domains', 'subjects'), 'tacharut': ('units',),
}
# Server-owned relationships. Never accept a table name for a JOIN from a query.
TABLE_KEYS = {
    'updates': (), 'commander_message': (), 'documents_torah': DOC_KEYS,
    'documents_hadracha': DOC_KEYS, 'documents_segal': DOC_KEYS,
    'documents_tachkirim': ('units', 'domains', 'subjects'),
    'references': ('reference_types', 'domains', 'subjects'),
    'system_versions': ('domains', 'subjects'), 'assessments': ('units',),
    'league_scores': ('units',), 'links': (), 'segal_dashboards': (), 'contact': (),
    'gallery_images': ('gallery_subjects',), 'moreshet_articles': ('moreshet_periods',),
    'moreshet_periods': (), 'moreshet_milestones': (), 'auth': ('role',),
    'usage_logs': (), 'domains': (), 'categories': (), 'subjects': (),
    'document_types': ('categories',), 'reference_types': (), 'units': (),
    'gallery_subjects': (),
}
LABELS = {
    'role': ('role_uuid', 'role'), 'categories': ('category_uuid', 'title'),
    'document_types': ('document_type_uuid', 'title'),
    'reference_types': ('reference_type_uuid', 'title'),
    'units': ('unit_uuid', 'unit'), 'gallery_subjects': ('gallery_subject_uuid', 'title'),
    'moreshet_periods': ('period', 'title'),
}
RELATIONS = {
    'documents': ('document', 'document_uuid'),
    'references': ('reference', 'reference_uuid'),
    'system_versions': ('system_version', 'system_version_subject_uuid'),
}
OPTIONAL = {'usage_logs', 'moreshet_periods', 'moreshet_milestones'}
STATIC_LABELS = {
    'section_key': dict(commander='דבר המפקד', moreshet='מורשת', torah='תורה',
                        hadracha='הדרכה', maarachot='מערכות', segal='סגל',
                        tachkirim='תחקירים ולמידה', tacharut='ליגת המשא״ן', contact='צור קשר'),
    'article_type': dict(main='כתבת שער ראשית', secondary='כתבה משנית',
                         dispatch='מבזק ארכיון (בעמודת צד)'),
    'display_mode': dict(text='טקסט חופשי', pdf='מסמך PDF'),
}


def _authorize(request, resources):
    username = current_username(request)
    roles = roles_for(username)  # one permission snapshot for this read request only
    for key in set(resources):
        resource = 'screen' if key == 'screen' else resolve_real_table(key)
        verify_role_access(username, roles, 'get', resource)
    return username


def _records(conn, sql, args=()):
    result = conn.execute(sql, list(args))
    names = [c[0] for c in result.description]
    return [dict(zip(names, row)) for row in result.fetchall()]


def _exists(conn, table):
    return table not in OPTIONAL or bool(conn.execute(
        "select 1 from information_schema.tables where table_schema='main' and table_name=?",
        [table]).fetchone())


def _lists(conn, keys):
    result = {}
    for key in keys:
        if not _exists(conn, key):
            result[key] = []
            continue
        wanted = {'units': ('uuid', 'unit_code', 'unit', 'pkd', 'ugd', 'htv'),
                  'role': ('uuid', 'role'), 'moreshet_periods': ('uuid', 'period_key', 'title')
                  }.get(key, ('uuid', 'title'))
        available = get_table_columns(conn, key)
        fields = ', '.join(f'"{k}"' for k in wanted if k in available)
        result[key] = _records(conn, f'select {fields} from "{key}" where deleted_at is null')
    return result


@router.get('/view/{view}')
def view_data(view: str, request: Request):
    if view not in VIEWS:
        raise HTTPException(404, 'Unknown view')
    tables, keys = VIEWS[view], VIEW_KEYS.get(view, ())
    extra = ['documents'] if view == 'bikoret' else []
    user = _authorize(request, ['screen', *tables.values(), *keys, *extra])

    now = time.time()
    cached = _SERVER_VIEW_CACHE.get(view)
    if cached and now - cached[0] < _SERVER_CACHE_TTL:
        return dict(screen=view, user=user, data=cached[1]['data'], lookups=cached[1]['lookups'])

    with get_db_connection() as conn:
        data = {}
        for alias, table in tables.items():
            if view == 'bulletins':
                cols = get_table_columns(conn, 'updates')
                latest = next((c for c in ('created_at', 'date_created', 'active_from') if c in cols), 'uuid')
                data[alias] = _records(conn, f'select * from updates where deleted_at is null '
                                            f'order by "{latest}" desc nulls last, uuid limit 30')
            else:
                data[alias] = db_fetch(table, conn=conn)
        if view == 'bikoret' and data['items']:
            # Only fetch files linked by the assessment records, not the entire library.
            ids = [str(r['document_uuid']) for r in data['items'] if r.get('document_uuid')]
            if ids:
                docs = _records(conn, 'select uuid, title, description, file_path, original_filename '
                                   'from documents where deleted_at is null '
                                   'and cast(uuid as varchar) in (select unnest(?))', [ids])
                by_id = {str(d['uuid']): d for d in docs}
                for row in data['items']:
                    if not row.get('file_path'):
                        row['document'] = by_id.get(str(row.get('document_uuid')))
        lookups = _lists(conn, keys)
    if view == 'tachkirim':
        data['items'] = data.pop('reviews') + data['items']
    if view == 'tacharut':
        units = lookups.pop('units')
        commands = {u['pkd']: u['uuid'] for u in units if u.get('pkd')}
        lookups['commands'] = [dict(uuid=v, title=k) for k, v in commands.items()]

    _SERVER_VIEW_CACHE[view] = (now, dict(data=data, lookups=lookups))
    return dict(screen=view, user=user, data=data, lookups=lookups)


def _labels(table, keys, cols, sort, searching):
    """Expressions for sorting and searching displayed labels, before paging."""
    labels = {}
    for key in keys:
        if key not in LABELS:
            continue
        field, label = LABELS[key]
        if field not in cols or not (searching or sort == field):
            continue
        target = 'x.period_key' if key == 'moreshet_periods' else 'x.uuid'
        labels[field] = (f'(select min(x."{label}") from "{key}" x where x.deleted_at is null '
                         f'and {target}=t."{field}")')
    if table in RELATIONS:
        prefix, parent = RELATIONS[table]
        for kind in ('domain', 'subject'):
            field = kind + '_uuids'
            if table == 'system_versions' and kind == 'domain':
                continue  # no system_version_domain relation in this schema
            if searching or sort == field:
                labels[field] = (
                    f"(select string_agg(x.title, ', ' order by x.title) from {prefix}_{kind} j "
                    f"join {kind}s x on x.uuid=j.{kind}_uuid where j.{parent}=t.uuid "
                    "and x.deleted_at is null and j.deleted_at is null)")
    for field, mapping in STATIC_LABELS.items():
        if field in cols and (searching or sort == field):
            cases = ' '.join(f"when '{k}' then '{v}'" for k, v in mapping.items())
            labels[field] = f'case t."{field}" {cases} else t."{field}" end'
    return labels


@router.get('/table/{entity}')
def table_page(entity: str, request: Request, page: int = Query(1, ge=1, le=10000000),
               size: int = Query(25, ge=1, le=100), q: str = Query('', max_length=200),
               sort: str = Query('', max_length=64), direction: Literal['asc', 'desc'] = 'asc',
               mode: Literal['table', 'gallery', 'strip'] = 'table', subject: UUID | None = None,
               include_options: bool = True):
    if entity not in TABLE_KEYS:
        raise HTTPException(404, 'Unknown table')
    if entity != 'gallery_images' and (mode != 'table' or subject is not None):
        raise HTTPException(400, 'Invalid gallery request')
    table = resolve_real_table(entity)
    keys = TABLE_KEYS[entity] if mode != 'strip' else ()
    _authorize(request, [entity, *keys])
    with get_db_connection() as conn:
        if not _exists(conn, table):
            return dict(items=[], total=0, page=1, size=size, lookups={})
        cols = get_table_columns(conn, table)
        keys = [k for k in keys if _exists(conn, k)]
        where, args = ['t.deleted_at is null'], []
        if entity in DOCUMENT_VIRTUAL_TABLES:
            where.append(section_condition(DOCUMENT_VIRTUAL_TABLES[entity], args))
        if subject is not None:
            where.append('t.gallery_subject_uuid=?')
            args.append(subject)
        query = q.strip().lower()
        labels = _labels(table, keys, cols, sort, bool(query))
        if query:
            fields = (cols - {'uuid', 'deleted_at'}) if mode == 'table' else {'title', 'description'} & cols
            parts = [f't."{c}"' for c in sorted(fields)] + list(labels.values())
            where.append("contains(lower(concat_ws(' ', " + ', '.join(
                f'cast(({expr}) as varchar)' for expr in parts) + ')), ?)')
            args.append(query)
        if mode != 'table':
            dates = [f't."{c}"' for c in ('image_date', 'created_at') if c in cols]
            order = ('coalesce(' + ', '.join(dates) + ') desc nulls last, ' if dates else '') + 't.uuid'
        elif sort:
            expression = labels.get(sort)
            if not expression and sort in cols:
                expression = f't."{sort}"'
            if not expression:
                raise HTTPException(400, 'Unsupported sort column')
            order = f'{expression} {direction} nulls last, t.uuid'
        else:
            order = ('t.created_at desc nulls last, ' if 'created_at' in cols else '') + 't.uuid'
        base = f'from "{table}" t where ' + ' and '.join(where)
        if mode == 'strip':
            return dict(items=_records(conn, f'select t.* {base} order by {order} limit 8', args))
        total = conn.execute(f'select count(*) {base}', args).fetchone()[0]
        page = min(page, max(1, (total + size - 1) // size))
        rows = _records(conn, f'select t.* {base} order by {order} limit ? offset ?',
                        [*args, size, (page - 1) * size])
        options = _lists(conn, keys) if include_options else {}
        result = dict(items=enrich_records(conn, table, rows), total=total,
                      page=page, size=size, lookups=options,
                      sortable=sorted(cols | set(_labels(table, keys, cols, '', True))))
        if mode == 'gallery' and include_options:
            counts = dict(conn.execute('select gallery_subject_uuid, count(*) from gallery_images '
                                       'where deleted_at is null group by gallery_subject_uuid').fetchall())
            result['all_count'] = sum(counts.values())
            for row in options['gallery_subjects']:
                row['count'] = counts.get(row['uuid'], 0)
        return result
