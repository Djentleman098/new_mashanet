# משאנט - Implementation Plan

## Project Overview

This document outlines the implementation plan for integrating the React/Vite frontend with the FastAPI/Python backend.

---

## 1. Current State Analysis

### Frontend (React/Vite)
- **Location**: `frontend/`
- **Key Components**:
  - `src/api/axiosClient.js` - Mock backend adapter with simulated services
  - `src/data/portalData.js` - Mock data for Torah, Asmachta, Updates, etc.
  - `src/utils/textSearch.js` - Fuzzy Hebrew/English search utility
  - `src/utils/fileActions.js` - Document download utilities
  - `src/components/` - 20+ components for various screens
  - `src/pages/` - 12 page components (Home, Torah, Asmachta, etc.)

### Backend (FastAPI/Python)
- **Location**: `backend/`
- **Services**:
  - `auth.py` - SSO authentication with AD fallback, DEV_USERNAME mode
  - `crud.py` - Generic CRUD operations with table/field validation
  - `crud_files.py` - File upload/download with path traversal prevention
  - `loader.py` - Screen data loader (needs SCREEN_MAP expansion)
- **Database**: DuckDB with schema in `db/schema.sql`
- **Config**: `src/config.py` - Environment-based configuration

### Database Schema
- 24 tables including: visits, role, auth, links, categories, subjects, updates, contact, commander_message, domains, document_types, documents, document_subject, document_domain, references, reference_subject, reference_domain, system_versions, system_version_subject, system_version_document, units, assessments, reviews
- UUID primary keys with soft delete (deleted_at column)

---

## 2. Backend Implementation Status

### Auth Service (`/api/auth`)
| Endpoint | Status | Notes |
|----------|--------|-------|
| `GET /auth/me` | ✅ Complete | Returns user info from AD or DEV_USERNAME |
| `GET /auth/roles` | ❌ Missing | Needs implementation |

### Loader Service (`/api/loader`)
| Screen ID | Status | Tables Required |
|-----------|--------|-----------------|
| `screen_home` | ⚠️ Partial | commander_message, domains, categories |
| `screen_torah` | ❌ Missing | documents, domains, subjects, document_types |
| `screen_asmachta` | ❌ Missing | references, domains, subjects, reference_types |
| `screen_maarachot` | ❌ Missing | system_versions, domains, subjects |
| `screen_bikoret` | ❌ Missing | assessments, units, documents |
| `screen_tachkirim` | ❌ Missing | assessments, units, documents |
| Other screens | ❌ Missing | N/A |

### CRUD Service (`/api/crud`)
| Endpoint | Status | Notes |
|----------|--------|-------|
| `GET /crud/{table}` | ✅ Complete | List with filters |
| `POST /crud/{table}` | ✅ Complete | Create record |
| `PATCH /crud/{table}/{uuid}` | ✅ Complete | Update record |
| `DELETE /crud/{table}/{uuid}` | ✅ Complete | Soft delete |
| `POST /crud/{table}/sync` | ⚠️ Partial | Relations sync stub |

### Files Service (`/api/crud_files`)
| Endpoint | Status | Notes |
|----------|--------|-------|
| `GET /crud_files/{uuid}` | ✅ Complete | Download/preview |
| `POST /crud_files` | ✅ Complete | Upload with metadata |
| `PATCH /crud_files/{uuid}` | ✅ Complete | Update metadata |
| `DELETE /crud_files/{uuid}` | ✅ Complete | Soft delete |

---

## 3. Frontend to Backend Mapping

### Screen Integration Matrix

| Frontend Screen | Backend Loader | API Calls |
|-----------------|----------------|-----------|
| HomePage | `screen_home` | auth/me, loader/screen_home |
| TorahPage | `screen_torah` | loader/screen_torah |
| AsmachtaPage | `screen_asmachta` | loader/screen_asmachta |
| MaarachotPage | `screen_maarachot` + `screen_asmachta` | loader/screen_maarachot, loader/screen_asmachta |
| BikoretPage | `screen_bikoret` | loader/screen_bikoret |
| TachkirimPage | `screen_tachkirim` | loader/screen_tachkirim |
| KoadPage | Direct CRUD | crud/commander_message |
| HatmaaPage | `screen_torah` | loader/screen_torah |
| MoreshetPage | Direct | Direct API |
| TacharutPage | `screen_bikoret` | loader/screen_bikoret |
| ContactPage | Direct | Direct API |
| AdminPage | Multiple loaders | Multiple loader calls |

---

## 4. Implementation Tasks

### Phase 1: Backend Completeness (Priority: High)
1. Expand SCREEN_MAP in `config.py` with all screen definitions
2. Implement missing loader endpoints for each screen
3. Add `GET /auth/roles` endpoint
4. Implement relations sync endpoint for many-to-many relationships

### Phase 2: Frontend API Integration (Priority: High)
1. Update `axiosClient.js` to use real backend (remove mock adapter)
2. Add environment variable for API base URL
3. Implement real auth flow with SSO
4. Update all screens to use loader endpoints

### Phase 3: Database & Data (Priority: High)
1. Verify database initialization works
2. Create development seed data for all screens
3. Populate lookup tables (categories, subjects, domains)
4. Test CRUD operations on each table

### Phase 4: File Management (Priority: Medium)
1. Verify file upload/download flows
2. Test preview generation for supported formats
3. Ensure path traversal prevention works
4. Document file storage location configuration

### Phase 5: UI Refinement (Priority: Medium)
1. Apply visual refinements per UI Slop removal guidelines
2. Ensure consistent spacing and typography
3. Verify RTL behavior
4. Test responsive design

---

## 5. Configuration Requirements

### Backend `.env` Variables
```env
# Development (local only)
DEV_USERNAME=localadmin

# Active Directory (production)
AD_SERVER=ldaps://ad.example.com
AD_DOMAIN=EXAMPLE
AD_SERVICE_USER=sso_service_account
AD_SERVICE_PASSWORD=******
AD_SEARCH_BASE=OU=Users,DC=example,DC=com

# Database and Files
DB_PATH=C:/path/to/mashanet.duckdb
FILES_PATH=C:/path/to/files
```

### Frontend `.env` Variables
```env
VITE_API_BASE_URL=http://localhost:8000/api
```

---

## 6. Testing Strategy

1. **Backend Tests**: Test each endpoint with pytest
2. **Frontend Tests**: Integration tests with React Testing Library
3. **E2E Tests**: Playwright tests for critical workflows
4. **Database Tests**: Verify schema compatibility
5. **Auth Tests**: Test AD integration and fallback

---

## 7. Deployment Considerations

### Windows Server + IIS
- IIS configured for Windows Authentication
- ARR reverse proxy to FastAPI (port 8000)
- Static files served from `frontend/dist`
- DuckDB files stored on network share
- UNC paths for FILES_PATH configuration

---

## 8. Migration Checklist

- [ ] Expand SCREEN_MAP with all 12 screen definitions
- [ ] Implement all loader endpoints
- [ ] Add roles endpoint to auth service
- [ ] Update frontend axiosClient to use real backend
- [ ] Create environment variable configuration
- [ ] Generate development seed data
- [ ] Test all CRUD operations
- [ ] Verify file upload/download
- [ ] Test authentication flow
- [ ] Run E2E tests
- [ ] Apply UI refinements
- [ ] Update documentation
