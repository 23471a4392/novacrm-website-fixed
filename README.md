# NovaCRM — Customer Relationship Management Platform

A responsive, modular ES-Module CRM application built with HTML, CSS, vanilla JavaScript, and a zero-dependency Node.js REST HTTP server (`server/index.js`).

## Requirements

- **Node.js `>= 18`** (native ESM, `crypto`, `http`, Jest test runner)
- Modern evergreen browser with ES Modules and `localStorage` support
- Optional: Docker & Docker Compose for containerized deployment (`Dockerfile`, `Dockerfile.api`, `docker-compose.yml`)

## Included Capabilities

- **Executive Dashboard:** KPI stat cards, pipeline stage conversion chart, urgent tasks, closing deals, and recent activity feed
- **Contacts & 360° Drawer:** Searchable/sortable directory, multi-filter toolbar, bulk status updates, lead scoring, duplicate clustering, email template previews, and pinned notes
- **Kanban Sales Pipeline:** Drag-and-drop deal columns (`Lead` → `Qualified` → `Proposal` → `Negotiation` → `Won`), optional `Lost` stage view, weighted forecasting, and win/loss capture
- **Tasks, Accounts, Products & Campaigns:** Priority task checklists with overdue alerts, B2B account health & tiering, tiered volume SKU pricing (`10+` / `50+` discounts), and marketing ROI / CPL tracking
- **CPQ Quotes & SLA Support Tickets:** Multi-line proposal builder with discount/tax math + printable quote preview; ticket severity SLA due-date alerts + quick resolution workflow
- **Command Palette & Shortcuts:** `Ctrl+K` / `Cmd+K` instant record jump, `/` search focus, `n` quick-create, `g+<key>` chords, and `?` shortcut help modal
- **REST API & Offline Sync Queue:** Full REST endpoints under `/api/*` with timing-safe HMAC session tokens, 4-role RBAC enforcement, rate limiting, atomic JSON persistence, and automatic offline mutation queueing
- **Import / Export & Audit Trail:** Formula-safe CSV exports (`sanitizeCsvCell`), dry-run CSV import validator, FNV-1a checksummed workspace JSON backup/restore, and field-level diff audit logs

## Setup & Installation

```bash
cd NovaCRM_Website_fixed
npm install   # Installs Jest devDependencies for running the automated test suite
```

No runtime npm dependencies are required for either the static frontend or the Node.js REST server.

## Running the Application

### Option A — Full-Stack Node.js Server (Frontend + REST API)

```bash
npm run start:api
```

Open `http://127.0.0.1:8787` (serves both `index.html` and `/api/*`). Optional runtime environment settings: `PORT`, `HOST`, `NOVACRM_DATA_FILE`, `NOVACRM_AUTH_SECRET`, and `NOVACRM_CORS_ORIGIN`.

### Option B — Static Frontend Only (LocalStorage Offline Mode)

```bash
python3 -m http.server 8000
# or
npm start
```

Open `http://localhost:8000`. All mutations persist automatically in Schema v2 `localStorage`.

### Option C — Docker & Docker Compose

```bash
docker compose up --build
```

Runs the static web frontend and REST API service (`Dockerfile` + `Dockerfile.api`).

## Build & Verification

```bash
npm run lint     # Syntax & security hygiene check across JS/MJS sources
npm run build    # Generates SHA-256 asset manifest in dist/build-manifest.json
npm test         # Runs Jest across tests/ and __tests__/ with coverage
npm run verify   # Full lint + build + test gate
```

## Documentation Map

- [Architecture Overview](docs/ARCHITECTURE.md)
- [REST API & RBAC Reference](docs/API.md)
- [Schema v2 & Synthetic Data Catalogs](docs/DATA.md)
- [User Guide & Keyboard Shortcuts](docs/USER_GUIDE.md)
- [Contributing Guidelines](CONTRIBUTING.md)
- [Feature Inventory](FEATURES.md)

## Proprietary Notice

Proprietary — All rights reserved. `UNLICENSED`.
