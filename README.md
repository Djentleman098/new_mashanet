# משאנט — מארז תורתי והנחיות עבודה לסגל משא"ן

מערכת מתקדמת לניהול תורא חילית, אסמכתאות, מערכות וتحקירים ליח"ן משאבי האנוש.

## אפיון sistema

- **Frontend**: React/Vite SPA with custom routing and component architecture
- **Backend**: Python FastAPI with DuckDB database
- **Authentication**: Windows SSO via IIS with AD integration
- **File Storage**: Local filesystem or UNC path for production

## Quick Start (Local Development)

### Prerequisites

- Python 3.10+
- Node.js 18+ (for React frontend)
- Windows Server or Windows 10/11 (for local development)

## Docker Deployment (Recommended)

The application can be run using Docker Compose for a complete, containerized environment.

### Prerequisites

- Docker Desktop (Windows/Mac) or Docker Engine (Linux)
- Docker Compose plugin

### Docker Setup

1. **Copy environment template**
   ```powershell
   Copy-Item .env.docker.example .env
   ```

2. **Edit `.env` file**:
   - Set `DEV_USERNAME` for local development mode
   - Configure AD settings for production

3. **Build and start containers**
   ```powershell
   docker compose up --build
   ```

4. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:8000/api
   - API docs: http://localhost:8000/docs

### Docker Compose Commands

```powershell
# Start containers
docker compose up -d

# Stop containers
docker compose down

# Stop and remove volumes (database and files)
docker compose down -v

# View logs
docker compose logs -f

# Rebuild and restart
docker compose up --build

# Execute command in running container
docker compose exec backend python init_db.py --seed
```

### Docker Volumes

- `backend_data` - Persistent database and file storage
  - Database: `/app/data/mashanet.duckdb`
  - Files: `/app/data/files/`

### Backend Setup

```powershell
# Navigate to backend directory
cd backend

# Create virtual environment
py -3 -m venv venv

# Activate virtual environment
.\venv\Scripts\activate

# Install dependencies
python -m pip install -r requirements.txt

# Copy environment template
Copy-Item .env.example .env

# Edit .env and configure:
# - DEV_USERNAME=localadmin (for local dev only)
# - AD_SERVER, AD_DOMAIN, etc. (for production)

# Initialize database
python init_db.py --admin localadmin

# Start backend server
python main.py
# Backend runs on http://127.0.0.1:8000
# API docs at http://127.0.0.1:8000/docs
```

### Frontend Setup

```powershell
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Copy environment template
Copy-Item .env.example .env

# Edit .env and set API base URL:
# VITE_API_BASE_URL=http://localhost:8000/api

# Start development server
npm run dev
# Frontend runs on http://localhost:3000
```

### Start Both (Single Command)

```powershell
# Terminal 1: Backend
cd backend
.\venv\Scripts\activate
python init_db.py --admin localadmin --seed
python main.py

# Terminal 2: Frontend
cd frontend
npm run dev
```

## Development Database

The application uses DuckDB for database storage.

### Default Database Location
- **Development**: `db/mashanet.duckdb`
- **Files Storage**: `db/files/`

### Seed Data
Run with `--seed` flag to populate sample data:
```powershell
python init_db.py --admin localadmin --seed
```

Seed data includes:
- Sample users (localadmin, readonlyuser)
- Roles (admin, read_only)
- Categories, subjects, domains
- Commander message
- Sample documents
- Updates feed
- Links
- References (אסמכתאות)
- System versions
- Units (organization chart)
- Assessments and league scores

## Production Deployment

### Prerequisites
- Windows Server 2019+
- IIS with Windows Authentication
- Python 3.10+ with virtual environment
- Network share for file storage (UNC path)

### IIS Configuration

1. **Windows Authentication**
   - Enable Windows Authentication
   - Disable Anonymous Authentication
   - Configure provider to NTLM or Kerberos

2. **Reverse Proxy (ARR)**
   - Install Application Request Routing
   - Configure rule to proxy `/api` to backend:8000
   - Preserve X-Forwarded-For header
   - **IMPORTANT**: Backend must not be externally accessible

3. **Static Files**
   - Serve `frontend/dist/` as root
   - Proxy `/api` to FastAPI backend

### Backend Configuration (.env)

```env
# Remove DEV_USERNAME in production!
# DEV_USERNAME=

# Active Directory (required for production)
AD_SERVER=ldaps://ad.company.com
AD_DOMAIN=COMPANY
AD_SERVICE_USER=sso_service_account
AD_SERVICE_PASSWORD=******
AD_SEARCH_BASE=OU=Users,DC=company,DC=com

# Database (local or network)
DB_PATH=C:\inetpub\mashanet\mashanet.duckdb

# Files (network share recommended)
FILES_PATH=\\fileserver\mashanet_files
```

### Production Database Initialization

```powershell
# Initialize without admin (SSO will handle auth)
python init_db.py

# Do NOT run with --admin in production
```

### File Storage Security

- Files stored outside web root
- UNC paths for network sharing
- Path traversal prevention implemented
- File extensions validated on upload

## API Documentation

### Endpoints

#### Authentication
- `GET /api/auth/me` - Get current user info
- `GET /api/auth/roles` - List available roles
- `GET /api/auth/me/full` - Complete user information

#### Screen Loading
- `GET /api/loader/{screen_id}` - Load screen data
- `GET /api/loader/home` - Home screen
- `GET /api/loader/torah` - Torah screen
- `GET /api/loader/asmachta` - Asmachta screen
- `GET /api/loader/maarachot` - Maarachot screen
- `GET /api/loader/bikoret` - Bikoret screen
- `GET /api/loader/tachkirim` - Tachkirim screen

#### Search
- `GET /api/search?q={term}` - Global Hebrew fuzzy search
  - `q` - Search query (required)
  - `limit` - Maximum results (default: 50)
  - Returns: `query`, `count`, `limit`, `results` with relevance scores

#### CRUD Operations
- `GET /api/crud/{table}` - List records
- `GET /api/crud/{table}/{uuid}` - Get record
- `POST /api/crud/{table}` - Create record
- `PATCH /api/crud/{table}/{uuid}` - Update record
- `DELETE /api/crud/{table}/{uuid}` - Delete record (soft)

#### File Management
- `GET /api/crud_files/{uuid}` - Download file
- `POST /api/crud_files` - Upload file
- `PATCH /api/crud_files/{uuid}` - Update metadata
- `DELETE /api/crud_files/{uuid}` - Delete file

### Authentication Flow

1. **Development Mode**: `DEV_USERNAME` in `.env` sets authenticated user
2. **Production Mode**: IIS Windows Authentication + AD lookup
3. **User info** retrieved from AD via LDAP
4. **Roles** checked against `auth` table

### Permissions

| Role | Permissions |
|------|-------------|
| admin | Full access to all endpoints |
| read_only | Read-only access (except auth/role/visits) |

## Project Structure

```
new_mashanet/
├── backend/
│   ├── main.py                  # FastAPI entry point
│   ├── init_db.py               # Database initialization
│   ├── requirements.txt         # Python dependencies
│   ├── .env.example            # Environment template
│   ├── .env                    # Environment variables (local)
│   ├── .dockerignore           # Docker ignore rules
│   ├── Dockerfile              # Backend Docker image
│   └── src/
│       ├── config.py           # Configuration
│       ├── db/
│       │   ├── database.py     # DuckDB connection
│       │   └── __init__.py
│       └── services/
│           ├── auth.py         # Authentication
│           ├── search.py       # Hebrew fuzzy search
│           ├── crud.py         # CRUD operations
│           ├── crud_files.py   # File management
│           ├── loader.py       # Screen loader
│           └── __init__.py
├── frontend/
│   ├── package.json
│   ├── .env.example
│   ├── .env                    # Environment variables (local)
│   ├── .dockerignore           # Docker ignore rules
│   ├── Dockerfile              # Frontend Docker image
│   ├── nginx.conf              # Nginx configuration
│   ├── src/
│   │   ├── api/                # API clients
│   │   │   └── axiosClient.js
│   │   ├── pages/              # Page components
│   │   ├── components/         # Reusable components
│   │   ├── utils/              # Helper functions
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── public/                 # Static assets
├── db/
│   ├── schema.sql              # Database schema
│   ├── seed_data.sql           # Development seed data
│   ├── files/                  # File storage
│   └── migrations/             # Database migrations
├── docker-compose.yml          # Docker Compose configuration
├── .env.docker.example         # Docker environment template
└── README.md
```

## Environment Variables

### Backend (.env)
| Variable | Required | Description |
|----------|----------|-------------|
| DEV_USERNAME | No | Local dev username |
| AD_SERVER | Yes (prod) | LDAP server URL |
| AD_DOMAIN | Yes (prod) | AD domain name |
| AD_SERVICE_USER | Yes (prod) | Service account |
| AD_SERVICE_PASSWORD | Yes (prod) | Service password |
| AD_SEARCH_BASE | Yes (prod) | LDAP search base |
| DB_PATH | No | Database file path |
| FILES_PATH | No | Files storage path |

### Frontend (.env)
| Variable | Required | Description |
|----------|----------|-------------|
| VITE_API_BASE_URL | Yes | Backend API URL |

## Database Schema

See `db/schema.sql` for complete schema.

### Key Tables
| Table | Purpose |
|-------|---------|
| auth | User authentication and roles |
| role | Role definitions |
| documents | Torah documents and files |
| commander_message | Commander messages |
| references | Asmachta (instructions) |
| system_versions | System version history |
| units | Organization structure |
| assessments | Assessments and ratings |
| updates | Updates feed |
| domains, subjects | Categorization |
| links | Quick links |
| contact | Contact information |

## Troubleshooting

### Backend won't start
- Check Python version (3.10+)
- Verify virtual environment activated
- Check `.env` configuration

### Frontend can't connect to backend
- Verify `VITE_API_BASE_URL` in `.env`
- Ensure backend is running on configured port
- Check CORS if not using IIS proxy

### Database errors
- Delete `db/mashanet.duckdb` and reinitialize
- Run `python init_db.py --seed` to populate data

### AD connection fails
- Verify AD_SERVER format: `ldaps://server.domain.com`
- Check service account credentials
- Ensure network connectivity to AD server

## Development Notes

- Never commit `.env` files with secrets
- Use `.env.example` as template
- Database schema changes require migration scripts
- Test with `--seed` data before production

## License

Internal use only - Ministry of Defense project.
