# NovaCRM REST API Reference

The NovaCRM Node.js backend (`server/index.js`) provides a zero-dependency HTTP JSON API alongside static frontend hosting (`npm run start:api`).

## Authentication & RBAC Headers

Requests under `/api/*` resolve the caller identity and RBAC role (`Admin`, `Manager`, `Rep`, `Viewer`) in priority order:

1. `Authorization: Bearer <hmac-token>` issued by `POST /api/auth/token` (verified with timing-safe HMAC-SHA256)
2. Fallback `X-NovaCRM-Role` header for local trusted development environments

All mutating endpoints enforce `assertAllowed(role, resource, action)` from `assets/core/rbac.js` and return `HTTP 403` when unauthorized.

| Role | Contacts / Deals / Tasks / Quotes / Tickets | Accounts / Products / Campaigns | Notes / Activities | Audit Log / Reset |
|---|---|---|---|---|
| `Admin` | Full access (`*`) | Full access (`*`) | Full access (`*`) | Full access |
| `Manager` | Read, Create, Update, Delete, Export (Contacts import) | Read, Create, Update (Accounts export) | Read, Create, Update, Delete notes | Audit read |
| `Rep` | Read, Create, Update (Contacts export) | Read | Read, Create, Update notes | Denied (`403`) |
| `Viewer` | Read-only | Read-only | Read-only | Denied (`403`) |

## Core CRM Entity Endpoints

Every collection follows consistent REST CRUD semantics powered by `server/routes/crudFactory.js`:

- `GET /api/{resource}` — List filtered records
- `GET /api/{resource}/:id` — Fetch single record (`404` if missing)
- `POST /api/{resource}` — Sanitize input, validate schema (`422` on error), persist atomically, and append audit trail (`201`)
- `PUT /api/{resource}/:id` — Merge & validate updates (`200` / `404` / `422`)
- `DELETE /api/{resource}/:id` — Remove record and record deletion diff (`200` / `404`)

Supported `{resource}` collections:

| Endpoint Base | Route Module | Query Filters & Special Behavior |
|---|---|---|
| `/api/contacts` | `server/routes/contacts.js` | Filter by `status`, `owner`, `tag`, `q`; enriches computed lead score |
| `/api/deals` | `server/routes/deals.js` | Filter by `stage`, `owner`, `q`; validates stage probability bounds (`0–100`) |
| `/api/tasks` | `server/routes/tasks.js` | Filter by `priority`, `status`, `owner`; priority & SLA deadline validation |
| `/api/accounts` | `server/routes/accounts.js` | Filter by `industry`, `region`, `q`; enriches tier classification |
| `/api/products` | `server/routes/products.js` | Filter by `category`, `active`; SKU lookup & tiered unit pricing |
| `/api/campaigns` | `server/routes/campaigns.js` | Filter by `channel`, `status`, `q` |
| `/api/quotes` | `server/routes/quotes.js` | Computes subtotal, discount, tax, and grand total on write |
| `/api/tickets` | `server/routes/tickets.js` | Auto-calculates business-day SLA due date based on severity |

## Notes, Activities & Bulk Import/Export

- `GET /api/notes?entityType=contact&entityId=1` — Ordered notes (pinned first, newest second)
- `POST /api/notes` — Attach note (`{ entityType, entityId, body, pinned }`)
- `POST /api/notes/:id/pin` — Toggle pinned status
- `DELETE /api/notes/:id` — Delete note (`Admin` / `Manager`)
- `GET /api/activities?type=Call` — List chronological activity events
- `POST /api/activities` — Log call, meeting, email, or demo event
- `POST /api/import/preview` — Dry-run RFC-4180 CSV parser validating rows and reporting duplicates without mutating storage
- `POST /api/import/commit` — Import valid rows while skipping duplicates and writing an audit log entry
- `GET /api/export/:entity` — Download formula-injection-protected (`sanitizeCsvCell`) `text/csv` attachment

## System, Search, Analytics & Governance

- `GET /api/health` — Service readiness and entity counts (`{ ok: true, schemaVersion, counts }`)
- `POST /api/auth/token` — Exchange `{ name, role }` for a signed session bearer token
- `GET /api/analytics` — Executive KPIs, pipeline stage funnel, owner leaderboard, and quarterly forecast
- `GET /api/search?q=term&types=contacts,deals&limit=20` — Ranked cross-entity search
- `GET /api/audit?entityType=deals&action=update` — RBAC-guarded field-level diff log
- `GET /api/workspace/export` — Download schema-v2 workspace JSON snapshot with FNV-1a checksum
- `POST /api/workspace/reset` — Admin-only workspace reset to default seed data

## Security & Error Conventions

- Responses include `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and strict `Content-Security-Policy`.
- Request bodies above `1 MiB` return `413 Payload too large`; malformed JSON returns `400 Invalid JSON payload`.
- Per-IP sliding window rate limiter enforces `429 Too many requests` upon threshold exhaustion.
