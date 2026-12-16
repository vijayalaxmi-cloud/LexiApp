# LexiApp — Sales Pipeline update

## Scope and source
Figma file access was denied for the connected account. The implementation is provisional and based on the actual Sales Pipeline screenshot embedded in the earlier `flexi_doc (2).docx`, page 1 (image3.png). No Figma design context, assets, linked frames or interactions were retrieved. This is not a pixel-perfect conversion of the Figma file. The screenshot shows Mission Control, search, Pipeline/Owner/Team/Tag/Stage selectors, List/Kanban buttons and the six stages below. New/edit form, list view, creation button, drag/drop behavior, date and age interpretation, single text team/tag metadata and mobile/dark layout are implementation choices, not verified Figma states. Existing LexiApp shell and assistant are unchanged. No LexiShield code is included.

## Changed files (copy over the existing workspace-ai project)
- `nuxt-app/pages/sales-pipeline.vue` — standalone sales board, scoped styles, filters, list mode and CRUD using existing useApi/useLive.
- `express-api/src/workspace.js` — three new sales stages, optional team/tag metadata, sales cursor pagination; WORK route retains its old behavior.
- `express-api/prisma/schema.prisma` — additive team/tag fields with empty defaults.
- `nuxt-app/tests/sales-pipeline.spec.ts` — end-to-end regression test.
- `docs/SALES-PIPELINE-UPDATE.md` — this guide.

## Upgrade on Windows
Stop frontend and backend. Back up your database and `.env` files. Copy the four source/test files to the same relative paths. This is based on LexiApp workspace-ai v0.2; if you customized these files, merge rather than blindly overwrite. Do not replace your existing database or rerun seed on your business database.

In the Express directory:
```powershell
npm run db:generate
npx prisma db push
npm run dev
```
Review Prisma's proposed changes; do not accept unexpected destructive changes or use `--accept-data-loss`. For production use a reviewed migration rather than db push.

In a separate terminal in the Nuxt directory:
```powershell
npm run dev
```
Open http://127.0.0.1:3000/sales-pipeline and sign in with your existing account.

## Stage mapping
The screenshot shows LEAD, CONTACTED, QUALIFIED, QUOTE_QUEUE, QUOTE_NOT_ENGAGED and QUOTE_ENGAGED. The previous code instead used QUOTE_SENT, QUOTE_NOT_ACCEPTED and QUOTE_ACCEPTED. Those old stages have different business meanings and must not be automatically renamed. The new board displays additional legacy lanes only when they contain records (or while a legacy stage is selected in the editor); move each record after reviewing its real status. The backend still accepts the legacy stages for backward compatibility. New leads default to LEAD. No records are automatically converted or deleted.

## Test
With the backend running against a seeded local test database, run from nuxt-app:
```powershell
npx playwright test tests/sales-pipeline.spec.ts
```
Check the six main lanes, stage count/value totals, search and filters, list mode, drag/drop and reload persistence. Existing Work Item Pipeline and chatbot remain on their own routes. This test assumes admin demo credentials or equivalent SEED_EMAIL/SEED_PASSWORD supplied to the test runner.

## Verification limitations
Backend Node syntax check and TypeScript transpile diagnostics passed. Nuxt dependencies / Vue compiler and Playwright are not installed in the execution environment, so full build, rendered comparison, Prisma migration, browser behavior and end-to-end test have not been verified. Figma access must be granted for full design fidelity and all prototype states.
