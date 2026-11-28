from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
import duckdb
from src.services import auth, crud, crud_files, loader, search
app = FastAPI(title='משאנט')
for service in (auth,crud,crud_files,loader,search): app.include_router(service.router)
@app.exception_handler(duckdb.Error)
def db_error(request: Request, exc: duckdb.Error):
    return JSONResponse(status_code=400,content={'detail':'Database operation failed'})
@app.get('/')
def root(): return {'message':'ברוכים הבאים למשאנט'}
if __name__ == '__main__':
    import uvicorn
    uvicorn.run('main:app',host='127.0.0.1',port=8000)
