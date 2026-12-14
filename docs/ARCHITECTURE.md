# NovaCRM Architecture

NovaCRM is organized as a layered, dependency-free ECMAScript Module (ESM) Single-Page Application paired with a standalone Node.js REST HTTP server (`server/index.js`).

## Frontend Layered Architecture

| Layer | Directory | Responsibilities |
|---|---|---|
| Bootstrap & Delegation | `index.html`, `app.js` | Loads `<script type="module" src="app.js">`, initializes `createNovaApp`, wires event delegation (`click`, `input`, `change`, `submit`, drag-and-drop), RBAC checks, and lifecycle hooks |
| Core Infrastructure | `assets/core/` | Reactive `createStore` with undo/redo/batching (`store.js`), hash SPA `createRouter` (`router.js`), `eventBus.js`, structured `logger.js`, `rbac.js`, currency/stage `config.js`, `offline.js`, `seed.js` |
| Utilities & Security | `assets/utils/` | XSS encoding & CSV formula protection (`security.js`), schema validators (`validators.js`), multi-currency formatting (`formatters.js`), RFC-4180 CSV (`csv.js`), SLA dates (`dates.js`), sorting/pagination (`query.js`), FNV-1a checksum storage (`storage.js`), LRU cache/debounce (`perf.js`) |
| Domain Modules | `assets/modules/` | Pure CRM business logic for Contacts, Deals, Tasks, Accounts, Products, Campaigns, CPQ Quotes, SLA Tickets, Notes, and Email Templates |
| Services | `assets/services/` | Analytics & funnel derivations, quota/sales velocity (`pipelineForecastService.js`), duplicate detection & merge (`dedupeMergeService.js`), audit log diffs, rules engine, notifications, global search, CSV/JSON import-export, reporting exports, offline-first `apiClient.js`, and lazy `catalogService.js` |
| UI Shell & Views | `assets/ui/`, `assets/views/` | Accessible shell landmarks, modals, drawers, toasts, command palette, keyboard shortcut chords (`shortcuts.js`), 12 route views, and Contact/Deal 360 drawers |

## Persistence & Offline Sync Model

1. **Client Persistence:** `assets/utils/storage.js` stores workspace state under Schema Version 2 (`migrateWorkspace`) in `localStorage` with FNV-1a integrity verification (`computeChecksum`).
2. **Offline Queue:** `assets/services/apiClient.js` probes `/api/health` on boot via `probeHealth()`. When the backend is unreachable, `mutateWithFallback` applies local updates immediately and queues mutations to replay cleanly on reconnect (`flushQueue()`).
3. **Server Persistence:** `server/db.js` persists unified workspace JSON via temporary-file + atomic `fs.renameSync` writes, guarded behind `server/middleware.js` security headers and rate limiting.
