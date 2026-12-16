# LexiApp 0.2 — workspace and customer assistant

## Design basis and scope

The supplied 19-page reference document shows a goals/targets dashboard and sales/work-item boards on pages 1–2, and the Customer Assistant on pages 3–6. This implementation recreates the major visible layouts (navy top bar, grouped sidebar, light/dark workspace, horizontal Kanban lanes, orange goal action and coral assistant) without claiming pixel-identical matching. Some screenshot text is too small to read reliably: stage labels, badge thresholds and demo records are implementation assumptions. The original private application repository and Figma frames are not available.

Existing customer, product, order, invoice, task, attachment, integration, authentication, Socket.IO and cron functionality is retained. The new functionality is intended for authenticated staff in the existing single-workspace model. It is not a public customer portal. Staff share catalogue, order and pipeline records as in the original starter; support conversations are owner-scoped, except escalated/resolved conversations visible to admins. Implement tenant-level access and per-customer order ownership before exposing it to external customers.

## New UI routes

| Route | Function |
| --- | --- |
| `/work-items` | Work item Kanban with filters, create/edit/delete, drag/drop and stage dropdown |
| `/sales-pipeline` | Sales opportunities, stage values and CRUD |
| `/goals` | Personal monthly sales log, configurable target, progress and badges |
| `/support` | Admin support inbox for escalated/resolved chats, replies and resolution |
| Existing routes | Retained; grouped navigation and theme switch added |

`CustomerAssistant.vue` is mounted in `layouts/default.vue`, so Ask Lexi is available across authenticated pages. It includes history, new chat, four quick actions, an expandable chat panel, helpfulness feedback, human handoff and resolution. The agent's reply appears on polling while the chat is open. A resolved conversation is read-only.

## Upgrade an existing installation (recommended)

1. Stop the frontend, API and worker. Back up the existing source, `.env`, SQLite database (normally `express-api/prisma/lexiapp.db`, but use your configured DATABASE_URL), uploaded files and configuration. Ensure the SQLite database is backed up consistently, with processes stopped. Retain your current JWT secret, seed credentials and database/storage identifiers.
2. Extract the new ZIP to a separate directory. Copy the original `express-api/.env` and database/storage files to the appropriate locations in that directory, preserving relative paths. Copy `nuxt-app/.env` if present. Merge the new example variables below into the existing environment rather than overwriting secrets. Use only your own database for this step.
3. From the updated `express-api` directory run:

   ```sh
   npm install
   npm run db:generate
   npx prisma db push
   npm run dev
   ```

   `db push` adds models and optional/defaulted catalogue fields; inspect any schema change warning and do not use `--accept-data-loss`. This is a development migration approach; prepare reviewed Prisma migrations and backups for production. Do not run demo seeding against a production database. To populate a **local demo** database with sample work items and EC40T10, run `node prisma/seed.js` after the schema update.
4. In a second terminal in `nuxt-app`, run `npm install` and `npm run dev`. In a third terminal in `express-api`, run `npm run worker` if required. Visit `http://127.0.0.1:3000` and use your current credentials.

## Fresh local installation

Node.js 22 and npm are required. In PowerShell, open the extracted `LexiApp` folder:

```powershell
cd express-api
Copy-Item .env.example .env
# Edit .env: set JWT_SECRET to a new random secret (32+ characters).
npm install
npm run db:generate
npm run db:setup
npm run dev
```

In a second terminal from the LexiApp root:

```powershell
cd nuxt-app
Copy-Item .env.example .env
npm install
npm run dev
```

In a third terminal from the LexiApp root, `cd express-api` then `npm run worker`. On macOS/Linux replace `Copy-Item` with `cp`. Open http://127.0.0.1:3000. Fresh demo login: `admin@lexiapp.local` / `LexiAppDemo!2026`. Never use these defaults in production.

## Chatbot configuration and flow

No paid AI account is required for deterministic product/order lookups, policies, history, feedback or support handoff. Set these in `express-api/.env` to enable the optional general-question AI branch:

```dotenv
SUPPORT_AI_ENABLED=true
OPENAI_API_KEY=your_own_api_key
OPENAI_MODEL=your_enabled_model_id
MONTHLY_SALES_TARGET_CENTS=18000000
```

The API key/model may alternatively be retrieved via the existing Azure Key Vault adapter. Restart Express after changing environment configuration. The frontend never receives the provider key. API calls may incur charges. `SUPPORT_AI_ENABLED` defaults to false. Only general user messages are sent to OpenAI when enabled; no database lookup data or transcript is attached. The general model is given explicit instructions not to invent store data or policies. Treat generated text as fallible; it cannot execute business actions. The assistant discloses conversation storage and asks users not to enter sensitive information. The demo does not implement automated PII detection or retention/deletion schedules; configure privacy policies and retention, audit access, and review vendor data processing before deploying. Set `SUPPORT_AI_ENABLED=false` if you do not want messages sent externally.

Configure actual approved company policy wording in `express-api/config/support-policies.json` (`shipping`, `rentalReturns`). Empty policy values return a safe not-configured response. No shipping/rental terms were supplied in the document.

Test the product flow: Ask Lexi → New chat → Check product availability → enter `EC40T10`. The seed includes the reference oven with demo stock 1; it is **not** live rental availability. Updating the product stock in Products changes subsequent answers. Order details can be checked with `ORD-1001` in the seeded local database. Talk to a person queues the chat internally; an admin must open Support inbox and respond. No email or SMS dispatch is implied. Chat history persists in SQLite.

## Backend routes (all behind existing JWT auth)

- `GET/POST /api/pipelines/:kind` (`WORK` or `SALES`)
- `PUT/DELETE /api/pipelines/:kind/:id` (delete requires admin)
- `PATCH /api/pipelines/:kind/:id/stage`
- `GET /api/goals`; `POST /api/goals/sales`
- `GET/POST /api/support/conversations`; `GET /api/support/conversations/:id`
- `POST /api/support/conversations/:id/messages`
- `PATCH /api/support/conversations/:id/status`
- `PATCH /api/support/conversations/:id/messages/:messageId/feedback`
- Admin-only `GET /api/support/inbox`, `GET /api/support/inbox/:id`, `POST /api/support/inbox/:id/reply`, `PATCH /api/support/inbox/:id/resolve`

New Prisma models: PipelineItem, SupportConversation, SupportMessage and SaleLog. Product gets defaulted brand, category and details fields. Sales goals are manual, not recognized revenue or Xero payments. Tiers use 50%/100% thresholds; adjust to approved business rules. The goal period is UTC month. Pipeline view currently limits results to the most recent 500 records; chat lists 50, inbox 100, each AI conversation 100 messages, and recent sales entries 100. Use pagination/archiving for production workloads.

## Integration scope

Pages 6–17 describe a much broader Xero implementation: OAuth 2.0 token lifecycle, incremental and backfill jobs, raw database tables, recurring invoices, payment feeds, risk analysis and reporting. This package retains the starter's basic Xero invoice-read adapter, not those production services. No live Shopify or Xero sync or separate payments microservice is added. The existing integrations screen still requires credentials, and the worker still handles overdue tasks. This is intentionally a workspace/chatbot enhancement, not a recreation of undocumented accounting rules or all seven original databases.

## Verification

- `node test/support.js` from `express-api`: 13/13 dependency-free assistant unit tests passed using a fake database; no external AI call is needed.
- All backend `.js` files passed `node --check`.
- All 23 frontend TypeScript scripts (including Vue script blocks) parsed via TypeScript transpilation without syntax diagnostics. This is not Vue template compilation or full type checking.
- `npm ping` failed with EAI_AGAIN (registry DNS unreachable); no dependencies could be installed. Prisma generation/schema push, Nuxt build, runtime API/DB and Playwright tests remain unverified.
- Once installed, run `npm test` in express-api and `npm run build` plus `npm run test:e2e` in nuxt-app (both dev servers running for E2E). Playwright includes new assistant and pipeline scenarios. Test on a disposable development database.
