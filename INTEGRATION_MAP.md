# Mashanet - Frontend to Backend Integration Map

## Overview

This document provides a comprehensive mapping between frontend screens, backend endpoints, and database tables.

---

## Frontend Screens → Backend Loaders

| Frontend Screen | Backend Endpoint | Loader Screen ID | Tables Loaded |
|-----------------|------------------|------------------|---------------|
| HomePage | `GET /api/loader/home` | `screen_home` | commander_message, domains, categories, updates, links |
| TorahPage | `GET /api/loader/torah` | `screen_torah` | documents, domains, subjects, document_types, categories, references |
| AsmachtaPage | `GET /api/loader/asmachta` | `screen_asmachta` | references, domains, subjects, reference_types, links |
| MaarachotPage | `GET /api/loader/maarachot` | `screen_maarachot` | system_versions, domains, subjects, documents |
| BikoretPage | `GET /api/loader/bikoret` | `screen_bikoret` | assessments, units, documents, categories |
| TachkirimPage | `GET /api/loader/tachkirim` | `screen_tachkirim` | assessments, units, documents, reviews |
| KoadPage | `GET /api/crud/commander_message` | N/A | commander_message (direct CRUD) |
| HatmaaPage | `GET /api/loader/torah` | `screen_torah` | Same as TorahPage |
| MoreshetPage | `GET /api/loader/home` | `screen_home` | Uses commander_message for content |
| TacharutPage | `GET /api/loader/bikoret` | `screen_bikoret` | Same as BikoretPage |
| ContactPage | Direct API | N/A | contact, links (direct) |
| AdminPage | Multiple loaders | Multiple | Various tables for management |

---

## Backend Endpoint Details

### Auth Service (`/api/auth`)

| Endpoint | Method | Description | Access |
|----------|--------|-------------|--------|
| `/api/auth/me` | GET | Get current user info | Authenticated |
| `/api/auth/roles` | GET | List all roles | Authenticated |
| `/api/auth/me/full` | GET | Full user info with permissions | Authenticated |
| `/api/auth/diagnostic` | GET | Auth/authorization diagnostics | Authenticated |

**Authentication Flow:**
1. **Development**: `DEV_USERNAME` from `.env` sets authenticated user
2. **Production**: IIS Windows Authentication → `remote-user` header → AD lookup

**Permission Verification:**
- `admin` role: Full access
- `read_only` role: Read-only (except auth/role/visits)

---

### Loader Service (`/api/loader`)

All endpoints return:
```json
{
  "screen": "screen_name",
  "user": "username",
  "data": { /* raw table data */ },
  "lookups": { /* derived lookup objects */ }
}
```

| Endpoint | Method | Description | Lookups Returned |
|----------|--------|-------------|------------------|
| `/api/loader/{screen_id}` | GET | Generic screen loader | Dynamic based on screen |
| `/api/loader/home` | GET | Home screen | categories, domains |
| `/api/loader/torah` | GET | Torah browser | categories, domains, document_types, subjects |
| `/api/loader/asmachta` | GET | Asmachta manager | reference_types, domains, subjects |
| `/api/loader/maarachot` | GET | System versions | domains, subjects |
| `/api/loader/bikoret` | GET | Assessment board | categories, units |
| `/api/loader/tachkirim` | GET | Tachkirim browser | units |

---

### CRUD Service (`/api/crud`)

| Endpoint | Method | Description | Access |
|----------|--------|-------------|--------|
| `/api/crud/{table}` | GET | List all records | Authenticated |
| `/api/crud/{table}/{uuid}` | GET | Get record by UUID | Authenticated |
| `/api/crud/{table}` | POST | Create new record | Authenticated |
| `/api/crud/{table}/{uuid}` | PATCH | Update record | Authenticated |
| `/api/crud/{table}/{uuid}` | DELETE | Soft delete record | Authenticated |
| `/api/crud/{table}/sync` | POST | Sync many-to-many relations | Authenticated |

**Supported Tables:**
- visits, role, auth, links, categories, subjects
- updates, contact, commander_message, domains
- document_types, documents, document_subject, document_domain
- reference_types, references, reference_subject, reference_domain
- system_versions, system_version_subject, system_version_document
- units, assessments, reviews, league_scores

---

### Files Service (`/api/crud_files`)

| Endpoint | Method | Description | Access |
|----------|--------|-------------|--------|
| `/api/crud_files/{uuid}` | GET | Download/preview file | Authenticated |
| `/api/crud_files` | POST | Upload file | Authenticated |
| `/api/crud_files/{uuid}` | PATCH | Update file metadata | Authenticated |
| `/api/crud_files/{uuid}` | DELETE | Soft delete file | Authenticated |

**File Storage:**
- **Development**: `db/files/`
- **Production**: Configured via `FILES_PATH` (local or UNC)

**Preview Formats**: PDF, PNG, JPG, JPEG, WebP

---

### Search Service (`/api/search`)

| Endpoint | Method | Description | Access |
|----------|--------|-------------|--------|
| `/api/search?q={term}` | GET | Global Hebrew fuzzy search | Authenticated |

**Search Features:**
- Exact matches
- Partial matches
- Spelling mistakes (Levenshtein distance)
- Missing/extra characters
- Different word ordering
- Hebrew punctuation normalization
- Hebrew diacritics (Nikud) removal
- Final letters normalization (ך→כ, ם→מ, etc.)
- Hebrew prefixes handling (ב, כ, ל, מ, ש, ו, א, ת)
- Relevance ranking by match quality

**Response Format:**
```json
{
  "query": "הערכות מצב",
  "count": 5,
  "limit": 50,
  "results": [
    {
      "uuid": "...",
      "title": "הערכות מצב",
      "description": "...",
      "entity": "ביקורת כשירות",
      "badge": "Assessments",
      "view": "tacharut",
      "score": 100.0,
      "reasons": ["התאמת כותרת", "התאם תיאור"]
    }
  ]
}
```

---

## Database Table Mapping

### Authentication & Authorization

| Frontend Use | Backend Table | Columns |
|--------------|---------------|---------|
| User identification | `auth` | uuid, username, role_uuid |
| Role definitions | `role` | uuid, role |
| User tracking | `visits` | uuid, username |

### Content & Documents

| Frontend Use | Backend Table | Columns |
|--------------|---------------|---------|
| Torah documents | `documents` | uuid, title, technical_title, description, file_path, document_type_uuid, domain/subject links |
| Document types | `document_types` | uuid, title, category_uuid |
| Categories | `categories` | uuid, title, group_title |
| Subjects (topics) | `subjects` | uuid, title, group_title |
| Domains (content areas) | `domains` | uuid, title |

### Commander Content

| Frontend Use | Backend Table | Columns |
|--------------|---------------|---------|
| Commander messages | `commander_message` | uuid, title, description, author, letter_date, quote |

### Asmachta (Instructions)

| Frontend Use | Backend Table | Columns |
|--------------|---------------|---------|
| Asmachta records | `references` | uuid, reference_type_uuid, start_date, end_date, title, description |
| Reference types | `reference_types` | uuid, title |
| Domain/Subject links | `reference_domain`, `reference_subject` | uuid, reference_uuid, domain/subject_uuid |

### System Management

| Frontend Use | Backend Table | Columns |
|--------------|---------------|---------|
| System versions | `system_versions` | uuid, title, description, version_date |
| Version links | `system_version_document` | uuid, system_version_uuid, document_uuid |
| Units (organization) | `units` | uuid, pkd, ugd, htv, unit |
| Assessments | `assessments` | uuid, unit_uuid, title, description |
| League scores | `league_scores` | uuid, pkd, ugd, htv, unit, score_date, score |

### Communication

| Frontend Use | Backend Table | Columns |
|--------------|---------------|---------|
| Updates feed | `updates` | uuid, title, description, category_uuid, active_from, active_until |
| Contact info | `contact` | uuid, title, description, phone_number, email |
| Quick links | `links` | uuid, title, link, description |

---

## Frontend Component API Usage

### Components Using Loader Service

| Component | Endpoint | Use Case |
|-----------|----------|----------|
| UpdatesFeedWidget | `/api/loader/home` | Home screen updates |
| TorahBrowser | `/api/loader/torah` | Document browser with filters |
| AsmachtaManager | `/api/loader/asmachta` | Asmachta list with filters |
| SystemVersionsList | `/api/loader/maarachot` | System version history |
| IncidentsPanel | `/api/loader/asmachta` | Asmachta incidents list |
| TachkirimBrowser | `/api/loader/tachkirim` | Tachkirim list |
| LibraryScreen | `/api/loader/torah` | Generic document browser |

### Components Using Direct CRUD

| Component | Table | Operations |
|-----------|-------|------------|
| GenericTableManager | Multiple | CRUD on admin tables |
| CommanderMessageCard | `commander_message` | Read |
| ContactDirectory | `contact` | Read |
| QuickLinksWidget | `links` | Read |

### Components Using File Service

| Component | Operation | Notes |
|-----------|-----------|-------|
| GenericTableManager | Upload/Download | File fields in forms |
| PdfPreviewModal | Download | Preview support |
| DocumentModal | Download | Document access |

---

## Many-to-Many Relationship Resolution

### Documents ↔ Domains

| Junction Table | Parent | Child |
|----------------|--------|-------|
| `document_domain` | documents | domains |

### Documents ↔ Subjects

| Junction Table | Parent | Child |
|----------------|--------|-------|
| `document_subject` | documents | subjects |

### Asmachta ↔ Domains

| Junction Table | Parent | Child |
|----------------|--------|-------|
| `reference_domain` | references | domains |

### Asmachta ↔ Subjects

| Junction Table | Parent | Child |
|----------------|--------|-------|
| `reference_subject` | references | subjects |

### System Version ↔ Documents

| Junction Table | Parent | Child |
|----------------|--------|-------|
| `system_version_document` | system_versions | documents |

---

## Docker Environment

### Services

| Service | Port | Description |
|---------|------|-------------|
| backend | 8000 | FastAPI backend |
| frontend | 3000 | Nginx + React frontend |

### Volumes

| Name | Host Path | Container Path | Purpose |
|------|-----------|----------------|---------|
| backend_data | `./db` | `/app/data` | Database and file storage |

### Docker Commands

```bash
# Build and start all services
docker compose up --build

# Start services
docker compose up -d

# Stop services
docker compose down

# Stop and remove volumes
docker compose down -v

# View logs
docker compose logs -f

# Execute command in backend
docker compose exec backend python init_db.py --seed
```

### Frontend Components Using Loader Service

| Component | Endpoint | Use Case |
|-----------|----------|----------|
| UpdatesFeedWidget | `/api/loader/home` | Home screen updates |
| TorahBrowser | `/api/loader/torah` | Document browser with filters |
| AsmachtaManager | `/api/loader/asmachta` | Asmachta list with filters |
| SystemVersionsList | `/api/loader/maarachot` | System version history |
| IncidentsPanel | `/api/loader/asmachta` | Asmachta incidents list |
| TachkirimBrowser | `/api/loader/tachkirim` | Tachkirim list |
| LibraryScreen | `/api/loader/torah` | Generic document browser |
| GenericTableManager | Multiple | Admin CRUD operations |

---

## Environment Configuration

### Backend (.env)
| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| DEV_USERNAME | No | '' | Local dev username (not for prod) |
| AD_SERVER | Yes (prod) | '' | LDAP server URL |
| AD_DOMAIN | Yes (prod) | '' | AD domain |
| AD_SERVICE_USER | Yes (prod) | '' | Service account username |
| AD_SERVICE_PASSWORD | Yes (prod) | '' | Service account password |
| AD_SEARCH_BASE | Yes (prod) | '' | LDAP search base |
| DB_PATH | No | `db/mashanet.duckdb` | Database file path |
| FILES_PATH | No | `db/files` | File storage path |

### Frontend (.env)
| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| VITE_API_BASE_URL | Yes | `/api` | Backend API URL |

---

## Testing Endpoints

### Authentication

```bash
# Get current user
curl http://localhost:8000/api/auth/me

# List roles
curl http://localhost:8000/api/auth/roles
```

### Screen Loading

```bash
# Home screen
curl http://localhost:8000/api/loader/home

# Torah screen
curl http://localhost:8000/api/loader/torah

# Asmachta screen
curl http://localhost:8000/api/loader/asmachta

# System versions
curl http://localhost:8000/api/loader/maarachot
```

### CRUD Operations

```bash
# List documents
curl http://localhost:8000/api/crud/documents

# Get specific record
curl http://localhost:8000/api/crud/documents/{uuid}

# Create record
curl -X POST http://localhost:8000/api/crud/documents \
  -H "Content-Type: application/json" \
  -d '{"title":"Test","description":"Test doc"}'

# Update record
curl -X PATCH http://localhost:8000/api/crud/documents/{uuid} \
  -H "Content-Type: application/json" \
  -d '{"title":"Updated"}'

# Delete record
curl -X DELETE http://localhost:8000/api/crud/documents/{uuid}
```

### File Operations

```bash
# Upload file
curl -X POST http://localhost:8000/api/crud_files \
  -F "file=@document.pdf" \
  -F "metadata={\"title\":\"Document Title\"}"

# Download file
curl http://localhost:8000/api/crud_files/{uuid} -o document.pdf

# Preview file
curl http://localhost:8000/api/crud_files/{uuid}?download=0
```

### Search Operations

```bash
# Global search
curl "http://localhost:8000/api/search?q=הערכות%20מצב"

# Search with limit
curl "http://localhost:8000/api/search?q=אסמכתאות&limit=20"
```

---

## Known Limitations

1. **No File Versioning**: Files are replaced, not versioned
2. **Soft Deletes Only**: Physical deletion requires manual cleanup
3. **No Pagination**: All records returned for listing endpoints
4. **No Bulk Operations**: Create/update/delete one record at a time
5. **No Query Filtering**: Only exact match filtering on fields

---

## Future Enhancements

1. Add pagination to list endpoints
2. Implement bulk CRUD operations
3. Add full-text search endpoint
4. Implement file versioning
5. Add cache headers for static data
6. Implement real-time updates via WebSocket
