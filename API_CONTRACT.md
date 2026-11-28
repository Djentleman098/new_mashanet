# Mashanet API Contract

## Overview

This document defines the complete API contract for the Mashanet backend service.

## Base URL

- **Development**: `http://localhost:8000`
- **Production**: Configured via IIS reverse proxy

## Authentication

All endpoints require authentication except where noted.

### Authentication Methods

1. **Development Mode**: `DEV_USERNAME` environment variable
2. **Production Mode**: IIS Windows Authentication with AD integration

### Authentication Headers (Internal)

The backend trusts the following headers from IIS:
- `remote-user`
- `x-remote-user`

These headers must be overwritten by IIS and never trusted from external clients.

## Response Format

### Success Response
```json
{
  "data": { /* response data */ }
}
```

### Error Response
```json
{
  "detail": "Error message"
}
```

### HTTP Status Codes

| Code | Description |
|------|-------------|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request |
| 401 | Unauthorized |
| 403 | Forbidden |
| 404 | Not Found |
| 500 | Internal Server Error |
| 503 | Service Unavailable |

---

## Endpoints

### Authentication (`/api/auth`)

#### GET `/api/auth/me`

Get current authenticated user information.

**Response:**
```json
{
  "username": "user_name",
  "details": {
    "username": "user_name",
    "full_name": "User Full Name",
    "email": "user@organization.com",
    "department": "Department Name",
    "job_title": "Job Title",
    "phone": "Phone Number",
    "groups": ["Group1", "Group2"]
  },
  "roles": ["admin", "read_only"]
}
```

#### GET `/api/auth/roles`

List all available roles in the system.

**Response:**
```json
[
  {
    "uuid": "550e8400-e29b-41d4-a716-446655440000",
    "role": "admin"
  },
  {
    "uuid": "550e8400-e29b-41d4-a716-446655440001",
    "role": "read_only"
  }
]
```

#### GET `/api/auth/me/full`

Get complete user information including all details and permissions.

**Response:**
```json
{
  "username": "user_name",
  "roles": ["admin"],
  "is_admin": true,
  "is_read_only": false,
  "ad_details": { /* full AD details */ },
  "dev_mode": false
}
```

#### GET `/api/auth/diagnostic`

Get diagnostic information about authentication and authorization.

**Response:**
```json
{
  "status": "success",
  "authentication": {
    "mode": "development",
    "source": "development",
    "status": "success",
    "raw_identity": "DEV_USERNAME: localadmin",
    "normalized_username": "localadmin",
    "domain": "ORG",
    "upn": "localadmin@ORG",
    "email": "localadmin@organization.com",
    "display_name": "User localadmin",
    "ad_attributes": {},
    "dev_username_configured": true
  },
  "authorization": {
    "user_exists": true,
    "matched_record": true,
    "roles": ["admin"],
    "effective_permissions": ["full_admin"],
    "authorized_screens": ["home", "torah", "asmachta", "maarachot", "bikoret", "tachkirim", "hatmaa"],
    "resolution_status": "success"
  },
  "integration": {
    "identity_received": true,
    "identity_normalized": true,
    "authorization_record_found": true,
    "using_development_mode": true,
    "ad_retrieval_successful": false,
    "errors": []
  }
}
```

---

### Screen Loader (`/api/loader`)

#### GET `/api/loader/{screen_id}`

Load all data required for a screen.

**Parameters:**
- `screen_id` (path): Screen identifier

**Screens:**
- `home` - Home screen
- `torah` - Torah browser
- `asmachta` - Asmachta manager
- `maarachot` - System versions
- `bikoret` - Assessment board
- `tachkirim` - Tachkirim browser

**Response:**
```json
{
  "screen": "screen_name",
  "user": "username",
  "data": {
    "table1": [/* records */],
    "table2": [/* records */]
  },
  "lookups": {
    "categories": [
      {"uuid": "...", "title": "..."}
    ],
    "domains": [
      {"uuid": "...", "title": "..."}
    ]
  }
}
```

#### GET `/api/loader/home`

Alias for `GET /api/loader/home`.

#### GET `/api/loader/torah`

Alias for `GET /api/loader/torah`.

#### GET `/api/loader/asmachta`

Alias for `GET /api/loader/asmachta`.

#### GET `/api/loader/maarachot`

Alias for `GET /api/loader/maarachot`.

#### GET `/api/loader/bikoret`

Alias for `GET /api/loader/bikoret`.

#### GET `/api/loader/tachkirim`

Alias for `GET /api/loader/tachkirim`.

---

### Search (`/api/search`)

#### GET `/api/search`

Global Hebrew fuzzy search across all searchable tables.

**Query Parameters:**
- `q` (required): Search query string
- `limit` (optional): Maximum results to return (default: 50)

**Response:**
```json
{
  "query": "הערכות מצב",
  "count": 5,
  "limit": 50,
  "results": [
    {
      "uuid": "550e8400-e29b-41d4-a716-446655440000",
      "title": "הערכות מצב - אוגדה 900",
      "description": "הנחיות לביצוע הערכות מצב trimestriות",
      "entity": "ביקורת כשירות",
      "badge": "Assessments",
      "view": "tacharut",
      "source_table": "assessments",
      "score": 100.0,
      "reasons": ["התאמת כותרת", "התאמת כל מילים"]
    }
  ],
  "dev_mode": false
}
```

**Hebrew Search Features:**
- Exact matches
- Partial matches
- Spelling mistakes
- Missing/extra characters
- Different word ordering
- Hebrew punctuation and quotation marks
- Abbreviations and acronyms
- Differences between regular and final Hebrew letters
- Differences in Hebrew spelling (malei/haser)
- Removal of Hebrew diacritics (Nikud)
- Normalization of spaces

### CRUD (`/api/crud`)

#### GET `/api/crud/{table_name}`

List all records from a table.

**Parameters:**
- `table_name` (path): Table name
- Query params: Filter criteria (e.g., `?field=value`)

**Response:**
```json
[
  {
    "uuid": "550e8400-e29b-41d4-a716-446655440000",
    "created_at": "2026-01-01T00:00:00Z",
    "updated_at": "2026-01-01T00:00:00Z",
    "deleted_at": null,
    "field1": "value1",
    "field2": "value2"
  }
]
```

#### GET `/api/crud/{table_name}/{uuid}`

Get a specific record by UUID.

**Parameters:**
- `table_name` (path): Table name
- `uuid` (path): Record UUID

**Response:**
```json
{
  "uuid": "550e8400-e29b-41d4-a716-446655440000",
  "created_at": "2026-01-01T00:00:00Z",
  "updated_at": "2026-01-01T00:00:00Z",
  "deleted_at": null,
  "field1": "value1",
  "field2": "value2"
}
```

#### POST `/api/crud/{table_name}`

Create a new record.

**Parameters:**
- `table_name` (path): Table name
- Request body: Record data (excluding uuid, created_at, updated_at, deleted_at)

**Response:**
```json
{
  "status": "inserted",
  "uuid": "550e8400-e29b-41d4-a716-446655440000"
}
```

#### PATCH `/api/crud/{table_name}/{uuid}`

Update an existing record.

**Parameters:**
- `table_name` (path): Table name
- `uuid` (path): Record UUID
- Request body: Fields to update

**Response:**
```json
{
  "status": "updated"
}
```

#### DELETE `/api/crud/{table_name}/{uuid}`

Soft delete a record.

**Parameters:**
- `table_name` (path): Table name
- `uuid` (path): Record UUID

**Response:**
```json
{
  "status": "deleted"
}
```

#### POST `/api/crud/{table_name}/sync`

Sync many-to-many relationships.

**Parameters:**
- `table_name` (path): Junction table name
- Request body:
```json
{
  "parentKey": "document_uuid",
  "parentUuid": "550e8400-e29b-41d4-a716-446655440000",
  "targetKey": "subject_uuid",
  "targetUuids": ["uuid1", "uuid2"]
}
```

**Response:**
```json
{
  "ok": true
}
```

---

### Files (`/api/crud_files`)

#### GET `/api/crud_files/{file_uuid}`

Download or preview a file.

**Parameters:**
- `file_uuid` (path): File UUID
- `download` (query): `true` for download, `false` for preview

**Response:**
- Binary file content with appropriate headers

**Preview Formats:** PDF, PNG, JPG, JPEG, WebP

#### POST `/api/crud_files`

Upload a new file.

**Parameters:**
- `file` (multipart/form-data): File content
- `metadata` (multipart/form-data): JSON string with file metadata

**Metadata Fields:**
- `title`: File title
- `technical_title`: Internal filename
- `description`: File description
- `document_type_uuid`: Document type reference
- `domain_uuids`: Array of domain UUIDs
- `subject_uuids`: Array of subject UUIDs

**Response:**
```json
{
  "status": "inserted",
  "uuid": "550e8400-e29b-41d4-a716-446655440000",
  "file_path": "path/to/file.pdf"
}
```

#### PATCH `/api/crud_files/{file_uuid}`

Update file metadata or replace file.

**Parameters:**
- `file_uuid` (path): File UUID
- `metadata` (multipart/form-data): JSON string with updated metadata
- `file` (multipart/form-data, optional): New file content

**Response:**
```json
{
  "status": "updated"
}
```

#### DELETE `/api/crud_files/{file_uuid}`

Soft delete a file record.

**Parameters:**
- `file_uuid` (path): File UUID

**Response:**
```json
{
  "status": "deleted"
}
```

---

## Supported Tables

### System Tables
| Table | Description | Operations |
|-------|-------------|------------|
| `role` | Role definitions | CRUD |
| `auth` | User authentication | CRUD |
| `visits` | User visit tracking | CRUD |

### Content Tables
| Table | Description | Operations |
|-------|-------------|------------|
| `categories` | Content categories | CRUD |
| `subjects` | Content subjects | CRUD |
| `domains` | Content domains | CRUD |
| `document_types` | Document type definitions | CRUD |

### Document Tables
| Table | Description | Operations |
|-------|-------------|------------|
| `documents` | Main document records | CRUD (files via crud_files) |
| `document_subject` | Document-subject relationships | CRUD |
| `document_domain` | Document-domain relationships | CRUD |

### Asmachta Tables
| Table | Description | Operations |
|-------|-------------|------------|
| `references` | Asmachta records | CRUD |
| `reference_types` | Asmachta types | CRUD |
| `reference_subject` | Reference-subject relationships | CRUD |
| `reference_domain` | Reference-domain relationships | CRUD |

### System Tables
| Table | Description | Operations |
|-------|-------------|------------|
| `system_versions` | System version history | CRUD |
| `system_version_subject` | Version-subject relationships | CRUD |
| `system_version_document` | Version-document relationships | CRUD |

### Organization Tables
| Table | Description | Operations |
|-------|-------------|------------|
| `units` | Organization units | CRUD |
| `assessments` | Assessment records | CRUD |
| `reviews` | Review records | CRUD |

### Communication Tables
| Table | Description | Operations |
|-------|-------------|------------|
| `updates` | Updates feed items | CRUD |
| `contact` | Contact information | CRUD |
| `links` | Quick links | CRUD |
| `commander_message` | Commander messages | CRUD |
| `league_scores` | League scores | CRUD |

---

## Data Types

### UUID
Format: `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`

### Timestamps
ISO 8601 format: `YYYY-MM-DDTHH:MM:SSZ`

### Booleans
JSON boolean: `true` or `false`

### File Paths
Relative paths stored in database. Example: `abc123def456.pdf`

---

## Error Handling

### Common Errors

| Error | Description | Solution |
|-------|-------------|----------|
| `Permission denied` | User lacks required permission | Contact admin |
| `User not found in Active Directory` | AD lookup failed | Verify AD configuration |
| `Database operation failed` | Database error | Check database connectivity |
| `Invalid fields` | Invalid column names in request | Check table schema |
| `Record not found` | UUID doesn't exist | Verify UUID |
| `File not found` | File doesn't exist | Verify file path |

### Validation Rules

- Required fields: Enforced at database level
- UUID format: Validated as valid UUID
- File paths: Path traversal prevention
- Timestamps: Valid ISO 8601 format

---

## Security

### Authentication
- SSO via IIS in production
- Local DEV_USERNAME for development (disabled in production)
- AD integration for production

### Authorization
- Role-based access control (admin/read_only)
- Table-level permissions
- File path traversal prevention

### File Security
- Files stored outside web root
- Extension validation
- Path traversal prevention
- Secure headers on file responses

---

## Configuration

### Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DEV_USERNAME` | No | Local dev username (not for prod) |
| `AD_SERVER` | Yes (prod) | LDAP server URL (ldaps://) |
| `AD_DOMAIN` | Yes (prod) | AD domain name |
| `AD_SERVICE_USER` | Yes (prod) | Service account username |
| `AD_SERVICE_PASSWORD` | Yes (prod) | Service account password |
| `AD_SEARCH_BASE` | Yes (prod) | LDAP search base |
| `DB_PATH` | No | Database file path |
| `FILES_PATH` | No | File storage path |

### Frontend Configuration

| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_API_BASE_URL` | Yes | Backend API URL |

---

## Rate Limiting

Currently no rate limiting. Implement if needed for production.

---

## Caching

- Client-side caching via browser cache
- Cache headers should be added for production
- Static data can be cached indefinitely

---

## Testing

### Development Testing

```bash
# Start backend
python main.py

# Test endpoints
curl http://localhost:8000/api/auth/me
curl http://localhost:8000/api/loader/home
curl http://localhost:8000/api/crud/documents
```

### Production Testing

1. Verify IIS authentication
2. Test AD integration
3. Verify database connectivity
4. Test file upload/download
5. Verify CORS headers (if applicable)

---

## Deprecation Policy

Breaking changes will be documented with:
1. Version bump
2. Migration guide
3. Deprecation notice in API response headers

---

## Support

For API issues, contact the development team.
