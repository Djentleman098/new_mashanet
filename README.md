# משאנט — מארז תורתי והנחיות עבודה לסגל משא"ן

מערכת מתקדמת לניהול תורא חילית, אסמכתאות, מערכות וتحקירים ליח"ן משאבי האנוש.

## Quick Start

### Prerequisites

- Python 3.11+ (for backend)
- Node.js 18+ (for build only - not required at runtime)
- Windows Server 2016+ or Windows 10+

### Local Development

```powershell
# Run the local deployment script
deploy_local.bat
```

This will:
1. Build the React frontend into static files
2. Create `deployment_local/` with the compiled frontend
3. Set up Python virtual environment in `deployment_local/venv/`
4. Install all dependencies (from wheels if available)
5. Initialize DuckDB (or use existing database)
6. Copy the FastAPI backend

**To start the application:**
```powershell
cd deployment_local
.\venv\Scripts\activate
python main.py
```

**Application URL**: http://localhost:8000

### Production (IIS)

```powershell
# Run the IIS deployment script
deploy_iis.bat
```

This will:
1. Build the React frontend
2. Create `deployment_iis/` with the compiled frontend and backend
3. Set up Python virtual environment in `deployment_iis/venv/`
4. Initialize DuckDB
5. Copy IIS web.config for reverse proxy

**To deploy to Windows Server:**
1. Copy the entire `deployment_iis/` directory to the server
2. Configure IIS (see `deployment_iis/README.md` on the server)
3. Run `start_backend.bat` to start the FastAPI backend
4. Visit http://localhost

## Project Structure

```
new_mashanet/
├── backend/
│   ├── main.py                  # FastAPI entry point
│   ├── init_db.py               # Database initialization
│   ├── .env                     # Environment variables
│   └── src/
│       ├── config.py            # Configuration
│       ├── db/
│       │   ├── database.py      # DuckDB connection
│       │   └── __init__.py
│       └── services/
│           ├── auth.py          # Authentication
│           ├── search.py        # Hebrew fuzzy search
│           ├── crud.py          # CRUD operations
│           ├── crud_files.py    # File management
│           ├── loader.py        # Screen data loader
│           └── __init__.py
├── frontend/
│   ├── package.json
│   ├── src/
│   │   ├── pages/               # Page components
│   │   ├── components/          # Reusable components
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── dist/                    # Built frontend (generated)
├── db/
│   ├── schema.sql               # Database schema
│   ├── seed_data.sql            # Development seed data
│   └── files/                   # File storage
├── IIS/
│   └── web.config               # IIS reverse proxy configuration
├── deploy_local.bat             # Local deployment script
├── deploy_iis.bat               # IIS deployment script
├── README.md
└── ...
```

## Deployment Scripts

### deploy_local.bat

Creates a complete local deployment at `deployment_local/`:

- Builds React frontend into static files
- Copies compiled frontend to `deployment_local/frontend/`
- Copies backend source to `deployment_local/backend/`
- Sets up Python virtual environment at `deployment_local/venv/`
- Installs dependencies (from local wheels or PyPI)
- Copies database schema
- Preserves existing database and uploaded files
- Creates IIS web.config

**Use for:** Local development and testing

### deploy_iis.bat

Creates a complete IIS deployment at `deployment_iis/`:

- Builds React frontend into static files
- Copies compiled frontend to `deployment_iis/frontend/`
- Copies backend source to `deployment_iis/backend/`
- Sets up Python virtual environment at `deployment_iis/venv/`
- Installs dependencies
- Initializes DuckDB
- Creates IIS web.config for reverse proxy
- Creates startup scripts (`start_backend.bat`, `install.bat`)

**Use for:** Production deployment to Windows Server via IIS

## Environment Configuration

### Backend (.env)

```env
# Development mode (local only)
DEV_USERNAME=admin

# Production mode (remove DEV_USERNAME - IIS handles auth)
# AD_SERVER=ldaps://your-ad-server.example.com
# AD_DOMAIN=EXAMPLE
# AD_SERVICE_USER=service-account
# AD_SERVICE_PASSWORD=******
# AD_SEARCH_BASE=OU=Users,DC=example,DC=com

# Database paths
DB_PATH=./db/mashanet.duckdb
FILES_PATH=./db/files
```

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/` | GET | Application root (serves React frontend) |
| `/api/auth/me` | GET | Get current user info |
| `/api/auth/roles` | GET | List available roles |
| `/api/auth/diagnostic` | GET | Authentication diagnostics |
| `/api/loader/{screen_id}` | GET | Load screen data |
| `/api/search?q={term}` | GET | Hebrew fuzzy search |
| `/api/crud/{table}` | GET | List records |
| `/api/crud/{table}` | POST | Create record |
| `/api/crud/{table}/{uuid}` | PATCH | Update record |
| `/api/crud_files` | POST | Upload file |
| `/api/crud_files/{uuid}` | GET | Download file |

## Database

The application uses DuckDB for database storage.

- **Default Location**: `db/mashanet.duckdb`
- **File Storage**: `db/files/`
- **Schema**: `db/schema.sql`
- **Seed Data**: `db/seed_data.sql`

### Database Preservation

- **Local deployment**: Preserves existing `db/mashanet.duckdb` and `db/files/`
- **IIS deployment**: Preserves existing production database and files
- Schema updates do NOT modify existing databases
- Database changes must be managed explicitly

## Development

### Manual Setup

```powershell
# Backend
cd backend
python -m venv venv
.\venv\Scripts\activate
pip install fastapi uvicorn duckdb python-dotenv python-multipart rapidfuzz
python init_db.py --admin admin
python main.py

# Frontend (build only)
cd frontend
npm install
npm run build
```

### Offline Deployment

For fully offline deployment:
1. Run `generate_wheels.bat` to create Python wheels
2. Copy the `wheels/` directory to the target machine
3. Run `deploy_local.bat` or `deploy_iis.bat`
4. Node.js is only required for build, not runtime

## Troubleshooting

### Backend won't start
- Check Python version (3.11+)
- Verify virtual environment activated
- Check `.env` configuration
- Check if port 8000 is already in use

### Frontend not accessible
- Verify `frontend/dist/index.html` exists in deployment
- Check FastAPI is serving the frontend at `/`
- Verify browser console for errors

### Database errors
- Check `db/mashanet.duckdb` exists and is writable
- Run `python init_db.py --seed` to populate data
- Do NOT delete existing database in production

### IIS 404 errors
- Ensure URL Rewrite module is installed
- Verify `web.config` is in website root
- Check that backend is running on port 8000

## Security

- Production uses IIS Windows Authentication
- AD integration for user lookup via LDAP
- File uploads validated and stored outside web root
- Path traversal prevention implemented
- Never commit `.env` files with secrets

## License

Internal use only - Ministry of Defense project.
