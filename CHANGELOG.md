# Mashanet - Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Phase 2 - Backend Integration, Docker, and Search (2026-11-28)

#### Added

##### Backend
- **Hebrew Fuzzy Search Service** (`src/services/search.py`):
  - Implemented `normalize_hebrew()` for Hebrew text normalization
  - Implemented `hebrew_similarity()` for fuzzy string matching
  - Implemented `tokenize_hebrew()` for token-based searching
  - Implemented `search_in_table()` for per-table searches
  - Implemented `search_global()` for cross-table searching
  - Implemented `build_search_response()` with relevance ranking
  - Supports exact matches, partial matches, spelling mistakes
  - Handles Hebrew diacritics (Nikud) and final letters

- **Enhanced Auth Service** (`src/services/auth.py`):
  - Added `/api/auth/diagnostic` endpoint
  - Provides complete authentication and authorization diagnostics
  - Shows raw identity, normalized username, AD attributes
  - Displays roles, permissions, authorized screens
  - Supports development and production modes

- **Search Router** (`src/services/search.py`):
  - Added `/api/search` endpoint to main application
  - Supports Hebrew fuzzy search with relevance ranking

##### Frontend
- **Removed Legacy Directories**:
  - Deleted `frontend/backend/` (mock backend services)
  - Deleted `frontend/src/data/` (static data files)

##### Docker
- **Backend Dockerfile** (`backend/Dockerfile`):
  - Multi-stage build with Python 3.11-slim
  - Installs all dependencies from requirements.txt
  - Database initialization on startup
  - Health check endpoint

- **Frontend Dockerfile** (`frontend/Dockerfile`):
  - Multi-stage build with Node.js 20
  - Production build using Vite
  - Nginx web server for serving static files
  - Health check endpoint

- **Docker Compose** (`docker-compose.yml`):
  - Backend service (FastAPI)
  - Frontend service (Nginx)
  - Named volume for persistent data
  - Health checks and dependency ordering

- **Docker Configuration**:
  - `.env.docker.example` - Environment template
  - `frontend/nginx.conf` - Nginx proxy configuration
  - `backend/entrypoint.sh` - Database initialization script
  - `backend/.dockerignore` - Docker ignore rules
  - `frontend/.dockerignore` - Docker ignore rules

- **Requirements**:
  - Added `rapidfuzz` for fuzzy string matching

##### Documentation
- **README.md Updates**:
  - Added Docker deployment section
  - Added Docker Compose commands
  - Updated project structure
  - Added volume documentation
  - Updated API documentation

##### Database
- **Search Endpoint**:
  - Added `/api/search` endpoint for global Hebrew fuzzy search

### Added

#### Backend Changes
- **Expanded SCREEN_MAP** in `src/config.py` with 6 screen definitions:
  - `home` - Home screen with commander_message, domains, categories, updates, links
  - `torah` - Torah browser with documents, domains, subjects, document_types
  - `asmachta` - Asmachta manager with references, domains, subjects
  - `maarachot` - System versions with system_versions, domains, subjects
  - `bikoret` - Assessment board with assessments, units, documents
  - `tachkirim` - Tachkirim browser with assessments, units, documents, reviews
  - `hatmaa` - Instruction packs with documents, domains, subjects

- **Enhanced Auth Service** in `src/services/auth.py`:
  - Added `GET /api/auth/roles` - List all available roles
  - Added `GET /api/auth/me/full` - Complete user information with permissions
  - Improved `roles_for()` function for role lookups
  - Added `is_admin()` and `is_read_only()` helper functions

- **Enhanced Loader Service** in `src/services/loader.py`:
  - Added `/hatmaa` endpoint for instruction packs screen
  - Added `get_screen_data()` helper function for consistent screen loading
  - Improved lookups building for common reference tables

- **Added league_scores table** in `db/schema.sql`:
  - Supports league scores tracking for units
  - Fields: uuid, pkd, ugd, htv, unit, score_date, score

#### Frontend Changes
- **Replaced Mock Backend** in `src/api/axiosClient.js`:
  - Removed mock adapter with simulated backend
  - Implemented real HTTP client to FastAPI backend
  - Added proper error handling with axios interceptors
  - Implemented environment variable `VITE_API_BASE_URL` for backend configuration

- **Updated Frontend .env.example**:
  - Added `VITE_API_BASE_URL` configuration
  - Documented environment variables

#### Database Changes
- **Added seed data** in `db/seed_data.sql`:
  - Sample users (localadmin, readonlyuser)
  - Roles (admin, read_only)
  - Categories, subjects, domains
  - Document types
  - Commander message
  - Sample documents with domain/subject links
  - Updates feed items
  - Links (quick links)
  - References (asmachta records)
  - System versions
  - Units (organization structure)
  - Assessments
  - League scores
  - Contact information

- **Updated init_db.py**:
  - Added `--seed` flag to populate sample data
  - Properly handles database initialization and seeding

#### Documentation
- **Updated README.md**:
  - Complete backend and frontend setup instructions
  - Production deployment guide for IIS
  - Environment configuration documentation
  - API documentation
  - Troubleshooting guide
  - Project structure overview

- **Added INTEGRATION_MAP.md**:
  - Frontend to backend mapping
  - Backend endpoint details
  - Database table mappings
  - Environment configuration
  - Testing examples

- **Added API_CONTRACT.md**:
  - Complete API documentation
  - Authentication flow
  - Response formats
  - Error handling
  - Security considerations

- **Added INTEGRATION_PLAN.md**:
  - Project overview
  - Implementation tasks
  - Testing strategy
  - Deployment considerations

- **Added MEMORY.md**:
  - Project memory for Claude sessions

### Changed

- **Config.py**:
  - Added `league_scores` to TABLES tuple
  - Expanded SCREEN_MAP to support all frontend screens

### Fixed

- **Database Schema**:
  - Added missing `league_scores` table definition
  - All tables now have proper foreign key relationships

### Deprecated

- **Old Mock Services**:
  - Removed `src/BACKEND/screenService.js`
  - Removed `src/BACKEND/crudService.js`
  - Removed `src/BACKEND/fileService.js`

### Security

- **Authentication**:
  - Production mode requires IIS with Windows Authentication
  - `DEV_USERNAME` is not trusted in production
  - AD integration for production authentication

- **File Upload**:
  - Path traversal prevention
  - Extension validation
  - Files stored outside web root

### Testing

- **Backend**:
  - Python syntax verified
  - Configuration imports work correctly
  - All services have proper error handling

### Known Issues

1. **SSL Certificate Issues**: Some environments may have SSL certificate verification failures when installing Python packages. Workaround: Use `--trusted-host pypi.org --trusted-host files.pythonhosted.org` flags with pip.

2. **No Real Database File**: Development requires creating the database file. Run `python init_db.py --admin localadmin --seed` to initialize.

3. **AD Integration**: Active Directory integration requires proper configuration in production. Local development uses `DEV_USERNAME` instead.

## [0.1.0] - Initial Release

### Added
- Initial repository structure
- FastAPI backend with CRUD operations
- React/Vite frontend with custom routing
- DuckDB database with DDL files
- Mock backend services for frontend development
