from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, FileResponse, HTMLResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles
from fastapi.exceptions import HTTPException
import duckdb
import os
import sys
from pathlib import Path

# Add the parent directory to path so we can import from src
_backend_dir = Path(__file__).resolve().parent
if str(_backend_dir) not in sys.path:
    sys.path.insert(0, str(_backend_dir))

from src.services import auth, crud, crud_files, loader, search

app = FastAPI(title='משא"נט')

# Include all service routers
for service in (auth, crud, crud_files, loader, search):
    app.include_router(service.router)


@app.exception_handler(duckdb.Error)
def db_error(request: Request, exc: duckdb.Error):
    return JSONResponse(status_code=400, content={'detail': f'Database operation failed: {str(exc)}'})


@app.get('/')
async def root(request: Request):
    """
    Serve the React application index.html at the root path.
    """
    static_path = get_static_files_path()
    if static_path:
        index_path = static_path / 'index.html'
        if index_path.exists():
            return HTMLResponse(content=index_path.read_text(encoding='utf-8'))
    return {'message': 'ברוכים הבאים למשא"נט'}


def get_static_files_path():
    """
    Get the path to the built frontend static files.
    Tries multiple locations relative to the project structure.
    """
    backend_dir = Path(__file__).resolve().parent
    project_root = backend_dir.parent
    possible_paths = [
        project_root / 'frontend' / 'dist',
        project_root / 'frontend',
    ]
    for path in possible_paths:
        if (path / 'index.html').is_file():
            return path.resolve()
    return None


def get_frontend_directory():
    """
    Get the frontend directory path (for static files).
    In production, this is the compiled frontend.
    """
    static_path = get_static_files_path()
    if static_path:
        return str(static_path)
    return None


# Mount static asset directories
frontend_path = get_static_files_path()
if frontend_path:
    for folder in ('assets', 'css', 'fonts', 'img'):
        folder_path = frontend_path / folder
        if folder_path.is_dir():
            app.mount(f'/{folder}', StaticFiles(directory=str(folder_path)), name=folder)
    print(f'Static asset directories mounted from: {frontend_path}')
else:
    print('Warning: Frontend directory not found.')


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
            target_file = static_path / full_path
            if target_file.is_file():
                return FileResponse(target_file)

        index_path = static_path / 'index.html'
        if index_path.is_file():
            return HTMLResponse(content=index_path.read_text(encoding='utf-8'))

    raise HTTPException(status_code=404, detail='Page not found')


# CORS middleware - must be added AFTER all route definitions
# This allows the React frontend to communicate with the backend API
# In development, allows all origins (typically localhost:3000)
# In production with IIS, restrict to the IIS site origin
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins for development
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


if __name__ == '__main__':
    import uvicorn
    uvicorn.run(app, host='127.0.0.1', port=8000)
