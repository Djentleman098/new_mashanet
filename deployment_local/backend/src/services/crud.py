from fastapi import APIRouter, HTTPException, Request
from src.db.database import get_db_connection
from src.services.auth import verify_permission, current_username
from src.config import TABLES
router = APIRouter(prefix='/api/crud', tags=['Table CRUD'])
def quote(s): return '"' + s.replace('"', '""') + '"'
def check(conn, table, keys=(), write=False):
    if table not in TABLES: raise HTTPException(404, 'Unknown table')
    describe_result = conn.execute('describe '+quote(table)).fetchall()
    cols = {r[0] for r in describe_result}
    if write: cols -= {'uuid','created_at','updated_at','deleted_at'}
    if not set(keys) <= cols:
        raise HTTPException(400, 'Invalid fields')
def db_fetch(table_name: str, filters: dict = None):
    filters = filters or {}
    with get_db_connection() as conn:
        check(conn, table_name, filters)
        q = 'select * from '+quote(table_name)+' where deleted_at is null'
        for k in filters: q += ' and '+quote(k)+' = ?'
        result = conn.execute(q, list(filters.values()))
        columns = [c[0] for c in result.description]
        return [dict(zip(columns, r)) for r in result.fetchall()]
def db_create(table_name: str, payload: dict):
    with get_db_connection() as conn:
        check(conn, table_name, payload, True)
        if not payload: raise HTTPException(400, 'Empty payload')
        q = 'insert into '+quote(table_name)+' ('+', '.join(map(quote,payload))+') values ('+', '.join('?' for _ in payload)+') returning uuid'
        return conn.execute(q,list(payload.values())).fetchone()[0]
def db_update(table_name: str, record_uuid: str, payload: dict):
    with get_db_connection() as conn:
        check(conn, table_name, payload, True)
        if not payload: raise HTTPException(400, 'Empty payload')
        q = 'update '+quote(table_name)+' set '+', '.join(quote(k)+' = ?' for k in payload)+', updated_at=current_timestamp where uuid=? and deleted_at is null returning uuid'
        if not conn.execute(q,[*payload.values(),record_uuid]).fetchone(): raise HTTPException(404,'Record not found')
        return True
def db_delete(table_name: str, record_uuid: str):
    with get_db_connection() as conn:
        check(conn, table_name)
        if not conn.execute('update '+quote(table_name)+' set deleted_at=current_timestamp, updated_at=current_timestamp where uuid=? and deleted_at is null returning uuid',[record_uuid]).fetchone(): raise HTTPException(404,'Record not found')
        return True
def authorize(request, action, table, payload=None):
    verify_permission(current_username(request),action,table)
    if action != 'get' and table == 'documents': raise HTTPException(400,'Use file CRUD for documents')
    if payload and 'file_path' in payload: raise HTTPException(400,'File path cannot be set through table CRUD')
@router.get('/{table_name}')
def get_records(table_name: str, request: Request):
    authorize(request,'get',table_name)
    return db_fetch(table_name,dict(request.query_params))
@router.post('/{table_name}')
def create_record(table_name: str, payload: dict, request: Request):
    authorize(request,'post',table_name,payload)
    return {'status':'inserted','uuid':db_create(table_name,payload)}
@router.patch('/{table_name}/{record_uuid}')
def update_record(table_name: str, record_uuid: str, payload: dict, request: Request):
    authorize(request,'patch',table_name,payload)
    db_update(table_name,record_uuid,payload)
    return {'status':'updated'}
@router.delete('/{table_name}/{record_uuid}')
def delete_record(table_name: str, record_uuid: str, request: Request):
    authorize(request,'delete',table_name)
    db_delete(table_name,record_uuid)
    return {'status':'deleted'}
