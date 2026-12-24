# Mashanet (משא"נט) — Developer & Maintenance Guide

Comprehensive technical documentation and manual maintenance handbook for the IDF Human Resources Corps portal (**משא"נט**).

---

## Table of Contents
1. [System Overview](#1-system-overview)
2. [Project Structure](#2-project-structure)
3. [Frontend Architecture](#3-frontend-architecture)
4. [Backend Architecture](#4-backend-architecture)
5. [API Reference](#5-api-reference)
6. [Database Architecture](#6-database-architecture)
7. [Authentication and Authorization](#7-authentication-and-authorization)
8. [File and Document Management](#8-file-and-document-management)
9. [Practical Developer Maintenance Guide](#9-practical-developer-maintenance-guide)
10. [Deployment and Environment Management](#10-deployment-and-environment-management)
11. [Troubleshooting Guide](#11-troubleshooting-guide)
12. [Architecture and Data Flow Diagrams](#12-architecture-and-data-flow-diagrams)
13. [Developer Quick Reference](#13-developer-quick-reference)
14. [Known Limitations and Technical Debt](#14-known-limitations-and-technical-debt)

---

## 1. System Overview

### 1.1 Purpose and Main Capabilities
**Mashanet (משא״נט)** is the official intranet knowledge, operational doctrine, personnel, readiness inspection, and heritage management portal of the IDF Human Resources Corps (חיל משאבי האנוש).

Core capabilities include:
- **Operational Doctrine & Guidance (תורה והדרכה)**: Centralized library of official military orders, training packs, and instructions, categorized by content domains and subjects with full-text search, preview, and download.
- **Systems & Outages Dashboard (מערכות ותקלות)**: System version release tracking, operational change logs, and live maintenance outage announcements.
- **Personnel Portal (סגל)**: Dedicated dashboards (לוחות וגאנטים) with full visual preview, alongside official personnel command letters.
- **Readiness & League Rankings (ליגת המשא״ן וביקורות אכ״א)**: Interactive hierarchical drill-down chart for unit scores across commands, divisions, and brigades, alongside comprehensive ACA audit summaries.
- **Heritage & Memorial (מורשת ויזכור)**: Broadsheet-style newspaper archive for historical milestones, digital corps book viewer, and dedicated memorial wall.
- **Corps Gallery (גלריה)**: Photo archive categorized by mandatory subjects with batch-upload capability.
- **Contact Directory (עומדים לרשותכם / משא״ן 360)**: Direct dialer links, WhatsApp routing, and mailto triggers.
- **Real-Time Notification Center (מרכז המבזקים)**: Contextual notification feed and persistent floating bell on the homepage with automated notification triggers for newly published content.
- **Full Backoffice Administration (ניהול ומנהלן)**: Single-page CRUD interface managing 16+ operational entities and lookup dimensions without direct DB manipulation.

### 1.2 Technology Stack
- **Frontend**:
  - React (v18/v19 SPA)
  - Vite (Build tool & dev server)
  - Tailwind CSS + Custom CSS Design System (military navy/gold theme)
  - Lucide React (Iconography)
  - Axios (HTTP client with interceptors)
- **Backend**:
  - Python 3.11+ / 3.12 / 3.14
  - FastAPI (Asynchronous high-performance REST API)
  - Uvicorn (ASGI server)
  - DuckDB (Embedded fast analytical and transactional SQL database)
  - LDAP3 (Active Directory integration for Windows Authentication)
  - Python-Multipart (Streaming file uploads)
  - RapidFuzz (Hebrew fuzzy string matching)
- **Deployment & Hosting**:
  - Windows PowerShell & Batch scripts (`start.bat`, `deploy_local.bat`, `deploy_iis.bat`)
  - Microsoft IIS with ARR (Application Request Routing) and URL Rewrite
  - Offline Python wheels directory (`wheels/`) for air-gapped deployments

### 1.3 High-Level System Architecture
```
+-------------------------------------------------------------------------+
|                              Browser Client                             |
|  +-------------------------------------------------------------------+  |
|  |           React 18 Single Page Application (RTL, Hebrew)          |  |
|  |   - Navbar, HeroBanner, Footer, Pages (Torah, Segal, etc.)        |  |
|  |   - GenericTableManager, FloatingUpdatesBell, Modals              |  |
|  +---------------------------------+---------------------------------+  |
+------------------------------------|------------------------------------+
                                     | HTTP Requests (JSON / Multipart)
                                     v
+------------------------------------+------------------------------------+
|                   Web Server / Reverse Proxy                            |
|             (IIS URL Rewrite / Uvicorn ASGI Server :8000)               |
+------------------------------------+------------------------------------+
                                     |
                                     v
+------------------------------------+------------------------------------+
|                          FastAPI Backend                                |
|  +-------------------------------------------------------------------+  |
|  | Service Routers:                                                  |  |
|  |   - /api/auth       (Active Directory / Windows SSO / Roles)      |  |
|  |   - /api/loader     (Screen aggregate data & lookups)             |  |
|  |   - /api/crud       (Generic table CRUD & virtual routing)        |  |
|  |   - /api/crud_files (File upload, download, streaming preview)   |  |
|  |   - /api/search     (Hebrew normalized global search)             |  |
|  +-------------------+-------------------------------+---------------+  |
+----------------------|-------------------------------|------------------+
                       | SQL Queries                   | Read / Write
                       v                               v
         +-------------+-------------+   +-------------+-------------+
         |     DuckDB Database       |   |       Local Storage       |
         |   (db/mashanet.duckdb)    |   |        (db/files/)        |
         +---------------------------+   +---------------------------+
```

### 1.4 Communication & Data Flow
1. **Initial Page Load**:
   - The browser requests `/`.
   - FastAPI (or IIS) serves `index.html` from `frontend/dist/`.
   - Vite-bundled JS (`/assets/index-*.js`) and CSS (`/assets/index-*.css`) load asynchronously.
2. **Authentication**:
   - The frontend calls `GET /api/auth/me`.
   - The backend checks either `DEV_USERNAME` (in development) or the IIS headers `remote-user` / `x-remote-user` via Windows Authentication.
   - User roles are resolved against the `auth` and `role` database tables.
3. **Screen Data Fetching**:
   - On navigation, each screen calls `GET /api/loader/{screen_id}`.
   - The loader service queries all required tables defined in `SCREEN_MAP`, enriches records with relational foreign data, constructs lookup dictionaries, and returns a single JSON payload.
4. **CRUD & File Operations**:
   - When files are uploaded, `POST /api/crud_files` writes the file to disk at `db/files/{uuid}.ext` and returns the file path.
   - Creating or editing records sends `POST` or `PATCH` to `/api/crud/{table_name}`, which updates `mashanet.duckdb` inside a re-entrant thread lock (`RLock`).

---

## 2. Project Structure

```
new_mashanet/
|-- backend/
|   |-- init_db.py              # CLI tool to initialize/seed/validate database
|   |-- main.py                 # FastAPI application root & static file server
|   |-- requirements.txt        # Python package dependencies
|   |-- src/
|   |   |-- config.py           # Paths, env variables, SCREEN_MAP, TABLES
|   |   |-- db/
|   |   |   |-- database.py     # DuckDB connection context manager & thread lock
|   |   |-- services/
|   |       |-- auth.py         # SSO, Active Directory LDAP, roles & permissions
|   |       |-- crud.py         # Dynamic CRUD engine, virtual tables & auto-alerts
|   |       |-- crud_files.py   # File upload/download/preview streaming router
|   |       |-- loader.py       # Aggregate screen loader & lookups compiler
|   |       |-- search.py       # Hebrew diacritic-free fuzzy search engine
|-- db/
|   |-- schema.sql              # Idempotent DDL schema definition
|   |-- seed_data.sql           # Initial development dataset
|   |-- mashanet.duckdb         # DuckDB binary database file (runtime generated)
|   |-- files/                  # Uploaded files storage root
|-- frontend/
|   |-- index.html              # HTML entry point (RTL configured)
|   |-- package.json            # Node.js dependencies & build scripts
|   |-- vite.config.ts          # Vite build configuration
|   |-- public/
|   |   |-- img/                # Static logos and seals
|   |   |-- fonts/              # Offline WOFF2 Hebrew fonts
|   |   |-- assets/             # Heritage & static assets
|   |       |-- moreshet/       # Dedicated folder for book PDF & Yizkor image
|   |-- src/
|       |-- main.jsx            # React root mount
|       |-- App.jsx             # Top-level router & layout orchestrator
|       |-- index.css           # Global stylesheet & Tailwind directives
|       |-- api/
|       |   |-- axiosClient.js  # Axios singleton, endpoints wrapper & interceptors
|       |-- components/
|       |   |-- Navbar.jsx      # Top navigation header with dropdowns
|       |   |-- HeroBanner.jsx  # Main 3D stage and search bar
|       |   |-- Footer.jsx      # Bottom corps footer
|       |   |-- asmachta/       # Outages & references manager
|       |   |-- common/
|       |   |   |-- GenericTableManager.jsx  # Core admin CRUD component & batch uploader
|       |   |   |-- LibraryScreen.jsx        # Generic filterable library layout
|       |   |   |-- LookupFilterBar.jsx      # Multi-select dropdown filtering bar
|       |   |   |-- PageHeroHeader.jsx       # Standard inner-page hero banner
|       |   |   |-- SlimDocumentRow.jsx      # Document row component
|       |   |   |-- BackToHomeBar.jsx        # Breadcrumb back button
|       |   |-- contact/
|       |   |   |-- StandAtYourServiceBoard.jsx # 360 contact dashboard
|       |   |   |-- ContactDirectory.jsx        # Searchable phonebook
|       |   |-- home/
|       |   |   |-- UpdatesFeedWidget.jsx       # Real-time notifications sidebar
|       |   |   |-- BranchChatWidget.jsx        # Authentic branch chat and breaking news ticker
|       |   |   |-- CorpsPlatforms.jsx          # Authentic corps platforms quick-links grid (.happ)
|       |   |   |-- LatestGalleryStrip.jsx      # Horizontal 5-photo auto-advancing RTL carousel
|       |   |   |-- FloatingUpdatesBell.jsx     # Floating chat wrapper component
|       |   |-- modals/
|       |   |   |-- PdfPreviewModal.jsx         # Fullscreen document viewer
|       |   |   |-- DocumentModal.jsx           # Metadata view modal
|       |   |   |-- InfoModal.jsx               # Announcement detail modal
|       |   |-- moreshet/
|       |   |   |-- NewspaperFrontPage.jsx      # Heritage newspaper reader
|       |   |-- tacharut/
|       |   |   |-- HierarchicalUnitsChart.jsx  # Drill-down score chart
|       |   |   |-- AcaInspectionBoard.jsx      # ACA audit results board
|       |-- pages/
|           |-- HomePage.jsx            # Main dashboard & mission section
|           |-- TorahPage.jsx           # Operational doctrine library
|           |-- HatmaaPage.jsx          # Training packages
|           |-- MaarachotPage.jsx       # Systems & outages two-tab view
|           |-- SegalPage.jsx           # Personnel dashboards & commands view
|           |-- GalleryPage.jsx         # Image gallery with lightbox
|           |-- MoreshetPage.jsx        # Heritage broadsheet newspaper
|           |-- MoreshetBookPage.jsx    # Dedicated PDF heritage book viewer
|           |-- YizkorPage.jsx          # Fullscreen memorial wall
|           |-- TacharutPage.jsx        # Corps League & ACA audits
|           |-- TachkirimPage.jsx       # Debriefs & operational lessons
|           |-- ContactPage.jsx         # Stand At Your Service & 360 board
|           |-- AdminPage.jsx           # Central backoffice administration
|           |-- UnderConstructionPage.jsx # Generic placeholder
|-- scripts/
|   |-- start.bat               # Runtime launch script
|-- IIS/
|   |-- web.config              # IIS reverse proxy & static rewrite rules
|-- wheels/                     # Offline Python wheel archives
|-- deploy_local.bat            # Automated local build and package script
|-- deploy_iis.bat              # Automated IIS server deployment script
|-- DEVELOPER_GUIDE.md          # This documentation handbook
```

---

## 3. Frontend Architecture

### 3.1 Routing and View Management
The application implements client-side state routing in `frontend/src/App.jsx`. Rather than relying on heavy third-party routing libraries that can cause issues in IIS sub-applications, navigation is driven by the `currentView` state variable:

```javascript
// Navigation hook in App.jsx
const [currentView, setCurrentView] = useState('home');
const handleNavigate = (view, targetSectionId = null, options = {}) => {
  setCurrentView(view);
  window.scrollTo({ top: 0, behavior: 'smooth' });
};
```

#### Screen Identifier Mapping
| Route Identifier (`view`) | Target Component | Purpose |
|---------------------------|------------------|---------|
| `'home'` | `HomePage.jsx` | Hero banner with live tickers, mission & vision, quick links |
| `'torah'` | `TorahPage.jsx` | מאגר הידע החיילי — Knowledge repository & operational doctrine (`section_key = 'torah'`) |
| `'hatmaa'` | `HatmaaPage.jsx` | Training packages (`section_key = 'hadracha'`) |
| `'maarachot'` | `MaarachotPage.jsx` | Two tabs: system versions & incidents/outages |
| `'segal'` | `SegalPage.jsx` | Two tabs: dashboards & personnel military commands |
| `'gallery'` | `GalleryPage.jsx` | Photo archive with subject filter and Lightbox |
| `'tacharut'` | `TacharutPage.jsx` | League scores chart & ACA inspection results |
| `'tachkirim'` | `TachkirimPage.jsx` | Lessons learned & operational debriefs |
| `'moreshet'` | `MoreshetPage.jsx` | Broadsheet heritage newspaper |
| `'moreshet_book'` | `MoreshetBookPage.jsx` | Fullscreen digital corps book reader |
| `'yizkor'` | `YizkorPage.jsx` | Memorial and fallen soldiers tribute wall |
| `'contact'` | `ContactPage.jsx` | Stand at your service board & phonebook |
| `'admin'` | `AdminPage.jsx` | Backoffice management of all entities |

### 3.2 State Management & Data Loading
Screens do not maintain redundant global stores (e.g. Redux); state is managed locally via React hooks (`useState`, `useEffect`, `useMemo`, `useCallback`) and loaded through `api.loader.loadScreen('screen_name')`.

Standard loading template:
```javascript
const [items, setItems] = useState([]);
const [lookups, setLookups] = useState({});
const [loading, setLoading] = useState(true);

useEffect(() => {
  let mounted = true;
  (async () => {
    try {
      const res = await api.loader.loadScreen('screen_torah');
      if (mounted) {
        setItems(res.data?.items || []);
        setLookups(res.lookups || {});
      }
    } finally {
      if (mounted) setLoading(false);
    }
  })();
  return () => { mounted = false; };
}, []);
```

### 3.3 The GenericTableManager Component
Location: `frontend/src/components/common/GenericTableManager.jsx`

This core administration component renders a complete CRUD table for any entity dynamically based on a column configuration array.

#### Column Definition Schema
```javascript
{
  key: 'title',             // Column key matching DB attribute
  label: 'כותרת המסמך',      // Display title in Hebrew
  type: 'select',           // 'text' | 'textarea' | 'number' | 'date' | 'datetime' | 'boolean' | 'select' | 'multiselect' | 'file' | 'image' | 'url'
  options: lookups.domains, // Array of { value, label } for select/multiselect
  required: true,           // Enforces validation
  hideInTable: false,       // If true, appears only in edit/create forms
  accept: 'image/*',        // File type restrictions for file/image types
  defaultValue: 1,          // Default initial state
  durationEndKey: 'end_date'// Used for duration calculator helpers
}
```

#### Specialized Features
1. **Defensive Object Protection**: Prevents Minified React Error #31 by converting objects in cells to readable strings (`matched?.label || rawVal.title || rawVal.name`).
2. **File & Image Uploading**: Automatically triggers `api.file.upload()` before record creation and associates the returned file path.
3. **Batch Image Uploading (העלאה במסה)**: When `entity === 'gallery_images'`, a dedicated batch form allows selecting multiple images simultaneously, applying a common subject and description, and streaming progress bar uploads.
4. **Display Mode Switcher for Dvar HaMefaked**: In `commander_message`, the `display_mode` attribute controls whether the record is rendered as free text or an embedded PDF document. The corps seal graphic (`.hlt-seal`) was removed from the header of `KoadPage.jsx` to prevent display glitches and ensure a clean typographic presentation of the official commander letter.

### 3.4 HeroBanner, Landing Page Architecture & Gallery Strip
Location: `frontend/src/components/HeroBanner.jsx`, `frontend/src/components/home/CorpsPlatforms.jsx`, `frontend/src/components/home/LatestGalleryStrip.jsx`, `frontend/src/components/home/BranchChatWidget.jsx`, `frontend/src/pages/HomePage.jsx` & `frontend/src/App.jsx`

#### 1. Authentic HeroBanner Design & Visual Language
- **Background**: Styled with the authentic royal cream-to-slate radial gradient (`radial-gradient(at center center, #FBF3E4 0%, #D8DFEC 80%)`), layered with decorative gradient drifts (`hrcDrift`), starlight twinkle particles (`hrcTw`), and a subtle watermark of the corps outline logo (`hrc-wm`).
- **Typography & Brand Titles**:
  - Pre-title: `משא״נט · מרכז הידע והפלטפורמה המרכזית של חיל המשא״ן` in gold bold font with tracked spacing.
  - Main Title: `חיל משאבי האנוש` styled in deep navy (`#1B2557`) using `Frank Ruhl Libre` (900 weight, 64px–96px).
  - Motto: `מצוינים באנשים` alongside the glowing gold separator line (`.hrc-hl`).
- **3D Emblem with Interactive Tilt**:
  - The left column houses the 3D rotating gold emblem (`.hrc-hero-logo`) featuring rotating orbits, rings, and shining badge (`.hrc-mark`).
  - Interactive mouse movement listener dynamically updates `--rx` and `--ry` angles for a responsive 3D tilt effect.
- **Cross-Table Fuzzy Search**:
  - The search input bar (`Search`) retains 100% functional fidelity: debounced query against `/api/search`, autocomplete dropdown, fuzzy matching reasons, entity badges, dates, and click-outside dismissal.
  - Restyled as a clean, rounded white-and-gold card tailored to the light hero background.
- **Full-Width Stage & Side Tickers Removal**:
  - The legacy vertical tickers on the right and left sides were completely removed from the HeroBanner, opening up the central stage to full horizontal breadth.

#### 2. Landing Page Layout (`HomePage.jsx`)
Directly beneath the HeroBanner on the landing page:
1. **Mission & Vision Section Removal**: The legacy `#mission` section (ייעוד וחזון החיל) was completely removed.
2. **Corps Platforms Component (`CorpsPlatforms.jsx`)**:
   - Replaces the mission section, styled with the authentic `.happ` card layout (`bg-[#F0F3FA]`, rounded corners, subtle navy border).
   - Features quick-access platform buttons (`אנשים`, `תנופה`, `ינשוף`, `מערכת הפניות`, `גאנט חילי`, `מרכז משא״ן 360`), each with deep-navy gradient iconography, gold borders, and smooth hover lift.
   - The `משא״ן 360` button is distinguished by a royal gold gradient and `360` pill badge.
   - Dynamic data integration from `screen_home` (`links` table) with graceful fallback to standard corps applications.
3. **Horizontal Latest Gallery Strip (`LatestGalleryStrip.jsx`)**:
   - Horizontal carousel showing 5 latest photos simultaneously across responsive breakpoints (5 on desktop, 3 on tablet, 2 on mobile).
   - Operates in strict RTL (Right-to-Left) direction with circular image wrapping.
   - Navigation controls: Right arrow (previous in RTL) and Left arrow (next in RTL).
   - Smooth auto-advance loop every 4.5 seconds with automatic hover pause.
   - Lightbox preview modal on card click, with direct link to the full photo archive (`/gallery`).

#### 3. Real-Time Branch Chat & Inner Page Updates Sidebar (`BranchChatWidget.jsx` & `UpdatesFeedWidget.jsx`)
- Replaces the legacy floating bell with the authentic "צ׳אט הענפים" widget:
  - **Pulsing FAB Button (`.mch-fab`)**: Circular navy button with gold icon and border, breathing animation (`mchxBreath`), pulsating gold rings (`mchxRing`), and red unread counter badge.
  - **3-Second Auto-Open**: Automatically unfolds on the homepage 3 seconds after page load unless dismissed in the current session (`sessionStorage.getItem('mnt_chat_closed')`).
  - **Branch Chat Window (`.mch-panel`)**: Telegram/chat-style feed with navy header, live pulsing indicator (`מתעדכן`), day separator (`היום`), branch avatar abbreviations (`תוה״ד`, `תוב״ם`, `כ״א`, `ביקורת`, `קמש״ר`, `נפגעים`), urgent tags (`דחוף`), and timestamps.
  - **Inner Screen Updates Center as Filtered Branch Chat (`UpdatesFeedWidget.jsx`)**:
    - Transformed to render the exact authentic `.mch-panel` branch chat design on inner pages (`torah`, `hatmaa`, `maarachot`, `tachkirim`, etc.).
    - Dynamically filtered strictly to the active screen's domain, featuring custom domain badges and topic-specific messages.
  - **Removal of Redundant Back-to-Home Bar**: The sticky `BackToHomeBar` was removed from inner pages, providing an uncluttered view with navigation handled cleanly via the top Navbar.
  - **Direct Smart Routing**: Clicking any chat message navigates straight to the relevant operational section and sub-tab (e.g. system incidents, versions, commander letters, doctrine, guidance).
  - **Journalist Ticker in Loop (`.mchx-peek`)**: When the chat is closed, an animated breaking news ticker pops up in a 22-second loop. It features a 2.2-second live typing indicator (`... מקליד`), followed by the message preview, offering instant click-to-open or dismissal.

#### 4. Usage and Session Monitoring
- `App.jsx` dispatches a `session_start` event on initial browser launch (guarded by `sessionStorage`).
- On every client-side view transition, `App.jsx` dispatches a `page_view` event to `/api/auth/activity`.
- Authenticated user identity and role badges are rendered in the trailing section of `Navbar.jsx`.

### 3.5 Contact Board Architecture ("Stand at Your Service" / עומדים לרשותכם)
Location: `frontend/src/components/contact/StandAtYourServiceBoard.jsx` & `frontend/src/pages/ContactPage.jsx`

The official contact board presents an authentic, structured military contact directory designed strictly according to the official command presentation layout (`kesher.jpeg`), featuring a royal navy and gold military medal aesthetic (`NavyGoldBadge` and `TamaraBadge`).

#### Structural Rows and Layout:
1. **Row 1 — Primary Digital Support & Systems Faults (תמיכה דיגיטלית ותקלות מערכת)**:
   - 2-column layout separated by a central gold divider line:
     - **Right (RTL)**: Digital Support & WhatsApp Helpline (`תמיכה ושירות בדיגיטל`, `054-434-7547` with direct `https://wa.me/` integration).
     - **Left (RTL)**: Systems Issue Support (`תמיכה בתקלות מערכת`, `במערכת תמרה S בענן התומכ"ל` with the circular gold-rimmed Tamara medallion).
2. **Row 2 — Social Channels (ערוצי הדיגיטל החיליים)**:
   - 3-column responsive layout separated by gold vertical divider lines (`w-[1.5px] bg-[#C9A24A]/55`):
     - Instagram: `@MAHSAN_IDF`
     - TikTok: `@mashan_idf`
     - Facebook: `חיל משאבי האנוש | מדברים משאנית`
3. **Row 3 — Tomi Digital Assistant & QR Access (תומי וקוד גישה מהירה)**:
   - 2-column layout separated by a central gold divider:
     - **Right (RTL)**: Tomi avatar artwork (`תומי - עוזר המשא״ן הדיגיטלי`).
     - **Left (RTL)**: Official framed QR code (`/img/tomi_qr.png`) for instant mobile scan & interaction.
4. **Row 4 — Guidance & Instruction Channel (הדרכה עד אלייך)**:
   - Centered service block:
     - Circular gold-rimmed Tamara medallion (`TamaraBadge`).
     - Title: `הדרכה עד אלייך`.
     - Subtitle: `במערכת תמרה S בענן התומכ"ל`.
5. **Footer Strip**:
   - Right: Official corps motto: `חיל משאבי האנוש - מצוינים באנשים`.
   - Left: Security clearance label: `סיווג: שמור`.

#### Database Preservation & Dynamic Expansion:
- The component guarantees zero dependency on DB schema alterations. The static array `DEFAULT_CONTACT_ITEMS` provides instant defaults with offline availability.
- **Dynamic Overrides**: Overrides via `api.crud.list('contact')` seamlessly match on `tamara_support`, `tamara_guidance`, `whatsapp`, `instagram`, `tiktok`, `facebook`, or custom keys to override titles, links, phone numbers, or subtitles.
- **Subtitles Display**: Subtitles entered in the Admin table are rendered for all items (including social channels).
- **Dynamic Additional Elements**: Any non-default contact channels configured in the admin `contact` table (`active !== false`) are dynamically rendered in a dedicated section directly beneath Row 4, styled with matching navy and gold medallions (`NavyGoldBadge`).
- **Interactive Actions**: Supports web URLs (`http/https`), direct email client launch (`mailto:`), and direct telephone dialing (`tel:`).

---

## 4. Backend Architecture

### 4.1 Request Lifecycle & Router Configuration
Entry point: `backend/main.py`
The FastAPI application registers five service routers under the `/api` prefix:
- `auth.router` -> `/api/auth`
- `loader.router` -> `/api/loader`
- `crud.router` -> `/api/crud`
- `crud_files.router` -> `/api/crud_files`
- `search.router` -> `/api`

Fallback middleware mounts static asset directories (`assets`, `css`, `fonts`, `img`) and redirects client-side SPA routes to `index.html`.

### 4.2 Database Access & Thread Safety
Location: `backend/src/db/database.py`

DuckDB is an embedded database that operates within the Python process. Because concurrent writes to a single DuckDB connection can cause lock contention:
- A global re-entrant lock (`threading.RLock`) guards all connection attempts.
- Connections are opened via the `get_db_connection()` context manager and automatically closed upon block exit.

```python
@contextmanager
def get_db_connection():
    with LOCK:
        Path(DB_PATH).parent.mkdir(parents=True, exist_ok=True)
        conn = duckdb.connect(str(DB_PATH))
        try:
            yield conn
        finally:
            conn.close()
```

### 4.3 Virtual Tables Pattern (Zero-Schema-Change Document Routing)
Location: `backend/src/services/crud.py`

To allow the admin interface to manage doctrine, training, personnel orders, and debriefs as four completely independent tables **without altering the database schema**, `crud.py` implements a Virtual Table routing layer:

```python
DOCUMENT_VIRTUAL_TABLES = {
    'documents_torah': 'torah',
    'documents_hadracha': 'hadracha',
    'documents_segal': 'segal',
    'documents_tachkirim': 'tachkirim',
}

def resolve_real_table(table_name: str) -> str:
    return 'documents' if table_name in DOCUMENT_VIRTUAL_TABLES else table_name
```

#### Storage & Retrieval Mechanism:
1. **Saving (`db_create`, `db_update`)**:
   When writing to `documents_hadracha`, `prepare_write_payload` encodes the section key into the existing `technical_title` column:
   ```python
   clean['technical_title'] = f"sec:hadracha|{orig_filename}"
   ```
2. **Enriching (`enrich_records`)**:
   When reading from the `documents` table, `enrich_records` inspects `technical_title`. If it begins with `sec:`, it splits the prefix into `r['section_key']` and restores the clean filename to `r['technical_title']`.
3. **Legacy Preservation**:
   Any record without a `sec:` prefix automatically defaults to `section_key = 'torah'`, ensuring backward compatibility.

### 4.4 Automated Notifications Engine
Location: `backend/src/services/crud.py` -> `auto_notify_content_creation()`

Whenever a record is created via `db_create`, an automated trigger creates a matching record in the `updates` table:
- New `commander_message` -> "איגרת פיקודית חדשה: {title}" (section: `commander`)
- New doctrine document -> "מסמך תורה חדש: {title}" (section: `torah`)
- New training package -> "ערכת הדרכה חדשה: {title}" (section: `hadracha`)
- New personnel command -> "פקודה חיילית חדשה: {title}" (section: `segal`)
- New debrief document -> "תחקיר ולמידה חדש: {title}" (section: `tachkirim`)
- New system version -> "גרסת מערכת חדשה: {title}" (section: `maarachot`)
- New reference / outage -> "אסמכתא / הודעה חדשה: {title}" (section: `maarachot`)
- New personnel dashboard -> "דש״ב סגל חדש: {title}" (section: `segal`)

---

## 5. API Reference

All API endpoints require active session authentication. In local development with `DEV_USERNAME=admin`, all requests execute with admin privileges.

### 5.1 Authentication Endpoints (`/api/auth`)

#### `GET /api/auth/me`
- **Purpose**: Retrieves current user identity and assigned system roles.
- **Query Params**: None.
- **Response**:
  ```json
  {
    "username": "admin",
    "details": { "username": "admin" },
    "roles": ["admin"]
  }
  ```

#### `GET /api/auth/roles`
- **Purpose**: Returns all available roles in the system.
- **Permissions**: `get` on resource `role`.
- **Response**:
  ```json
  [
    { "uuid": "d3b07384-d113-40e1-9548-c2b629b3c401", "role": "מנהלן" },
    { "uuid": "e4c18495-e224-51f2-0659-d3c730c4d502", "role": "ענף תוה\"ד" }
  ]
  ```

#### `POST /api/auth/activity`
- **Purpose**: Log user interaction for usage monitoring and portal audit.
- **Request Body**:
  ```json
  {
    "action_type": "session_start | page_view",
    "page_name": "home | torah | koad | maarachot | ...",
    "details": "Optional context description"
  }
  ```
- **Response**:
  ```json
  { "status": "success", "username": "johnatan", "action_type": "session_start", "page_name": "home" }
  ```

#### `GET /api/auth/activity`
- **Purpose**: Retrieve recent activity logs for auditing.
- **Query Params**: `limit` (default: 100).
- **Response**: Array of usage log objects sorted by `created_at` descending.

---

### 5.2 Screen Loader Endpoints (`/api/loader`)

#### `GET /api/loader/{screen_id}`
- **Purpose**: Primary data source for all frontend views. Aggregates data from multiple tables defined in `SCREEN_MAP` and computes lookup dictionaries.
- **Path Param**: `screen_id` (e.g. `home`, `torah`, `hatmaa`, `segal`, `gallery`, `moreshet`, `maarachot`, `tacharut`, `tachkirim`, `contact`). Can be passed with or without `screen_` prefix.
- **Response Structure**:
  ```json
  {
    "screen": "torah",
    "user": "admin",
    "data": {
      "documents": [...],
      "items": [...]
    },
    "lookups": {
      "domains": [{ "uuid": "...", "title": "סדיר" }],
      "subjects": [{ "uuid": "...", "title": "שליטה" }],
      "document_types": [{ "uuid": "...", "title": "הוראת שעה" }]
    }
  }
  ```

---

### 5.3 Generic Table CRUD Endpoints (`/api/crud`)

#### `GET /api/crud/{table_name}`
- **Purpose**: Fetch all active (non-deleted) records for a table or virtual table.
- **Query Params**: Column filters (e.g. `?active=true`).
- **Response**: Array of enriched record objects.

#### `POST /api/crud/{table_name}`
- **Purpose**: Create a new record.
- **Request Body**: JSON object containing column values.
- **Response**:
  ```json
  { "status": "inserted", "uuid": "73e1eb76-9a16-40c6-ae24-d1140b6353c8" }
  ```

#### `PATCH /api/crud/{table_name}/{record_uuid}`
- **Purpose**: Update an existing record.
- **Request Body**: JSON object with fields to update.
- **Response**:
  ```json
  { "status": "updated" }
  ```

#### `DELETE /api/crud/{table_name}/{record_uuid}`
- **Purpose**: Soft-delete a record (sets `deleted_at = current_timestamp`).
- **Response**:
  ```json
  { "status": "deleted" }
  ```

#### `POST /api/crud/{table_name}/sync`
- **Purpose**: Synchronize many-to-many junction tables (e.g. `document_domain`, `document_subject`).
- **Request Body**:
  ```json
  {
    "parentKey": "document_uuid",
    "parentUuid": "73e1eb76-9a16-40c6-ae24-d1140b6353c8",
    "targetKey": "domain_uuid",
    "targetUuids": ["uuid-1", "uuid-2"]
  }
  ```
- **Response**: `{ "status": "synced" }`

#### `POST /api/crud/league_scores/import_excel`
- **Purpose**: Batch import HR League unit scores from Excel (`.xlsx`) or CSV/TSV files.
- **Request Body**: `multipart/form-data` with `file`.
- **Expected Columns**:
  - Column 1: `קוד יחידה` (`unit_code`)
  - Column 2: `תאריך` (`score_date`)
  - Column 3: `ציון` (`score`)
- **Validation**:
  - Automatically matches `unit_code` against `units` table (`unit_code`).
  - Automatically resolves Command (`pkd`), Division (`ugd`), Brigade (`htv`), and Unit name (`unit`).
  - Rejects unknown unit codes and logs errors for invalid rows.
- **Response**:
  ```json
  {
    "status": "ok",
    "inserted": 42,
    "failed": 0,
    "errors": []
  }
  ```

---

### 5.4 File Management Endpoints (`/api/crud_files`)

#### `GET /api/crud_files/{file_uuid}`
- **Purpose**: Stream or download a file from `db/files/`.
- **Query Params**: `download=true` (forces attachment download instead of inline preview).
- **Response**: Binary stream with content-disposition and UTF-8 encoded filename headers.

#### `POST /api/crud_files`
- **Purpose**: Upload a new binary file.
- **Request Body**: `multipart/form-data`:
  - `file`: Binary file data
  - `entity`: Target table name (optional)
  - `entity_uuid`: Target record UUID (optional)
- **Response**:
  ```json
  {
    "status": "inserted",
    "uuid": null,
    "file_path": "a1b2c3d4e5f6.pdf",
    "original_filename": "פקודת_מבצע.pdf"
  }
  ```

---

### 5.5 Global Search Endpoint (`/api/search`)

#### `GET /api/search?q={term}&limit={limit}`
- **Purpose**: Hebrew fuzzy normalized search across all core tables.
- **Query Params**:
  - `q`: Search query string
  - `limit`: Max results (default: 50)
- **Response**:
  ```json
  {
    "query": "שליטה",
    "count": 4,
    "limit": 50,
    "results": [
      {
        "uuid": "...",
        "title": "נוהל שליטה בסד״כ",
        "description": "...",
        "entity": "תורה חילית",
        "badge": "Documents",
        "view": "torah",
        "score": 92.5,
        "reasons": ["התאמת כותרת"]
      }
    ]
  }
  ```

---

## 6. Database Architecture

### 6.1 Configuration & Storage
- Engine: **DuckDB**
- Storage file: `db/mashanet.duckdb`
- Connection protocol: In-process direct connection managed by `backend/src/db/database.py`.
- Thread locking: All queries run through Python `threading.RLock()`.

### 6.2 Schema Definition & Entities
Full schema resides in `db/schema.sql`. All primary keys are UUIDs (`gen_random_uuid()`). Soft deletes are tracked using `deleted_at timestamp`.

```sql
-- Core Access Control
create table "role" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    role varchar not null unique
);

create table "auth" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    username varchar not null,
    role_uuid uuid references role(uuid),
    unique(username, role_uuid)
);

-- Core Documents
create table "documents" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    username varchar,
    document_type_uuid uuid references document_types(uuid),
    technical_title varchar default '',   -- Stores section routing: sec:hadracha|filename.pdf
    title varchar not null,
    description varchar,
    file_path varchar,
    active boolean default true not null,
    document_date timestamp,
    documnet_date timestamp
);

-- Personnel (סגל) Dashboards
create table "segal_dashboards" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    title varchar not null,
    description varchar,
    file_path varchar,
    "order" integer,
    order_ integer,
    active boolean default true not null
);

-- Gallery (גלריה)
create table "gallery_subjects" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    title varchar not null,
    group_title varchar
);

create table "gallery_images" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    title varchar,
    description varchar,
    file_path varchar not null,
    gallery_subject_uuid uuid references gallery_subjects(uuid),
    "order" integer,
    order_ integer,
    active boolean default true not null
);

-- Heritage (מורשת)
create table "moreshet_articles" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    title varchar not null,
    kicker varchar,
    period varchar,
    period_label varchar,
    date varchar,
    deck varchar,
    image varchar,
    file_path varchar,
    image_caption varchar,
    description varchar,
    full_content text,
    author varchar,
    read_time varchar,
    "order" integer,
    order_ integer,
    active boolean default true not null
);

-- Contact & 360
create table "contact" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    title varchar not null,
    subtitle varchar,
    description varchar,
    phone_number varchar,
    email varchar,
    category varchar,
    matkal_ext varchar,
    icon varchar,
    clickable boolean default false not null,
    link_url varchar,
    "order" integer,
    order_ integer,
    active boolean default true not null
);

-- Commander Message (דבר המפקד) - supports free text or embedded PDF preview
create table "commander_message" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    title varchar not null,
    badge varchar,
    author varchar,
    letter_date timestamp,
    quote varchar,
    description varchar,
    file_path varchar,
    display_mode varchar default 'text'  -- 'text' for free-text body, 'pdf' for embedded PDF viewer
);

-- Usage and Activity Logs (ניטור שימושיות)
create table "usage_logs" (
    uuid uuid primary key default gen_random_uuid(),
    created_at timestamp default current_timestamp not null,
    updated_at timestamp default current_timestamp not null,
    deleted_at timestamp,
    username varchar not null,
    action_type varchar not null,       -- 'session_start' (site entry) | 'page_view' (navigation)
    page_name varchar,                  -- 'home', 'torah', 'koad', etc.
    details varchar
);
```

### 6.3 Database Connection Reuse & Performance Optimization
To maximize query performance and eliminate latency on screen loading:
- **Persistent Connection Reuse**: DuckDB connections are kept open under a serialized Python `threading.RLock()` in `backend/src/db/database.py`. Rather than opening and closing the database file on disk on each query (which incurred ~40ms overhead per query), connection reuse reduces query times to <1ms.
- **Single-Connection Screen Loading**: `get_screen_data` in `backend/src/services/loader.py` retrieves all required tables and relation lookups over a single shared connection session.
- **Role Permissions In-Memory Cache**: User roles retrieved via `roles_for()` are cached in memory with a short TTL (5 seconds), avoiding repeated redundant database queries during request processing.
- **Frontend SPA Response Caching**: `api.loader.loadScreen` in `frontend/src/api/axiosClient.js` caches screen datasets in memory for 30 seconds. Navigating between tabs and screens is instantaneous (0ms), while CRUD write operations (`create`, `update`, `delete`, `upload`) automatically invalidate the cache to ensure immediate data freshness.

### 6.4 SQL Injection Prevention & Security Hardening
All database write and read operations are strictly fortified against SQL injection vulnerabilities:
- **Identifier Whitelisting & Regex Validation**: Table names, junction names, and column keys are strictly validated against `^[a-zA-Z_][a-zA-Z0-9_]*$` and matched against the declared database schema (`TABLES` and table column lists). Arbitrary strings or injection payloads in table or column parameters are rejected with HTTP 400.
- **Strict Parameterization**: Every data value in `insert`, `update`, `delete`, and `sync` queries is passed exclusively as SQL bind parameters (`?`), never concatenated into raw SQL strings.
- **UUID Format Enforcement**: Record UUIDs and foreign keys are validated as standard RFC 4122 UUID strings prior to query execution.
- **Junction & File Upload Protection**: The junction sync endpoint (`POST /api/crud/{table}/sync`) and file upload routes (`/api/crud_files`) strictly validate parent/target column names and entity types against allowed database tables.

### 6.5 Database Migrations and Changes Log (`db/db_changes.sql`)
All incremental DDL schema alterations are tracked in `db/db_changes.sql`. Recent updates in Section 8 include:
- `units`: added `unit_code VARCHAR` (organizational unit code for excel import matching).
- `assessments`: added `file_path VARCHAR`, `score DECIMAL(5,1)`, and `original_filename VARCHAR`.
- `documents`: added `unit_uuid UUID` (linking debriefs to units) and `original_filename VARCHAR`.
- `segal_dashboards`: added `dashboard_date TIMESTAMP` (for chronological sorting) and `original_filename VARCHAR`.
- `gallery_images`: added `image_date TIMESTAMP` (optional photo date for ordering).
- `commander_message`, `references`: added `original_filename VARCHAR`.
- `league_scores`: added `unit_code VARCHAR` and `unit_uuid UUID`.

To execute migrations in local or production environments:
```powershell
python backend/db_tool.py -f db/db_changes.sql
```

### 6.6 Backup and Recovery
To backup the database safely without stopping readers:
1. Ensure no heavy writes are running.
2. Copy `db/mashanet.duckdb` to `db/backups/mashanet_YYYYMMDD_HHMM.duckdb`.
3. Backup uploaded files by copying the `db/files/` directory.

---

## 7. Authentication and Authorization

### 7.1 Identification Strategy & Integrated Windows Authentication (IWA)
- **Production Mode (IIS / Closed Military Environment)**:
  - Integrated Windows Authentication (IWA) using Kerberos or NTLM negotiation at the HTTP transport layer.
  - Microsoft IIS authenticates domain users against Active Directory domain controllers.
  - The reverse proxy configuration in `IIS/web.config` extracts the authenticated server variable `{AUTH_USER}` or `{REMOTE_USER}` (e.g. `CORP\s8638260`) and injects headers `x-remote-user: {AUTH_USER}` and `remote-user: {AUTH_USER}` when forwarding requests to the FastAPI backend.
  - The backend (`current_username` in `backend/src/services/auth.py`) strips the domain prefix and normalizes the sAMAccountName (e.g., `s8638260`).
- **Local Development Mode (Windows Native)**:
  - When running locally outside IIS, the backend directly detects the authenticated Windows OS user via `os.getenv('USERNAME')` or `getpass.getuser()`.
  - For example, on the local workstation, the system identifies `johna`.
  - Permissions are strictly assigned in the `auth` table: users not listed in `auth` receive no management permissions, do not see the admin button in the Navbar, and are immediately routed out if attempting to access `/admin`.
  - To assign permissions, an administrator inserts the username into the `auth` table with the desired role (e.g. `מנהלן`, `ענף תוה"ד`, `ענף תוב"ם`, etc.), exactly as in the production closed network.

### 7.2 Active Directory Validation
If `AD_SERVER` is populated in `.env`, `backend/src/services/auth.py` queries Active Directory over LDAPS using service account credentials (`AD_SERVICE_USER` / `AD_SERVICE_PASSWORD`) to extract `displayName`, `mail`, `department`, and `memberOf` group memberships.

### 7.3 Role-Based Access Control (RBAC) Matrix & Configuration
Role permissions are managed centrally in `backend/src/config.py` in the `ROLE_PERMISSIONS` dictionary, mirroring the declarative structure of `SCREEN_MAP`.
*Note: Obsolete legacy roles `admin` and `read_only` were cancelled; the sole administrative role is `מנהלן`.*

#### System and Branch Roles:
1. **מנהלן (Administrator)**: Full unrestricted read, write, edit, and delete permissions across all tables (`['*']`). Exclusively authorized to manage sensitive security and lookup tables (`auth`, `role`, `usage_logs`, `visits`).
2. **ענף תוה"ד**:
   - `updates` (עדכונים והתראות)
   - `commander_message` (דבר המפקד)
   - `documents_torah` (מסמכי תורה)
   - `documents_tachkirim` / `reviews` (מסמכי תחקירים ולמידה)
   - `moreshet_articles` (כתבות ומבזקי מורשת)
   - `moreshet_periods` (גליונות מורשת)
   - `moreshet_milestones` (כרוניקה וציוני דרך)
3. **ענף תוב"ם**:
   - `links` (לינקים למערכות)
   - `updates` (עדכונים והתראות)
   - `documents_hadracha` (מסמכי הדרכה)
   - `references` (אסמכתאות)
   - `system_versions` (גרסאות מערכת)
   - `league_scores` (ציוני מדדי משא"ן)
   - `contact` (ערוצי קשר)
   - `gallery_images` (תמונות גלריה)
4. **ענף כ"א**:
   - `updates` (עדכונים והתראות)
   - `documents_segal` (פקודות סגל)
   - `segal_dashboards` (דשבים סגל)
5. **ענף ביקורת אכ"א**:
   - `updates` (עדכונים והתראות)
   - `assessments` (ביקורות)
6. **בה"ד 11**:
   - `updates` (עדכונים והתראות)
   - `moreshet_articles` (כתבות ומבזקי מורשת)
   - `moreshet_periods` (גליונות מורשת)
   - `moreshet_milestones` (כרוניקה וציוני דרך)
7. **רמ"ד הו"ב**:
   - `documents_tachkirim` / `reviews` (מסמכי תחקירים ולמידה)

#### Backoffice Administration Partitioning (`AdminPage.jsx`):
- **Role-Filtered View**: Non-admin users strictly see only the tables assigned to their branch.
- **Admin-Only Isolation**: The user permissions table (`auth`), usage monitoring logs (`usage_logs`), and system lookup tables (`categories`, `subjects`, `domains`, etc.) are isolated under the admin-only lookups tab, accessible exclusively to `מנהלן` / `admin`.

### 7.4 Direct Link Sharing & Deep Routing
Deep link sharing allows copying permanent URLs to specific rows and items across the portal:
- **דבר המפקד**: `?view=koad&id={letter_uuid}` — auto-selects the letter and scrolls the sheet into view.
- **מאגר הידע**: `?view=torah&id={doc_uuid}` — scrolls to the document row with visual highlight.
- **הדרכה**: `?view=hatmaa&id={doc_uuid}` — scrolls to the training pack with visual highlight.
- **גרסאות מערכת**: `?view=maarachot&tab=versions&id={version_uuid}` — scrolls to the version row with visual highlight.
- **סגל**:
  - `?view=segal&tab=dashboards&id={dashboard_uuid}` — selects and scrolls to the specific dashboard/gantt.
  - `?view=segal&tab=commands&id={command_uuid}` — switches to commands tab and highlights the command.
- **תחקירים**: `?view=tachkirim&id={tachkir_uuid}` — scrolls to the debrief row with visual highlight.
- **כתבות במורשת**: `?view=moreshet&article={article_id}` — automatically opens the broadsheet reader modal for the article.


---

## 8. File and Document Management

### 8.1 Upload Workflow
1. Client selects a file via `GenericTableManager` or an upload modal.
2. Client submits `multipart/form-data` to `POST /api/crud_files`.
3. `crud_files.py` validates path safety using `safe_path()`.
4. A unique UUID filename is generated (`uuid4().hex + extension`).
5. The file is saved inside `db/files/`.
6. The filename string (e.g. `e897a65a3b2c.pdf`) is returned and stored in the corresponding table's `file_path` column.

### 8.2 Fixed Heritage Assets
To preserve official published books and memorial images across builds:
- Dedicated directory: `frontend/public/assets/moreshet/` (mirrored in `deployment_local/frontend/assets/moreshet/`).
- Heritage Book PDF: `frontend/public/assets/moreshet/moreshet_book.pdf`
- Yizkor Memorial Wall Image: `frontend/public/assets/moreshet/yizkor_wall.jpg`
- `deploy_local.bat` explicitly preserves these files during deployment using `xcopy /D /Y`.

### 8.3 Preservation of Original File Names (No UUID Display)
Across all system documents (Commander's Word, Knowledge Base, Training, Staff Directives, Debriefs & Learning, HR League, and ACA Audits):
- **On-Disk Safety**: Files are stored with secure UUIDs inside `db/files/` to guarantee zero collisions and eliminate path injection vectors.
- **Original Filename Tracking**: The uploaded filename is captured in `original_filename` / `technical_title` across all relevant tables.
- **User Presentation & Download**: The frontend helper `getDocumentDisplayName(item)` in `frontend/src/utils/fileActions.js` strips technical prefixes and UUID strings, always resolving the original uploaded name or clean document title.
- **HTTP Header Encoding**: `triggerDocumentDownload()` passes `&filename={encodedName}` to `/api/crud_files/{uuid}`, and `crud_files.py` emits RFC 5987 compliant UTF-8 `Content-Disposition` headers so the browser saves the file with its authentic name.

---

## 9. Practical Developer Maintenance Guide

### 9.1 Adding a New Screen
1. **Define Backend Data Requirement**:
   Open `backend/src/config.py` and add the screen name to `SCREEN_MAP`:
   ```python
   SCREEN_MAP['my_new_screen'] = ['documents', 'categories', 'domains']
   ```
2. **Add Data Aliases (if needed)**:
   In `backend/src/services/loader.py`, add custom mappings inside `get_screen_data`:
   ```python
   elif clean_id == 'my_new_screen':
       data['items'] = [d for d in all_docs if d.get('section_key') == 'my_key']
   ```
3. **Create Page Component**:
   Create `frontend/src/pages/MyNewScreenPage.jsx`:
   ```jsx
   import React, { useState, useEffect } from 'react';
   import { PageHeroHeader } from '../components/common/PageHeroHeader';
   import { api } from '../api/axiosClient';

   export const MyNewScreenPage = () => {
     const [items, setItems] = useState([]);
     useEffect(() => {
       api.loader.loadScreen('my_new_screen').then(res => setItems(res.data?.items || []));
     }, []);

     return (
       <div className="w-full pb-12" dir="rtl">
         <PageHeroHeader title="מסך חדש" subtitle="תיאור המסך" />
         <div className="max-w-[1140px] mx-auto px-4">
           {/* Content */}
         </div>
       </div>
     );
   };
   ```
4. **Register in Router (`App.jsx`)**:
   Import `MyNewScreenPage` in `frontend/src/App.jsx` and render conditionally:
   ```jsx
   {currentView === 'my_new_screen' && <MyNewScreenPage />}
   ```
5. **Add to Navigation Header (`Navbar.jsx`)**:
   In `frontend/src/components/Navbar.jsx`, add an item to `navItems`:
   ```javascript
   { id: 'my_screen', view: 'my_new_screen', label: 'שם הכפתור' }
   ```

### 9.2 Adding a New Database Table
1. **Add DDL to `db/schema.sql`**:
   ```sql
   create table if not exists "my_table" (
       uuid uuid primary key default gen_random_uuid(),
       created_at timestamp default current_timestamp not null,
       updated_at timestamp default current_timestamp not null,
       deleted_at timestamp,
       title varchar not null,
       description varchar,
       active boolean default true not null
   );
   ```
2. **Register in `backend/src/config.py`**:
   Add the table name to the `TABLES` tuple.
3. **Register in Admin Interface (`AdminPage.jsx`)**:
   In `frontend/src/pages/AdminPage.jsx`:
   - Fetch the table in `loadAllLookupsAndCounts`:
     ```javascript
     const [..., myTableData] = await Promise.all([..., api.crud.list('my_table').catch(() => [])]);
     ```
   - Add to `setCounts`:
     ```javascript
     my_table: (myTableData || []).length
     ```
   - Add a configuration block inside `managementConfigs`:
     ```javascript
     {
       entity: 'my_table',
       label: 'הטבלה שלי',
       title: 'ניהול רשומות הטבלה שלי',
       icon: <Database className="w-4 h-4 text-[#0f1c3c]" />,
       columns: [
         { key: 'title', label: 'כותרת', required: true },
         { key: 'description', label: 'תיאור', type: 'textarea' },
         { key: 'active', label: 'פעיל', type: 'boolean', defaultValue: true }
       ]
     }
     ```

### 9.3 Modifying the Homepage Mission & Vision Section
Open `frontend/src/pages/HomePage.jsx`:
- Edit `<section id="mission">` to change titles, mission/vision card text, and badge labels.
- Core values pillars ("האדם יקר", "מקצועיות ומצוינות", "שליחות ואחריות") can be updated directly within the lower grid.

### 9.4 Direct Database Interaction via `backend/db_tool.py`
To communicate directly with the DuckDB database without external database GUI tools:
- **Interactive SQL Shell (REPL)**:
  ```powershell
  python backend/db_tool.py
  # Or specify a custom DB path:
  python backend/db_tool.py --db-path "deployment_local/db/mashanet.duckdb"
  ```
  Commands inside the shell:
  - Any SQL query ending with `;`:
    `SELECT unit_code, pkd, unit FROM units WHERE unit_code IS NOT NULL;`
    `UPDATE units SET unit_code = '105' WHERE unit = 'גולני';`
  - `.tables` — Lists all tables in the database.
  - `.schema <table_name>` — Inspects table columns, types, defaults, and keys.
  - `.count` — Summarizes non-deleted record counts across all tables.
  - `exit` or `quit` — Exits the interactive shell.

- **Non-Interactive Query Execution**:
  ```powershell
  python backend/db_tool.py -q "SELECT count(*) FROM league_scores;"
  python backend/db_tool.py -e "DELETE FROM league_scores WHERE score < 50;"
  ```

- **Executing Migration & Batch SQL Scripts**:
  ```powershell
  python backend/db_tool.py -f db/db_changes.sql
  ```

- **Concurrency & Running Server Handling**:
  - `db_tool.py` incorporates an automatic retry mechanism with backoff (`max_retries=15`) to handle momentary file locks when the application server is active.
  - Fully supports all SQL statements (`SELECT`, `INSERT`, `UPDATE`, `DELETE`, `ALTER`, `CREATE`) as well as multi-statement external SQL files (`-f`).

*Note: `db_tool.py` is present in `backend/` and is also copied to `deployment_local/backend/` for direct access in air-gapped production environments.*

### 9.5 Managing Navigation Tabs & Sub-Tabs (`navigation_tabs`)
To customize which primary tabs and dropdown sub-tabs appear in the main navigation bar:
- Table: `navigation_tabs` (managed via **ניהול ומנהלן -> הגדרות מנהלן וערכים -> טאבים ותפריטי ניווט**).
- Columns:
  - `tab_name`: Label of the primary tab (e.g. `מורשת`, `מאגר הידע`, `צור קשר`).
  - `sub_tab_name`: Label of the sub-tab within the dropdown (leave empty for standalone primary tabs; specify for dropdown children e.g. `ספר המורשת החיילי`, `יזכור`).
  - `view_key`: Associated client route/view identifier (`koad`, `moreshet`, `moreshet_book`, `yizkor`, `torah`, `hatmaa`, `maarachot`, `segal`, `tachkirim`, `tacharut`, `contact`).
  - `order_`: Integer ordering key determining the left-to-right display sequence.
  - `active`: Boolean toggle (`true`/`false`) controlling visibility in the top navigation bar.
- The user-facing navbar (`frontend/src/components/Navbar.jsx`) dynamically synchronizes with this table. Disabling a tab or sub-tab affects only navigation rendering, preserving underlying view routing. Safe fallback to default items is maintained if the table is loading or empty.

---

## 10. Deployment and Environment Management

### 10.1 Environment Variables (`backend/.env`)
```ini
DEV_USERNAME=admin
AD_SERVER=
AD_DOMAIN=
AD_SERVICE_USER=
AD_SERVICE_PASSWORD=
AD_SEARCH_BASE=
DB_PATH=db/mashanet.duckdb
FILES_PATH=db/files
```

### 10.2 Local Deployment (`deploy_local.bat`)
Run `deploy_local.bat` from a Windows Command Prompt with administrative rights:
1. Validates Node.js and Python prerequisites.
2. Compiles React frontend via `npm run build` into `frontend/dist/`.
3. Copies static build to `deployment_local/frontend/`.
4. Copies backend sources to `deployment_local/backend/src/`.
5. Preserves existing uploaded files (`db/files/`) and database (`db/mashanet.duckdb`).
6. Preserves dedicated heritage assets (`deployment_local/frontend/assets/moreshet/`).
7. Initializes/validates DuckDB tables via `init_db.py --validate`.
8. Starts local server via `deployment_local/start.bat`.

### 10.3 IIS Production Deployment (`deploy_iis.bat`)
1. Generates complete deployment tree at `deployment_iis/`.
2. Copies `IIS/web.config` configured with URL Rewrite rules for reverse proxying `/api/*` requests to FastAPI on `127.0.0.1:8000`.
3. Configures IIS site to serve the compiled frontend as static files directly for maximum throughput.

### 10.4 Executing Database Migrations (`db/db_changes.sql`)
When database schema changes are introduced (such as new tables or new columns), run the migration script on your local or deployment DuckDB file:
```powershell
python -c "import duckdb, pathlib; conn = duckdb.connect('db/mashanet.duckdb'); conn.execute(pathlib.Path('db/db_changes.sql').read_text(encoding='utf-8')); conn.close()"
```

---

## 11. Troubleshooting Guide

### 11.1 WindowsApps Python Dummy Stub ("The system cannot find the path specified" / Exit Code 49)
- **Cause**: Windows 10/11 includes 0-byte execution aliases at `%LOCALAPPDATA%\Microsoft\WindowsApps\python.exe`. If listed before real Python in `PATH`, batch scripts invoking `python` fail silently or return exit code 49 without creating virtual environments.
- **Solution**: The deployment scripts (`deploy_local.bat`, `deploy_iis.bat`, `scripts/start.bat`) automatically detect working interpreters by testing `py -3`, `python -c "import sys"`, and `%LOCALAPPDATA%\Python\bin\python.exe` directly, falling back to copying `backend/venv` if venv creation fails.

### 11.2 Minified React Error #31 (`object with keys {uuid, title}`)
- **Cause**: An object was passed directly as a React child in JSX (e.g. `{item}` or `{command}` instead of `{command.title}` or `{command.name}`).
- **Solution**: Check the component mapping over lookup items or table cells. Ensure that only primitive strings or numbers are passed into `{child}`. In `GenericTableManager.jsx`, use the defensive wrapper:
  ```javascript
  const displayVal = typeof val === 'object' && val !== null ? val.title || val.name : val;
  ```

### 11.2 Database Lock Errors (`duckdb.IOException: Could not set lock on file`)
- **Cause**: Another Python or Uvicorn process is currently accessing `mashanet.duckdb`.
- **Diagnostic**: Run in PowerShell:
  ```powershell
  Get-Process python | Where-Object { $_.Path -like '*mashanet*' }
  ```
- **Solution**: Terminate rogue processes:
  ```powershell
  Get-Process python -ErrorAction SilentlyContinue | Where-Object { $_.Path -like '*deployment_local*' } | Stop-Process -Force
  ```

### 11.3 Documents Created in Other Sections Showing in Torah
- **Cause**: The `technical_title` column was saved without the `sec:{section}|` prefix because `real_table` resolved to the section name instead of `'documents'`.
- **Solution**: Ensure `resolve_real_table()` is used in `backend/src/services/crud.py` for all column checks, payload preparations, and relation extractions.

### 11.4 Floating Updates Bell Missing on Homepage
- **Cause**: The component previously had an early return `if (updates.length === 0) return null;`.
- **Solution**: The check has been removed in `FloatingUpdatesBell.jsx` so the bell renders unconditionally via `createPortal` to `document.body`.

---

## 12. Architecture and Data Flow Diagrams

### 12.1 Overall System Architecture
```mermaid
graph TD
    User([User Browser]) -->|HTTP 80 / 443| IIS[IIS / Reverse Proxy]
    IIS -->|Static Assets| FE[Compiled React Frontend]
    IIS -->|Rewrite /api/*| BE[FastAPI Backend :8000]
    
    subgraph Backend Services
        BE --> Auth[auth.py]
        BE --> Loader[loader.py]
        BE --> CRUD[crud.py]
        BE --> Files[crud_files.py]
        BE --> Search[search.py]
    end
    
    Auth -->|LDAPS| AD[(Active Directory)]
    Auth -->|Query Roles| DB[(DuckDB)]
    Loader -->|Read Views| DB
    CRUD -->|Read/Write| DB
    CRUD -->|Trigger Alerts| UpdatesTable[(updates)]
    Files -->|Store/Retrieve| FileStorage[(db/files/)]
    Search -->|Hebrew Fuzzy| DB
```

### 12.2 Document Creation & Virtual Table Routing Flow
```mermaid
sequenceDiagram
    autonumber
    actor Admin as Administrator
    participant UI as AdminPage / GenericTableManager
    participant API as /api/crud/documents_hadracha
    participant Engine as crud.py Engine
    participant DB as DuckDB (documents table)
    participant Updates as updates table

    Admin->>UI: Uploads file & enters title "ערכת הדרכה"
    UI->>API: POST /api/crud/documents_hadracha
    API->>Engine: db_create('documents_hadracha', payload)
    Note over Engine: resolve_real_table -> 'documents'<br/>section -> 'hadracha'<br/>technical_title -> 'sec:hadracha|file.pdf'
    Engine->>DB: INSERT INTO documents (...)
    Engine->>Updates: auto_notify_content_creation()<br/>INSERT INTO updates (title, section_key='hadracha')
    DB-->>Engine: Returns new_uuid
    Engine-->>API: { status: 'inserted', uuid: new_uuid }
    API-->>UI: Success confirmation
```

---

## 13. Developer Quick Reference

### 13.1 Key File Paths
- Application entry: `backend/main.py`
- Database schema: `db/schema.sql`
- Screen configuration: `backend/src/config.py`
- CRUD & Virtual Tables: `backend/src/services/crud.py`
- Screen Loader: `backend/src/services/loader.py`
- Frontend router: `frontend/src/App.jsx`
- Admin interface: `frontend/src/pages/AdminPage.jsx`
- Generic CRUD component: `frontend/src/components/common/GenericTableManager.jsx`
- Floating Updates Bell: `frontend/src/components/home/FloatingUpdatesBell.jsx`

### 13.2 Common Maintenance Commands
```powershell
# Rebuild frontend bundle
cd frontend
npm run build

# Validate Python syntax across all services
python -m py_compile ../backend/src/config.py ../backend/src/services/crud.py ../backend/src/services/loader.py

# Deploy to local runtime environment
cd ..
.\deploy_local.bat

# Kill lingering background python processes
Get-Process python -ErrorAction SilentlyContinue | Where-Object { $_.Path -like '*deployment*' } | Stop-Process -Force
```

---

## 14. Known Limitations and Technical Debt

1. **Embedded DuckDB Concurrency**:
   - DuckDB allows multiple readers but restricts concurrent writes to a single thread. The Python `RLock` ensures safety within a single process. If multi-worker Uvicorn processes are launched, database file locking will conflict. Keep Uvicorn workers set to `workers=1`.
2. **Document Section Schema Workaround**:
   - Section routing is currently stored inside `technical_title` using the `sec:{section}|` prefix to preserve the original database schema without migration. If a future major release permits schema modification, migrating to a dedicated `section_key varchar` column with a database migration script is recommended.
3. **Local Storage of Uploaded Files**:
   - Files are stored on the local server filesystem under `db/files/`. For multi-server load-balanced enterprise deployments, this path should be mapped to an SMB shared network drive or S3-compatible object storage.
4. **Active Directory TLS Validation**:
   - When deploying to environments with internal enterprise root certificates, verify that the local Windows machine trusts the AD LDAPS certificate authority, or configure the Python `ssl` bundle accordingly.
