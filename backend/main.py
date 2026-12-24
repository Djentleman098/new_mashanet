from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.exceptions import HTTPException
from contextlib import asynccontextmanager
import duckdb
import os
import sys
from pathlib import Path

# Add the parent directory to path so we can import from src
_backend_dir = Path(__file__).resolve().parent
if str(_backend_dir) not in sys.path:
    sys.path.insert(0, str(_backend_dir))

from src.config import DB_PATH, FILES_PATH, IIS_MODE, DEV_USERNAME
from src.services import auth, crud, crud_files, iis_identity, loader, search


@asynccontextmanager
async def lifespan(app):
    if IIS_MODE:
        iis_identity.check_configuration()
        if not os.environ.get("DB_PATH") or not DB_PATH.is_file():
            raise RuntimeError("Set DB_PATH to an existing DuckDB database.")
        if not os.environ.get("FILES_PATH") or not FILES_PATH.is_dir():
            raise RuntimeError("Set FILES_PATH to an existing files directory.")
        if not get_static_files_path():
            raise RuntimeError("The built frontend is missing from frontend/dist.")
        with duckdb.connect(str(DB_PATH), read_only=True) as connection:
            connection.execute(
                "SELECT a.username, a.deleted_at, r.role, r.deleted_at "
                "FROM auth a JOIN role r ON a.role_uuid = r.uuid LIMIT 0"
            )
    elif not DB_PATH.is_file() or not FILES_PATH.is_dir():
        raise RuntimeError('Use dev.py to initialize development storage.')
    yield


app = FastAPI(
    title='משא"נט',
    lifespan=lifespan,
    docs_url=None if IIS_MODE else "/docs",
    redoc_url=None if IIS_MODE else "/redoc",
    openapi_url=None if IIS_MODE else "/openapi.json",
)


if IIS_MODE:
    @app.middleware("http")
    async def require_iis_gateway(request, call_next):
        try:
            request.state.iis_account = iis_identity.verified_account(request)
        except HTTPException as exc:
            return JSONResponse(
                {"detail": exc.detail},
                status_code=exc.status_code,
                headers={"Cache-Control": "no-store"},
            )
        return await call_next(request)

else:
    _local_hosts = {f'127.0.0.1:{port}' for port in (3000, 4173, 8000)}
    _local_origins = {'http://' + host for host in _local_hosts}

    @app.middleware("http")
    async def require_local_development(request, call_next):
        origin = request.headers.get('origin')
        if (not request.client or request.client.host != '127.0.0.1'
                or request.headers.get('host') not in _local_hosts
                or (origin is not None and origin not in _local_origins)
                or request.headers.get('sec-fetch-site') == 'cross-site'):
            return JSONResponse({'detail': 'Local development only'}, status_code=403)
        request.state.dev_user = DEV_USERNAME
        return await call_next(request)


# Include all service routers
for service in (auth, crud, crud_files, loader, search):
    app.include_router(service.router)


@app.exception_handler(duckdb.Error)
def db_error(request: Request, exc: duckdb.Error):
    detail = 'Database operation failed' if IIS_MODE else f'Database operation failed: {exc}'
    return JSONResponse(status_code=400, content={'detail': detail})


@app.get('/')
async def root(request: Request):
    """
    Serve the React application index.html at the root path.
    """
    static_path = get_static_files_path()
    if static_path:
        return FileResponse(static_path / 'index.html', headers={'Cache-Control': 'no-cache'})
    return {'message': 'Local API is running. Open http://127.0.0.1:3000/ for Vite.'}


def get_static_files_path():
    """Only serve build output. Source files are handled by Vite in development."""
    dist = _backend_dir.parent / 'frontend' / 'dist'
    return dist.resolve() if (dist / 'index.html').is_file() else None


# Mount static asset directories
frontend_path = get_static_files_path()
if frontend_path:
    for folder in ('assets', 'css', 'fonts', 'img'):
        folder_path = frontend_path / folder
        if folder_path.is_dir():
            app.mount(f'/{folder}', StaticFiles(directory=str(folder_path)), name=folder)
    print(f'Static asset directories mounted from: {frontend_path}')
elif IIS_MODE:
    print('Warning: Frontend build not found.')


@app.get('/api/{full_path:path}', include_in_schema=False)
async def api_redirect(request: Request, full_path: str):
    """
    Catch-all for API routes - these are handled by the service routers.
    This is just a fallback to ensure API routes are recognized.
    """
    raise HTTPException(status_code=404, detail='API endpoint not found')


@app.get('/{full_path:path}', include_in_schema=False)
async def serve_react_app(request: Request, full_path: str):
    """
    Serve the React application for any unmatched routes.
    This enables client-side routing for the SPA.
    """
    # API routes are handled by the FastAPI routers
    if full_path.startswith('api/'):
        raise HTTPException(status_code=404, detail='API endpoint not found')

    # Check for direct static file
    static_path = get_static_files_path()
    if static_path:
        if full_path:
            target_file = (static_path / full_path).resolve()
            if not target_file.is_relative_to(static_path):
                raise HTTPException(status_code=404, detail='Page not found')
            if target_file.is_file():
                return FileResponse(target_file)

        index_path = static_path / 'index.html'
        if index_path.is_file():
            return FileResponse(index_path, headers={'Cache-Control': 'no-cache'})

    raise HTTPException(status_code=404, detail='Page not found')


if __name__ == '__main__':
    raise SystemExit('Use the project dev.py locally or runtime.py serve on the IIS server.')
