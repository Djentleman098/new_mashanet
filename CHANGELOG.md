# Mashanet - Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased] - Simplified Windows Deployment

### Added

#### Deployment
- **deploy_local.bat** — Automated local deployment script
  - Builds React frontend into static files
  - Creates deployment directory with wheels for offline installation
  - Sets up Python virtual environment
  - Initializes DuckDB
  - Starts FastAPI serving both frontend and backend
  - Opens application in browser

- **deploy_iis.bat** — Automated IIS deployment script
  - Creates IIS-ready deployment package
  - Includes IIS web.config for reverse proxy
  - Sets up backend for IIS serving
  - Configures static file serving and /api proxy

- **IIS/web.config** — IIS reverse proxy configuration
  - Static file serving for React assets
  - SPA routing support
  - API proxy to FastAPI backend

#### Backend
- **Static File Serving** (main.py) — FastAPI now serves React frontend directly
  - Removes need for Nginx in production
  - Simplifies deployment architecture

#### Database
- **Search Endpoint** (`/api/search`) — Global Hebrew fuzzy search with relevance ranking

### Changed

- **Docker Removed** — No longer requires Docker or Docker Compose
- **Nginx Removed** — IIS serves static files directly
- **Deployment Simplified** — Single application, one deployment package
- **Environment Configuration** — Unified .env for both local and production

### Removed

- **Docker Files**:
  - docker-compose.yml
  - frontend/Dockerfile
  - backend/Dockerfile
  - .env.docker.example
  - frontend/nginx.conf
  - backend/entrypoint.sh

- **Old Scripts**:
  - build_release.bat
  - install.bat
  - start_local.bat
  - start_backend.bat
  - generate_wheels.bat

- **Duplicate Documentation**:
  - README_DEPLOYMENT.md (merged into README.md)
  - INTEGRATION_PLAN.md
  - INTEGRATION_MAP.md
  - API_CONTRACT.md

### Deployment Architecture

**Before**:
```
Docker + Nginx + FastAPI + Node.js (at runtime)
```

**After**:
```
IIS + FastAPI (with built-in static file serving)
```

### Prerequisites

- Python 3.11+
- Node.js 18+ (for build only - not required at runtime)
- IIS with URL Rewrite module (for production)
- Windows Server 2016+ or Windows 10+

### URLs

- **Local Development**: http://localhost:8000
- **Production (IIS)**: http://localhost

### Fixed

- **Frontend Serving** — FastAPI now serves compiled frontend at `/`
- **API Proxy** — IIS web.config properly routes `/api/*` to FastAPI
- **React Router** — Client-side routing works with browser refresh
- **Database Paths** — Correct relative paths for deployment
- **Environment Configuration** — Proper dev/prod separation

## [0.1.0] - Initial Release

### Added
- Initial repository structure
- FastAPI backend with CRUD operations
- React/Vite frontend with custom routing
- DuckDB database with DDL files
