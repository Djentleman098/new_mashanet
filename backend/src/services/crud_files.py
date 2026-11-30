import json
import shutil
from uuid import uuid4
from pathlib import Path
from fastapi import APIRouter, HTTPException, UploadFile, File, Form, Request
from fastapi.responses import FileResponse
from src.config import FILES_PATH, TABLES
from src.services.auth import verify_permission, current_username
from src.services.crud import db_fetch, db_create, db_update, db_delete
from src.db.database import LOCK, get_db_connection

router = APIRouter(prefix='/api/crud_files', tags=['Files CRUD'])


def record(file_uuid):
    # Try finding by uuid
    rows = db_fetch('documents', {'uuid': file_uuid})
    if rows:
        return rows[0]
    # Try finding by file_path
    rows = db_fetch('documents', {'file_path': file_uuid})
    if rows:
        return rows[0]
    # If the file physically exists in FILES_PATH, allow serving it
    p = safe_path(file_uuid)
    if p.is_file():
        return {'uuid': file_uuid, 'file_path': file_uuid}
    raise HTTPException(404, 'File not found')


def safe_path(value):
    if not value:
        raise HTTPException(404, 'File not found')
    path = (FILES_PATH / value).resolve()
    if not path.is_relative_to(FILES_PATH.resolve()):
        raise HTTPException(403, 'Invalid file path')
    return path


def save(file):
    FILES_PATH.mkdir(parents=True, exist_ok=True)
    name = uuid4().hex + Path(file.filename or '').suffix.lower()
    path = safe_path(name)
    try:
        with path.open('xb') as out:
            shutil.copyfileobj(file.file, out)
    except Exception:
        path.unlink(missing_ok=True)
        raise
    return name


def parse(metadata):
    if not metadata or metadata == '{}':
        return {}
    if isinstance(metadata, dict):
        payload = dict(metadata)
    else:
        try:
            payload = json.loads(metadata)
        except ValueError:
            raise HTTPException(400, 'Invalid metadata JSON')
    if not isinstance(payload, dict):
        raise HTTPException(400, 'Invalid metadata')
    payload.pop('file_path', None)
    return payload


@router.get('/{file_uuid}')
def get_file(file_uuid: str, request: Request, download: bool = False):
    verify_permission(current_username(request), 'get_file', 'documents')
    r = record(file_uuid)
    path = safe_path(r['file_path'])
    if not path.is_file():
        raise HTTPException(404, 'File not found')
    preview = not download and path.suffix.lower() in ('.pdf', '.png', '.jpg', '.jpeg', '.webp')
    return FileResponse(
        path,
        filename=path.name,
        content_disposition_type='inline' if preview else 'attachment',
        headers={'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "sandbox"}
    )


@router.post('')
async def upload_file(
    request: Request,
    file: UploadFile = File(...),
    metadata: str = Form(default='{}'),
    entity: str | None = Form(default=None),
    entity_uuid: str | None = Form(default=None),
    username: str | None = Form(default=None)
):
    user = current_username(request)
    verify_permission(user, 'post_file', 'documents')
    payload = parse(metadata)
    name = save(file)

    target_entity = entity or payload.pop('entity', None)
    target_entity_uuid = entity_uuid or payload.pop('entity_uuid', None)

    # Provide safe defaults for documents required fields
    stem_title = Path(file.filename or 'file').stem
    payload.setdefault('title', stem_title or 'Untitled')
    payload.setdefault('technical_title', file.filename or name)
    payload['file_path'] = name
    payload['username'] = user

    # If associated with another entity (e.g. links or commander_message), update its file_path
    if target_entity and target_entity_uuid and target_entity in TABLES and target_entity != 'documents':
        with get_db_connection() as conn:
            cols = {c[0] for c in conn.execute(f'describe "{target_entity}"').fetchall()}
            if 'file_path' in cols:
                conn.execute(
                    f'update "{target_entity}" set file_path = ?, updated_at = current_timestamp where uuid = ? and deleted_at is null',
                    [name, target_entity_uuid]
                )

    try:
        uid = db_create('documents', payload)
    except Exception:
        safe_path(name).unlink(missing_ok=True)
        raise

    return {'status': 'inserted', 'uuid': uid, 'file_path': name}


@router.patch('/{file_uuid}')
def update_file(
    file_uuid: str,
    request: Request,
    metadata: str = Form(default='{}'),
    entity: str | None = Form(default=None),
    entity_uuid: str | None = Form(default=None),
    file: UploadFile | None = File(None)
):
    user = current_username(request)
    verify_permission(user, 'patch_file', 'documents')
    payload = parse(metadata)
    target_entity = entity or payload.pop('entity', None)
    target_entity_uuid = entity_uuid or payload.pop('entity_uuid', None)

    with LOCK:
        r = record(file_uuid)
        name = save(file) if file else r.get('file_path')
        if file:
            payload['file_path'] = name

        if target_entity and target_entity_uuid and target_entity in TABLES and target_entity != 'documents':
            with get_db_connection() as conn:
                cols = {c[0] for c in conn.execute(f'describe "{target_entity}"').fetchall()}
                if 'file_path' in cols:
                    conn.execute(
                        f'update "{target_entity}" set file_path = ?, updated_at = current_timestamp where uuid = ? and deleted_at is null',
                        [name, target_entity_uuid]
                    )

        try:
            doc_uuid = r.get('uuid') or file_uuid
            if payload:
                db_update('documents', doc_uuid, payload)
        except Exception:
            if file and name != r.get('file_path'):
                safe_path(name).unlink(missing_ok=True)
            raise

    return {'status': 'updated', 'file_path': name}


@router.delete('/{file_uuid}')
def delete_file(file_uuid: str, request: Request):
    verify_permission(current_username(request), 'delete_file', 'documents')
    db_delete('documents', file_uuid)
    return {'status': 'deleted'}
