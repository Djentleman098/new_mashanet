from fastapi import APIRouter, HTTPException, Request
from src.config import SCREEN_MAP, TABLES
from src.services.crud import db_fetch
from src.services.page_reads import router as page_router
from src.services.auth import verify_permission, current_username
from src.db.database import get_db_connection

router = APIRouter(prefix='/api/loader', tags=['Screen Loader'])
router.include_router(page_router)


def get_screen_data(screen_id: str, username: str):
    """
    Load all data for a screen with lookups.
    Returns data for all tables in SCREEN_MAP[screen_id] plus derived lookups.
    Optimized to reuse a single database connection across all tables.
    """
    clean_id = screen_id[7:] if screen_id.startswith('screen_') else screen_id
    if clean_id not in SCREEN_MAP:
        raise HTTPException(404, 'Screen not defined in config')

    data = {}
    lookups = {}

    with get_db_connection() as conn:
        for table in SCREEN_MAP[clean_id]:
            verify_permission(username, 'get', table)
            data[table] = db_fetch(table, conn=conn)

    # Component-friendly aliases & screen-specific document partitioning
    all_docs = data.get('documents', [])
    if clean_id == 'torah':
        data['items'] = [d for d in all_docs if (d.get('section_key') or 'torah') == 'torah']
    elif clean_id == 'hatmaa':
        data['items'] = [d for d in all_docs if d.get('section_key') in ('hadracha', 'hatmaa')]
    elif clean_id == 'tachkirim':
        tachkirim_docs = [d for d in all_docs if d.get('section_key') == 'tachkirim']
        data['items'] = data.get('reviews', []) + tachkirim_docs
    elif clean_id == 'segal':
        segal_docs = [d for d in all_docs if d.get('section_key') == 'segal']
        data['military_commands'] = segal_docs
        data['dashboards'] = data.get('segal_dashboards', [])
        data['items'] = segal_docs
    elif clean_id == 'gallery':
        data['images'] = data.get('gallery_images', [])
        data['subjects'] = data.get('gallery_subjects', [])
        data['items'] = data.get('gallery_images', [])
    elif clean_id == 'moreshet':
        data['articles'] = data.get('moreshet_articles', [])
        data['periods'] = data.get('moreshet_periods', [])
        data['milestones'] = data.get('moreshet_milestones', [])
        data['items'] = data.get('moreshet_articles', [])
    elif clean_id == 'maarachot':
        data['items'] = data.get('system_versions', [])
    elif 'documents' in data:
        data['items'] = data['documents']
    elif 'references' in data:
        data['items'] = data['references']
    elif 'system_versions' in data:
        data['items'] = data['system_versions']
    elif 'assessments' in data:
        data['items'] = data['assessments']
    elif 'reviews' in data:
        data['items'] = data['reviews']

    if 'contact' in data:
        data['contacts'] = data['contact']
    if 'assessments' in data:
        data['aca_inspections'] = data['assessments']
    if 'league_scores' in data:
        data['league_tree'] = data['league_scores']
    if 'gallery_subjects' in data:
        lookups['gallery_subjects'] = [{'uuid': r['uuid'], 'title': r['title']} for r in data['gallery_subjects']]

    if 'commander_message' in data and isinstance(data['commander_message'], list):
        data['commander_messages'] = list(data['commander_message'])
        data['commander_message'] = data['commander_message'][0] if data['commander_message'] else None

    # Build lookup tables for common references
    if 'categories' in data:
        lookups['categories'] = [{'uuid': r['uuid'], 'title': r['title']} for r in data['categories']]

    if 'subjects' in data:
        lookups['subjects'] = [{'uuid': r['uuid'], 'title': r['title']} for r in data['subjects']]

    if 'domains' in data:
        lookups['domains'] = [{'uuid': r['uuid'], 'title': r['title']} for r in data['domains']]

    if 'document_types' in data:
        lookups['document_types'] = [{'uuid': r['uuid'], 'title': r['title']} for r in data['document_types']]

    if 'reference_types' in data:
        lookups['reference_types'] = [{'uuid': r['uuid'], 'title': r['title']} for r in data['reference_types']]

    if 'units' in data:
        lookups['units'] = data['units']
        seen_commands = set()
        commands_list = []
        for u in data['units']:
            pkd = u.get('pkd')
            if pkd and pkd not in seen_commands:
                seen_commands.add(pkd)
                commands_list.append({'uuid': u.get('uuid'), 'title': pkd})
        lookups['commands'] = commands_list

    if 'links' in data:
        lookups['links'] = [{'uuid': r['uuid'], 'title': r['title']} for r in data['links']]

    return {'screen': clean_id, 'user': username, 'data': data, 'lookups': lookups}


@router.get('/{screen_id}')
def load_screen_data(screen_id: str, request: Request):
    """
    Load all data required for a screen.
    Returns data for all tables in SCREEN_MAP[screen_id] plus derived lookups.
    """
    username = current_username(request)
    verify_permission(username, 'get', 'screen')
    return get_screen_data(screen_id, username)


@router.get('/home')
def load_home_screen(request: Request):
    """Legacy endpoint for home screen."""
    username = current_username(request)
    verify_permission(username, 'get', 'screen')
    return get_screen_data('home', username)


@router.get('/torah')
def load_torah_screen(request: Request):
    """Legacy endpoint for torah screen."""
    username = current_username(request)
    verify_permission(username, 'get', 'screen')
    return get_screen_data('torah', username)


@router.get('/asmachta')
def load_asmachta_screen(request: Request):
    """Legacy endpoint for asmachta screen."""
    username = current_username(request)
    verify_permission(username, 'get', 'screen')
    return get_screen_data('asmachta', username)


@router.get('/maarachot')
def load_maarachot_screen(request: Request):
    """Legacy endpoint for Maarachot screen."""
    username = current_username(request)
    verify_permission(username, 'get', 'screen')
    return get_screen_data('maarachot', username)


@router.get('/bikoret')
def load_bikoret_screen(request: Request):
    """Legacy endpoint for Bikoret screen."""
    username = current_username(request)
    verify_permission(username, 'get', 'screen')
    return get_screen_data('bikoret', username)


@router.get('/tachkirim')
def load_tachkirim_screen(request: Request):
    """Legacy endpoint for Tachkirim screen."""
    username = current_username(request)
    verify_permission(username, 'get', 'screen')
    return get_screen_data('tachkirim', username)


@router.get('/hatmaa')
def load_hatmaa_screen(request: Request):
    """Legacy endpoint for Hatmaa (instruction packs) screen."""
    username = current_username(request)
    verify_permission(username, 'get', 'screen')
    return get_screen_data('hatmaa', username)
