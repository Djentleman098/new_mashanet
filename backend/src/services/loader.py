from fastapi import APIRouter, HTTPException, Request
from src.config import SCREEN_MAP, TABLES
from src.services.crud import db_fetch
from src.services.auth import verify_permission, current_username
from src.db.database import get_db_connection

router = APIRouter(prefix='/api/loader', tags=['Screen Loader'])


def get_screen_data(screen_id: str, username: str):
    """
    Load all data for a screen with lookups.
    Returns data for all tables in SCREEN_MAP[screen_id] plus derived lookups.
    """
    if screen_id not in SCREEN_MAP:
        raise HTTPException(404, 'Screen not defined in config')

    data = {}
    lookups = {}

    for table in SCREEN_MAP[screen_id]:
        verify_permission(username, 'get', table)
        data[table] = db_fetch(table)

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

    if 'links' in data:
        lookups['links'] = [{'uuid': r['uuid'], 'title': r['title']} for r in data['links']]

    return {'screen': screen_id, 'user': username, 'data': data, 'lookups': lookups}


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
