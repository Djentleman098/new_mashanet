import json
import shutil
from uuid import uuid4
from pathlib import Path
from fastapi import APIRouter, HTTPException, UploadFile, File, Form, Request
from fastapi.responses import FileResponse
from src.config import FILES_PATH, TABLES
from src.services.auth import verify_permission, current_username, CONTENT_RESOURCES
from src.services.crud import db_fetch, db_create, db_update, db_delete
from src.db.database import LOCK, get_db_connection

router = APIRouter(prefix='/api/crud_files', tags=['Files CRUD'])

_FILE_META_CACHE = {}


def record(file_uuid):
    if file_uuid in _FILE_META_CACHE:
        return _FILE_META_CACHE[file_uuid]

    is_valid_uuid = False
    clean_uuid = file_uuid
    try:
        from uuid import UUID
        UUID(file_uuid)
        is_valid_uuid = True
    except Exception:
        # Check if stripping extension makes it a valid UUID
        stem = Path(file_uuid).stem
        try:
            from uuid import UUID
            UUID(stem)
            clean_uuid = stem
            is_valid_uuid = True
        except Exception:
            pass

    # Quick disk check: if the physical file exists directly
    disk_match = None
    try:
        p = safe_path(file_uuid)
        if p.is_file():
            disk_match = {'uuid': file_uuid, 'file_path': file_uuid}
            # Fast-path: Media files (images, audio, video) do not need DB metadata lookup
            media_exts = ('.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.mp4', '.webm', '.ogg', '.ogv', '.mov', '.mp3', '.wav', '.m4a', '.aac')
            if p.suffix.lower() in media_exts:
                if len(_FILE_META_CACHE) > 2000:
                    _FILE_META_CACHE.clear()
                _FILE_META_CACHE[file_uuid] = disk_match
                return disk_match
    except Exception:
        pass

    tables_to_check = (
        'links',
        'documents',
        'commander_message',
        'segal_dashboards',
        'assessments',
        'references',
        'gallery_images',
        'moreshet_articles',
    )

    # Reuse one connection for metadata lookups, including legacy ID fallbacks.
    with get_db_connection() as conn:
        # 1. Try finding record by file_path first (exact match)
        for tbl in tables_to_check:
            try:
                rows = db_fetch(tbl, {'file_path': file_uuid}, conn=conn)
                for r in rows:
                    if r.get('file_path') == file_uuid:
                        if len(_FILE_META_CACHE) > 1000:
                            _FILE_META_CACHE.clear()
                        _FILE_META_CACHE[file_uuid] = r
                        return r
            except Exception:
                continue

        # 2. If valid UUID, try finding by uuid column
        if is_valid_uuid:
            for target_id in (file_uuid, clean_uuid):
                for tbl in tables_to_check:
                    try:
                        rows = db_fetch(tbl, {'uuid': target_id}, conn=conn)
                        for r in rows:
                            if str(r.get('uuid')) == target_id and r.get('file_path'):
                                if len(_FILE_META_CACHE) > 1000:
                                    _FILE_META_CACHE.clear()
                                _FILE_META_CACHE[file_uuid] = r
                                return r
                    except Exception:
                        continue

    # 3. If file physically exists in FILES_PATH, allow serving it
    if disk_match:
        if len(_FILE_META_CACHE) > 1000:
            _FILE_META_CACHE.clear()
        _FILE_META_CACHE[file_uuid] = disk_match
        return disk_match

    raise HTTPException(404, 'File not found')


def safe_path(value):
    if not value:
        raise HTTPException(404, 'File not found')
    path = (FILES_PATH / value).resolve()
    if not path.is_relative_to(FILES_PATH.resolve()):
        raise HTTPException(403, 'Invalid file path')
    return path


def validate_attachment_target(entity):
    if entity is not None and (not isinstance(entity, str) or entity not in CONTENT_RESOURCES):
        raise HTTPException(403, 'Permission denied')


def is_valid_attachment(ext, header):
    if not header:
        return False
    signatures = {
        '.pdf': b'%PDF-', '.png': b'\x89PNG\r\n\x1a\n', '.jpg': b'\xff\xd8\xff',
        '.jpeg': b'\xff\xd8\xff', '.gif': b'GIF8',
        '.docx': b'PK\x03\x04', '.xlsx': b'PK\x03\x04', '.pptx': b'PK\x03\x04',
        '.doc': b'\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1', '.xls': b'\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1',
        '.ppt': b'\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1', '.txt': b'',
    }
    if ext in signatures:
        return header.startswith(signatures[ext])
    if ext == '.webp':
        return header.startswith(b'RIFF') and len(header) >= 12 and header[8:12] == b'WEBP'
    if ext in ('.mp4', '.m4a', '.mov'):
        return len(header) >= 8 and (
            header[4:8] in (b'ftyp', b'moov', b'wide', b'mdat', b'free', b'skip')
            or header[:4] in (b'\x00\x00\x00\x18', b'\x00\x00\x00\x20', b'\x00\x00\x00\x1c')
        )
    if ext in ('.webm', '.mkv'):
        return header.startswith(b'\x1a\x45\xdf\xa3')
    if ext in ('.ogg', '.ogv', '.oga'):
        return header.startswith(b'OggS')
    if ext == '.wav':
        return header.startswith(b'RIFF') and len(header) >= 12 and header[8:12] == b'WAVE'
    if ext == '.avi':
        return header.startswith(b'RIFF') and len(header) >= 12 and header[8:12] == b'AVI '
    if ext == '.mp3':
        return header.startswith(b'ID3') or (len(header) >= 2 and header[0] == 0xff and (header[1] & 0xe0) == 0xe0)
    if ext == '.aac':
        return header.startswith(b'ID3') or (len(header) >= 2 and header[0] == 0xff and (header[1] & 0xf0) == 0xf0)
    return False


def save(file):
    # Use only generated storage names and common document/image/audio/video formats.
    ext = Path(file.filename or '').suffix.lower()
    header = file.file.read(16)
    file.file.seek(0)
    if not is_valid_attachment(ext, header):
        raise HTTPException(415, 'Unsupported attachment type')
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
    file_path_val = r.get('file_path') or file_uuid
    path = safe_path(file_path_val)
    if not path.is_file():
        raise HTTPException(404, 'File not found')
    ext = path.suffix.lower()
    preview = not download and ext in (
        '.pdf', '.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg', '.txt',
        '.mp4', '.webm', '.ogg', '.ogv', '.mov', '.mp3', '.wav', '.m4a', '.aac'
    )
    media_types = {
        '.pdf': 'application/pdf',
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.webp': 'image/webp',
        '.gif': 'image/gif',
        '.svg': 'image/svg+xml',
        '.txt': 'text/plain; charset=utf-8',
        '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        '.doc': 'application/msword',
        '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        '.ppt': 'application/vnd.ms-powerpoint',
        '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        '.xls': 'application/vnd.ms-excel',
        '.mp4': 'video/mp4',
        '.webm': 'video/webm',
        '.ogv': 'video/ogg',
        '.mov': 'video/quicktime',
        '.mp3': 'audio/mpeg',
        '.wav': 'audio/wav',
        '.ogg': 'audio/ogg',
        '.m4a': 'audio/mp4',
        '.aac': 'audio/aac',
    }
    media_type = media_types.get(ext)
    import urllib.parse
    req_filename = request.query_params.get('filename')
    if req_filename:
        raw_name = req_filename.strip()
    else:
        raw_name = r.get('original_filename') or r.get('technical_title') or r.get('title') or path.name
        if str(raw_name).startswith('sec:'):
            _, _, raw_name = raw_name[4:].partition('|')

        # If raw_name is just the UUID hex, fallback to title or friendly name
        stem = Path(raw_name).stem
        if len(stem) >= 32 and all(c in '0123456789abcdefABCDEF-' for c in stem):
            fallback_title = r.get('title')
            if fallback_title:
                raw_name = f"{fallback_title}{path.suffix}"

    if '.' in path.name and '.' not in raw_name:
        raw_name += path.suffix
    encoded_name = urllib.parse.quote(raw_name)
    disposition = 'inline' if preview else 'attachment'

    stat = path.stat()
    etag = f'"{int(stat.st_mtime)}-{stat.st_size}"'
    if_none_match = request.headers.get('if-none-match')
    if if_none_match and if_none_match.strip() == etag:
        from fastapi.responses import Response
        return Response(status_code=304, headers={'ETag': etag, 'Cache-Control': 'public, max-age=604800'})

    headers = {
        'X-Content-Type-Options': 'nosniff',
        'Content-Disposition': f"{disposition}; filename=\"{path.name}\"; filename*=UTF-8''{encoded_name}",
        'Cache-Control': 'public, max-age=604800, stale-while-revalidate=86400',
        'ETag': etag,
        'Accept-Ranges': 'bytes',
    }
    return FileResponse(
        path,
        media_type=media_type,
        content_disposition_type=disposition,
        headers=headers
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

    target_entity = entity or payload.pop('entity', None)
    target_entity_uuid = entity_uuid or payload.pop('entity_uuid', None)
    if target_entity in ('documents_torah', 'documents_hadracha', 'documents_hatmaa', 'documents_segal', 'documents_tachkirim'):
        target_entity = 'documents'

    if target_entity and target_entity not in TABLES:
        raise HTTPException(400, 'Invalid entity')

    validate_attachment_target(target_entity)
    if target_entity:
        verify_permission(user, 'patch', target_entity)
    name = save(file)
    # If associated with an existing entity, update its file_path
    if target_entity and target_entity_uuid and target_entity in TABLES:
        from src.services.crud import validate_identifier, validate_uuid_str
        validate_identifier(target_entity)
        valid_entity_uuid = validate_uuid_str(target_entity_uuid)
        with get_db_connection() as conn:
            cols = {c[0] for c in conn.execute(f'describe "{target_entity}"').fetchall()}
            if 'file_path' in cols:
                conn.execute(
                    f'update "{target_entity}" set file_path = ?, updated_at = current_timestamp where uuid = ? and deleted_at is null',
                    [name, valid_entity_uuid]
                )
        return {'status': 'inserted', 'uuid': valid_entity_uuid, 'file_path': name}

    # If entity is specified without entity_uuid (e.g. creating a new record in links,
    # commander_message, or documents via GenericTableManager):
    # Only store the file on disk and return file_path!
    # DO NOT create a document row now, because the form submission will call api.crud.create!
    if target_entity:
        return {'status': 'inserted', 'uuid': None, 'file_path': name, 'original_filename': file.filename or name}

    # Standalone upload with no entity specified: create document record
    stem_title = Path(file.filename or 'file').stem
    payload.setdefault('title', stem_title or 'Untitled')
    payload.setdefault('technical_title', file.filename or name)
    payload['file_path'] = name
    payload['username'] = user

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
    if target_entity in ('documents_torah', 'documents_hadracha', 'documents_hatmaa', 'documents_segal', 'documents_tachkirim'):
        target_entity = 'documents'

    validate_attachment_target(target_entity)
    if target_entity:
        verify_permission(user, 'patch', target_entity)
    with LOCK:
        r = record(file_uuid)
        name = save(file) if file else r.get('file_path')
        if file:
            payload['file_path'] = name

        if target_entity and target_entity_uuid and target_entity in TABLES and target_entity != 'documents':
            from src.services.crud import validate_identifier, validate_uuid_str
            validate_identifier(target_entity)
            valid_entity_uuid = validate_uuid_str(target_entity_uuid)
            with get_db_connection() as conn:
                cols = {c[0] for c in conn.execute(f'describe "{target_entity}"').fetchall()}
                if 'file_path' in cols:
                    conn.execute(
                        f'update "{target_entity}" set file_path = ?, updated_at = current_timestamp where uuid = ? and deleted_at is null',
                        [name, valid_entity_uuid]
                    )

        try:
            doc_uuid = r.get('uuid') or file_uuid
            if payload:
                db_update('documents', doc_uuid, payload, username=user)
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
