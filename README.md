# LexiApp 0.2 — workspace pages + AI assistant

**New:** Work Item Pipeline, Sales Pipeline, Goals & Targets, floating Customer Assistant and administrator Support Inbox. Existing modules are retained. See [new workspace and assistant setup, upgrade and limitations](docs/WORKSPACE-AND-ASSISTANT.md) before running or migrating this version. The original starter documentation follows below.

---

# LexiApp — full-stack starter implementation

A greenfield, single-workspace business management application. Nuxt 3 SPA and Express 4 API are independent npm projects. A separate Node worker handles overdue tasks. This is not a reconstruction of the original repository: neither original code nor Figma frames were accessible. UI, modules, data model and AUD currency are proposed defaults.

## Prerequisites

- Node.js 22 LTS, npm and Git (Windows, macOS or Linux)
- Internet access to install dependencies and Playwright Chromium
- Three terminals; no Docker or separate database server required for local development

### 1. API and database

Open a terminal in the extracted `LexiApp` directory.

```powershell
cd express-api
Copy-Item .env.example .env
npm install
npm run db:generate
npm run db:setup
npm run dev
```

On macOS/Linux use `cp .env.example .env` instead. Before `db:setup`, edit `.env` and set a random JWT secret (at least 32 characters). Generate one with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`. Change the demo password before exposing the app to others. SQLite is stored at `express-api/prisma/lexiapp.db`. `db:setup` pushes the development schema and seeds a local admin and demo records; it is not a production migration command. Re-running seed preserves the existing admin password.

API: http://127.0.0.1:4000 — health: http://127.0.0.1:4000/health

### 2. Frontend

Open a second terminal in `LexiApp`.

```powershell
cd nuxt-app
Copy-Item .env.example .env
npm install
npm run dev
```

On macOS/Linux use `cp .env.example .env`. Open http://127.0.0.1:3000. Use the exact host `127.0.0.1` to match CORS (if using localhost, change FRONTEND_ORIGIN and API base as appropriate). The postinstall script prepares Nuxt and downloads Chromium. If the browser installation fails, resolve Playwright OS prerequisites and run `npx playwright install chromium`.

Default **local demo** login (if you retained the example seed credentials):

- Email: `admin@lexiapp.local`
- Password: `LexiAppDemo!2026`

### 3. Worker

Open a third terminal in `LexiApp`.

```sh
cd express-api
npm run worker
```

The worker checks OPEN tasks every minute and marks past-due tasks OVERDUE. The API polls the shared database event table and broadcasts changes over authenticated Socket.IO connections. The worker does not need its own HTTP port.

## Upgrading an existing installation (preserve your data)

This release changes the application branding and default technical identifiers. If you already have an installation, do not overwrite your live `.env` or database with the example settings.

1. Stop the API, frontend and worker. Back up your SQLite database (including any WAL/SHM files if present), `express-api/uploads`, and both `.env` files. Copy existing data and environment files to the new project or merge the changed source into the old working directory.
2. Keep `DATABASE_URL` pointing at the existing database, or rename/copy the backed-up database to `prisma/lexiapp.db` and set `DATABASE_URL="file:./lexiapp.db"`. Keep your JWT secret and integration credentials. If using Azure storage, keep the existing `AZURE_STORAGE_CONTAINER` until all existing blobs have been migrated; changing only the name will make previous attachments unavailable.
3. To rename the existing demo administrator, run `npx prisma studio` from `express-api` after installing dependencies and generating Prisma Client. In the User model, edit the existing administrator's `name` to `LexiApp Admin` and, optionally, the `email` to `admin@lexiapp.local` (only if unused). Leave the ID, role and password hash unchanged. Set `SEED_EMAIL` to match the account if you later run the seed script. Existing passwords are not reset by the rebrand.
4. Restart both apps and worker using the usual commands. Sign in again: the JWT issuer/audience and browser session keys have changed, so old sessions are no longer accepted. Existing user credentials still work unless you explicitly changed them.

For a fresh installation, use the new example configuration and demo credentials above.

## Implemented workflows

- Sign in/out, session restoration, protected routes, JWT expiry, administrator-only deletes and provider operations.
- Dashboard with paid invoice totals, counts, recent orders, Chart.js bar chart and ECharts outstanding-task indicator.
- Customers, products, orders, invoices and tasks: paginated list, create, edit and delete (admin). Customer relationships enforced by Prisma. Order and invoice amounts are manually entered, not derived from line items. Currency values are integer cents. Rich text task descriptions use TinyMCE, client DOMPurify and server sanitization.
- CSV, XLSX and PDF export of the current table page (not all records); CSV formula escaping.
- FilePond PNG/JPEG/PDF upload (10 MB limit), authenticated download, local or Azure Blob storage. Files list shows the latest 100 items.
- Integration status and live operations after credentials are configured: Shopify product read, Xero invoice read, Twilio SMS send, OpenAI response generation. No provider credentials or external calls required for core local workflows.
- Separate scheduled worker, database change events and real-time UI refresh. Events are invalidations, not a guaranteed-delivery broker.

## Architecture

```text
nuxt-app (Vue 3 / Nuxt 3, port 3000)
   | REST + JWT             ^ Socket.IO change events
   v                        |
express-api (Express 4, port 4000)
   | validation / auth / services / repositories
   v
Prisma -> SQLite (development database) <- cron worker
   |
   +-- Local uploads or Azure Blob Storage

Express -> Shopify / Xero / Twilio / OpenAI
        -> Azure Key Vault (optional provider secret retrieval)
```

The seven business repository modules are User, Customer, Product, Order, Invoice, Task and Attachment. Event is an auxiliary persistence model. Your original seven database layers were not specified, so these are seven proposed repository boundaries, not seven physical databases. Nuxt never connects to the database and does not sign or validate JWTs; authentication authority stays in Express. This intentionally avoids putting Prisma or signing secrets in the browser.

## API summary

All `/api/*` routes except login require `Authorization: Bearer <token>`.

| Method | Route | Purpose |
|---|---|---|
| GET | `/health` | DB connectivity |
| POST | `/api/auth/login` | `{email,password}` -> `{user,token}` |
| GET | `/api/me` | Current profile |
| GET | `/api/dashboard` | Counts and aggregates |
| GET / POST | `/api/{customers,products,orders,invoices,tasks}` | List / create |
| GET / PUT / DELETE | `/api/{resource}/:id` | Read / full update / admin delete |
| GET / POST | `/api/attachments` | List / multipart upload (`file`) |
| GET | `/api/attachments/:id/download` | Private download |
| GET | `/api/integrations` | Admin configuration status |
| GET | `/api/integrations/shopify` | Read products |
| GET | `/api/integrations/xero` | Read invoices |
| POST | `/api/integrations/twilio` | `{to,message}` (sends a real SMS) |
| POST | `/api/integrations/openai` | `{prompt}` |

List parameters: `page` (default 1), `limit` (default 25, max 100). Example customer body: `{"name":"Alex","email":"alex@example.test","company":"Example Co","status":"ACTIVE"}`. PUT expects the full writable object, not a partial update. Zod rejects unknown fields. Delete returns HTTP 204; validation returns 400; duplicate keys return 409; missing records return 404.

## Integrations and licensing

See `docs/INTEGRATIONS.md`. FontAwesome Free is installed as the fallback, since no Pro registry token or license was provided. TinyMCE is locally bundled and configured for GPL mode; ensure your distribution is compatible, or obtain a commercial license and configure it. QRCode, marked and EJS are reserved dependencies (no implemented workflow uses them yet); MD5 is intentionally omitted, especially for passwords. The frontend does not have jsonwebtoken or Prisma dependencies because their responsibilities are server-side.

## Testing

API custom test runner:

```sh
cd express-api
npm test
```

Browser test (requires seeded API running; run only against disposable local demo data):

```sh
cd nuxt-app
npm run test:e2e
```

The Playwright test signs in, creates a uniquely named customer and deletes it. It assumes the example admin is available (or supply SEED_EMAIL and SEED_PASSWORD in the test process environment). `npm run build` in `nuxt-app` creates a production build. `npm run preview` previews that build; configure API URL and origin for your deployment.

## Verification and production readiness

Source checks performed in the generation environment: `node --check` for API JavaScript and TypeScript parser checks for frontend script blocks. npm registry DNS was unavailable; dependencies were not installed, Prisma generation/database setup were not executed, Vue templates and production build were not compiled, tests were not run, and live providers were not tested. No lockfiles were generated. Run the commands above, review failures and pin reviewed dependencies before deployment. This is a starter codebase, not a tested production release.

Before production: replace SQLite with a managed database such as PostgreSQL (update provider, schema migration and deployment configuration); implement durable event retention, multi-instance worker coordination and appropriate retry/dead-letter handling; add tenant isolation and granular authorization (this version is a shared single workspace); harden session handling (prefer secure HttpOnly cookies or a BFF, CSP, refresh/revocation); set TLS, secret rotation, audit logging, monitoring, backups and malware scanning; review dependency vulnerabilities and licenses (especially legacy npm XLSX package); build robust integration OAuth/token refresh, webhook verification, synchronization/idempotency and pagination; add order lines, tax rules, payment reconciliation and domain-specific business validation as required. Do not expose demo accounts or raw integration response views to untrusted users. The actual Figma flow and business requirements must be supplied before claiming feature completeness or pixel parity.


## CRM workspace update
See [CRM workspace installation and migration](docs/CRM-WORKSPACE-UPDATE.md) for the new Sales Pipeline, Leads Funnel, Future Requirements, Work Item Pipeline, Contacts, Sales Analytics and opportunity pages.
