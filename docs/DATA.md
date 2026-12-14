# Data Catalogs & Schema v2 Reference

Synthetic CRM datasets and policy rulesets ship under `assets/data/` for demonstrations, load testing, and on-demand catalog starter packs (`assets/services/catalogService.js`).

> All records under `assets/data/` are synthetic demonstration data. Not real customer data.

## Workspace Schema v2 (`assets/utils/storage.js`)

| Collection | Primary Identifier | Key Fields |
|---|---|---|
| `contacts` | `id` | `name`, `company`, `email`, `phone`, `status`, `owner`, `source`, `tags`, `score` |
| `deals` | `id` | `title`, `contactId`, `company`, `value`, `stage`, `probability`, `owner`, `closeDate`, `lossReason` |
| `tasks` | `id` | `title`, `priority`, `status`, `due`, `owner`, `relatedTo`, `notes` |
| `accounts` | `id` | `name`, `industry`, `region`, `revenue`, `employees`, `website`, `owner` |
| `products` | `id` | `sku`, `name`, `category`, `price`, `active`, `description` |
| `campaigns` | `id` | `name`, `channel`, `status`, `budget`, `leads`, `startDate`, `goal` |
| `quotes` | `id` | `quoteNumber`, `title`, `dealId`, `company`, `status`, `items`, `discountPercent`, `taxPercent`, `subtotal`, `total` |
| `tickets` | `id` | `subject`, `company`, `severity`, `status`, `assignee`, `slaDue`, `resolutionNote` |
| `notes` | `id` | `entityType`, `entityId`, `author`, `body`, `pinned`, `createdAt` |
| `activities` | `id` | `type`, `text`, `time`, `createdAt` |
| `auditLog` | `id` | `timestamp`, `actor`, `role`, `action`, `entityType`, `entityId`, `summary`, `diff` |

## Synthetic Catalog Volumes (`assets/data/`)

| File | Export | Rows | Purpose |
|---|---|---:|---|
| `contacts_catalog.js` | `CONTACTS` | 2,500 | Paginated B2B contact seed pool |
| `deals_catalog.js` | `DEALS` | 2,200 | Pipeline opportunities across all 6 stages |
| `tasks_catalog.js` | `TASKS` | 2,000 | Priority & SLA task queue |
| `activities_catalog.js` | `ACTIVITIES` | 1,800 | Chronological engagement log |
| `products_catalog.js` | `PRODUCTS` | 1,500 | Multi-category SaaS/service SKUs |
| `accounts_catalog.js` | `ACCOUNTS` | 1,200 | Enterprise, Mid-Market, and SMB firmographics |
| `campaigns_catalog.js` | `CAMPAIGNS` | 1,000 | Multi-channel budget & lead attribution records |
| `crm_rules_01.js` – `crm_rules_20.js` | `RULES` | 20 files | Declarative policy rules evaluated by `assets/services/rulesEngine.js` |
