import json, shutil
from uuid import uuid4
from pathlib import Path
from fastapi import APIRouter, HTTPException, UploadFile, File, Form, Request
from fastapi.responses import FileResponse
from src.config import FILES_PATH
from src.services.auth import verify_permission, current_username
from src.services.crud import db_fetch, db_create, db_update, db_delete
from src.db.database import LOCK
router = APIRouter(prefix='/api/crud_files',tags=['Files CRUD'])
def record(file_uuid):
    rows = db_fetch('documents',{'uuid':file_uuid})
    if not rows: raise HTTPException(404,'File not found')
    return rows[0]
def safe_path(value):
    if not value: raise HTTPException(404,'File not found')
    path = (FILES_PATH / value).resolve()
    if not path.is_relative_to(FILES_PATH): raise HTTPException(403,'Invalid file path')
    return path
def save(file):
    FILES_PATH.mkdir(parents=True,exist_ok=True)
    name = uuid4().hex + Path(file.filename or '').suffix.lower()
    path = safe_path(name)
    try:
        with path.open('xb') as out: shutil.copyfileobj(file.file,out)
    except Exception:
        path.unlink(missing_ok=True)
        raise
    return name
def parse(metadata):
    if not metadata or metadata == '{}':
        return {}
    try: payload = json.loads(metadata)
    except ValueError: raise HTTPException(400,'Invalid metadata JSON')
    if not isinstance(payload,dict): raise HTTPException(400,'Invalid metadata')
    # Remove file_path from payload - it will be set by the file upload
    payload.pop('file_path', None)
    return payload
@router.get('/{file_uuid}')
def get_file(file_uuid: str, request: Request, download: bool=False):
    verify_permission(current_username(request),'get_file','documents')
    r = record(file_uuid)
    path = safe_path(r['file_path'])
    if not path.is_file(): raise HTTPException(404,'File not found')
    preview = not download and path.suffix.lower() in ('.pdf','.png','.jpg','.jpeg','.webp')
    return FileResponse(path,filename=path.name,content_disposition_type='inline' if preview else 'attachment',headers={'X-Content-Type-Options':'nosniff','Content-Security-Policy':"sandbox"})
@router.post('')
def upload_file(request: Request, file: UploadFile=File(...), metadata: str=Form(default='{}')):
    username = current_username(request)
    verify_permission(username,'post_file','documents')
    payload = parse(metadata)
    name = save(file)
    payload.update(file_path=name,username=username)
    try: uid = db_create('documents',payload)
    except Exception:
        safe_path(name).unlink(missing_ok=True)
        raise
    return {'status':'inserted','uuid':uid}
@router.patch('/{file_uuid}')
def update_file(file_uuid: str, request: Request, metadata: str=Form(default='{}'), file: UploadFile | None=File(None)):
    verify_permission(current_username(request),'patch_file','documents')
    payload = parse(metadata)
    with LOCK:
        record(file_uuid)
        name = save(file) if file else None
        if name: payload['file_path'] = name
        try: db_update('documents',file_uuid,payload)
        except Exception:
            if name: safe_path(name).unlink(missing_ok=True)
            raise
    return {'status':'updated'}
@router.delete('/{file_uuid}')
def delete_file(file_uuid: str, request: Request):
    verify_permission(current_username(request),'delete_file','documents')
    db_delete('documents',file_uuid)
    return {'status':'deleted'}
