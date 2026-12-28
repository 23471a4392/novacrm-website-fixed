# NovaCRM Feature Map

## Customer & Account Management
- Contact CRUD directory with sorting, pagination, bulk status actions, and lead scoring (`computeLeadScore`)
- Contact 360° drawer with linked company deals, merge-tag email outreach previews, and pinned notes
- Account directory with Industry/Region filters, tiering (`Enterprise`, `Mid-Market`, `SMB`), and relationship health meters
- Safe contact and account duplicate clustering + record merge (`dedupeMergeService.js`)

## Revenue, Pipeline & CPQ
- Drag-and-drop Kanban pipeline board (`Lead`, `Qualified`, `Proposal`, `Negotiation`, `Won`, toggleable `Lost`)
- Deal 360° drawer with interactive stage buttons, win/loss reason tracking, and linked quotes
- Quota attainment, stage conversion funnel, loss reason aggregation, and sales velocity forecasting (`pipelineForecastService.js`)
- CPQ multi-line Quote builder with discount %, tax %, printable client proposals, and print stylesheet

## Operations, Support & Marketing
- Priority-sorted Tasks queue with overdue flagging and one-click completion toggles
- Support Tickets queue with business-day severity SLA calculations, breach alerts, and resolution workflow
- Product catalog with tiered volume pricing previews (`10+` and `50+` unit discounts)
- Marketing Campaigns tracker computing Cost Per Lead (CPL) and estimated ROI

## Platform, Security & Backend API
- Node.js HTTP REST API across all CRM entities plus `/api/notes`, `/api/activities`, `/api/import/*`, `/api/export/:entity`, `/api/analytics`, `/api/search`, and `/api/audit`
- Role-Based Access Control (`Admin`, `Manager`, `Rep`, `Viewer`) and timing-safe HMAC-SHA256 bearer sessions
- XSS HTML entity encoding, prototype-pollution stripping, CSV formula-injection neutralization, CSP headers, and per-IP rate limiting
- Reactive store with undo/redo history, LRU search debouncing, command palette (`Ctrl+K`), keyboard chords, light/dark themes, and offline sync queue
