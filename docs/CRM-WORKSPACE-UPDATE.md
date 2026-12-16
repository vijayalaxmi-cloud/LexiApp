# LexiApp — screenshot-based CRM workspace

This release is based on the eleven supplied screenshots, not on a direct Figma export. It preserves the existing Nuxt/Express/Prisma application, AI customer assistant, existing business modules and integration adapters. It does not include the separate LexiShield project. The dark blue to green gradient, white navigation, purple deal values, responsive horizontal lanes, drawers, and forms are recreated with native Vue components and CSS. No screenshot is used as a UI background.

## Pages and interactions

- `/sales-pipeline`: Future Req, Digital Lead, Contacted, Qualified Lead, Quote Queue, Quote Engaged, Ready to Close, Ready to Despatch, Won/Lost. Search, owner/team/tag filters, lane filter, sorting, list and board, drag and drop, edit, close as Won or Lost.
- `/leads-funnel`: Inbound Phone Calls, Meta Ads, Google Ads, Organic Search (and Unassigned for unclassified digital/legacy leads). The board is a filtered view of the same sales records, not duplicate records; dragging changes lead source, not sales stage.
- `/future-requirements`: Short Term, Long Term (and Unspecified when needed). Only opportunities in Future Req appear; moving between lanes changes the horizon, not the main stage.
- `/work-items`: Awaiting Accept, In Progress, Blocked, Returned, Completed. Click a card to open its checklist/actions. Completion rejects unfinished checklist items. Legacy records with empty checklists remain editable.
- `/opportunities/:id`: full opportunity detail, milestones, activities, linked work items. A card opens a drawer first; View CRM opens the full page. Email button opens the default mail client; logging an email is a note, not mail delivery.
- `/sales-analytics`: actual open pipeline value, stage counts, current-stage age, won-deal ranking, tag counts and won/closed ratios. The period filter uses creation dates. Historical funnel conversion, historical benchmarks and quota attainment are not supplied by the existing database; the UI explicitly labels current-state calculations. No fake percentage growth is displayed.
- `/sales-activity`: recent opportunity updates, work items, calendar and goals navigation. Calendar is a month viewer, not a synchronized calendar or scheduling system.
- `/contacts`: full contact records created via the Add menu (multiple phones, emails, websites, address, company, owner). Existing basic customers remain accessible at `/customers`. New contact creates a Customer and CrmContact transactionally. `/organizations` groups contacts by free-text company; there is not yet a standalone organization entity or validation against ABN registry.
- Top bar: Add menu, notifications (open work count), search, separate light/dark theme. Task menu navigates to existing Tasks page. No real external message sending or new Shopify/Xero integrations.

## Existing installation (Windows PowerShell)

1. Stop both frontend and backend. Back up the whole existing project including `express-api/.env`, the SQLite database (see `DATABASE_URL`, usually `express-api/prisma/lexiapp.db`), uploads and frontend `.env`.
2. Unzip the **update-only archive** and copy the enclosed `LexiApp` files over the matching project paths. It does not contain `.env`, database files or node_modules. Keep your existing settings. If using the complete archive instead, extract into a new directory and copy your existing configuration/database only after backup.
3. Backend:

```powershell
cd LexiApp/express-api
npm install
npm run db:generate
npx prisma db push
npm run dev
```

If Prisma asks to accept data loss, stop and inspect the migration; do not use `--accept-data-loss`. The schema adds fields/tables and retains legacy stages. Existing records are not automatically reclassified.

4. In another terminal:

```powershell
cd LexiApp/nuxt-app
npm install
npm run dev
```

5. Open `http://127.0.0.1:3000/sales-pipeline`. Use the existing login. Default CORS origin is `http://127.0.0.1:3000`, not `localhost`; keep URL and environment consistent. Node 22+ is required.

## Optional demo records

Run `npm run db:demo:crm` from `express-api` only in a development database. It adds fictional screenshot-inspired opportunities and work items tagged `CRM Demo`; it avoids updating existing data. Demo figures are illustrative and kept within the existing API's AUD $10 million maximum per opportunity (Prisma Int cents), so the very large screenshot values are not copied literally. Fresh development seed uses the new demo only if the pipeline table is empty. For a fresh install copy `.env.example` to `.env`, set strong JWT_SECRET and seed credentials, then run `npm run db:setup` in the backend. See the existing README for frontend and integrations configuration. Do not seed demo records in production.

## Testing

- `npm run test:crm` (backend): dependency-free policy tests.
- `npm run test:support` (backend): existing chatbot tests.
- With both apps running and browser installed: `npm run test:e2e` (frontend).
- Manual smoke: add lead with Meta Ads source, move it to Google Ads in Leads Funnel, reload, inspect same record in Sales Pipeline; create Future Req and set Short Term, move to Long Term; open a work card, accept it, attempt complete with incomplete checklist, mark remaining checks and complete; close a deal Won/Lost and check dashboard; add contact and open its details.

## Limitations / checks

Ten CRM policy tests and thirteen existing chatbot tests passed in the build environment. Backend JS syntax and frontend TS script syntax were checked; HTML tag balance checked. npm registry DNS failed (EAI_AGAIN), so Vue template compilation, full browser E2E tests, Prisma schema generation/migration and database runtime are NOT verified here. This is an implementation candidate, not a pixel-perfect or production-ready release. Navigation is adapted to preserve existing modules. Existing shared staff access model remains unchanged; public customer portal and multi-tenant access isolation are out of scope. The supplied screenshots do not establish exact Figma fonts, underlying assets, or every interaction.
