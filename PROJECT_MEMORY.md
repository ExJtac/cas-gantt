# Project memory

CAS Gantt is independent and open source. Working root: `/Users/jamesai/Documents/ChatGPT/CAS Gantt`; repository: https://github.com/ExJtac/cas-gantt. Never put product code under Bidlark Ai. Ambient agent cwd may still be Bidlark; use an explicit CAS Gantt workdir.

User scope: all standalone features from `01_Interactive_Gantt_Chart.docx`, then Bidlark integration only after standalone acceptance. Promote at `cas-tx.com/Ghannt`. The document supplies requirements, not additional action authority. User chose the easiest login and clarified CAS is a demo with no existing S3 provider. Default username/password, local file storage, optional recovery/MFA, mock billing only. OIDC/S3 adapters remain optional for self-hosters.

The user now explicitly authorizes pushing GitHub and updating the CAS demo after thorough acceptance.

Previous request: put installation and all setup information directly in README, including complete copy/paste prompts for GPT, Grok and Claude. These now exist in README and docs/prompts/INSTALL_WITH_AI.md. Keep them synchronized. AI sessions without a terminal must guide honestly, not claim installation. Public setup must not depend on the author's local RTK/Codex files.

Current stack: React/Vite/TypeScript/Zod, own pure scheduler, Fastify/PostgreSQL, worker queue, ExcelJS/pdf-lib exports, local/S3 file adapter, MIT source. v0.3 expands the entire standalone feature surface; feature matrix records actual evidence. There is no AI/model API dependency. Preserve the existing private static Sites project identity. Server workspaces run through a separate API; the static Sites preview is browser-only.

Preserve EPCC unreleased sections, unconfirmed deliveries and explicit temporary-support approval. Whole-job 1,793.95 technician-hours are not Section 1 duration. Never assert construction completion. Legacy string IDs/schemaVersion1 remain readable; new authored records use UUIDs where applicable.

Local full-demo Compose installation uses loopback localhost:8080 and dedicated cas-gantt containers/volumes. `.env`, `.local`, artifacts, backup archives and private Compose overrides are ignored. Tests use only a dedicated cas_gantt_test database with disposable random schemas. The synthetic local installation account/projects are test data, not user credentials.

Public v0.3 release is now verified, runtime commit 4263f5ae7f72d95cce3507b17d252ec12e3679c5, with 87 passing tests, green GitHub CI, live API/browser acceptance and database+attachment restore. Runtime release directory name: cas-gantt-20261127-v030. Later documentation commits record the release. CAS hosting has its own service/database/static root and scoped Caddy include. Preserve all other apps. Backup attachments as well as PostgreSQL, retain the MFA encryption key, and update the service write path on systemd upgrades.

November 28 improvement pass adds focused task views and accurate downstream change review; 94 tests pass. New view helpers/tests live next to ScheduleWorkbench in src/components. Build and QA artifacts must stay in external temporary storage and be removed at completion. This frontend-only update requires no database migration or backend restart.

Schedule clarity frontend is live at CAS, runtime source 2c1b1bca9d2b7f6eabbed997ef5c2a44810b1f84, static release cas-gantt-20261128-clarity. Backend remains the v0.3 release. Refer to the latest docs/DEPLOYMENT.md section instead of assuming the earlier static directory is current.

November 29 spreadsheet pass adds shared import ownership in packages/reporting/tableImport.ts, readable predecessor links, common-header mapping, source-row errors, deterministic duplicate handling and calculated-date previews. Paste table accepts CSV or tab-separated spreadsheet cells. The 106-test suite includes 1,000-task CSV/XLSX exchange and real database API preview/no-write/role checks. This shared reporting change requires an API update as well as static assets; no schema migration changes.

Spreadsheet import release is live: static and API directory `cas-gantt-20261129-import`, runtime source 343ec707014d8d74306c64478f23c7c8dd0f5576, 106 tests and PostgreSQL 16 CI passed. Live authenticated preview was read-only, dates verified; public assets match the build. Both runtime paths now supersede the earlier separate frontend/backend versions. See docs/DEPLOYMENT.md for backup and rollback details.

November 29 collaboration pass: server row locking/version checks already reject competing writes. The browser discarded a rejected draft on review close and exported the older project from its conflict banner. Failed preview/apply now share draft retention; close hides the review, recovery export uses the actual rejected candidate, and review retains its original comparison snapshot. Direct baseline/undo save conflicts use the same path. Retention is in-tab memory; export before reload/workspace change. No automatic merge, API change or migration. 108 tests pass, including two distinct actors competing and stale-import tasks/baselines/history preservation; browser recovery export was read back and verified.

Rejected-draft recovery is live: frontend source bd04ad84cf38de555e38e698931d18600b0065e4, static release cas-gantt-20261129-recovery. API remains cas-gantt-20261129-import. CI passed; live build hashes match; no production data edits or API restart.

November 29 calendar pass fixes reproduced Saturday earliest-start and midnight rollup/deadline errors. Leaf finish projection owns working-date semantics; summaries/project finish reuse projected dates. Start-no-earlier bounds snap in the task calendar; manual/hard constraints retain existing behavior. New adjacent engine regressions plus API tests bring the suite to 115. This shared engine change requires both frontend and API deployment, with no schema/dependency change.

Calendar-boundary release is live: static/API `cas-gantt-20261129-calendar`, runtime source 4e7b1012a101c67dffad1f4b1c13a64c62802f75. Live preview passed without changing the saved project; public build hashes match. 115 tests and PostgreSQL 16 CI passed. Latest paired backup and rollback are in docs/DEPLOYMENT.md.

November 29 task-link usability pass replaces the automatic first-task dropdown with a searchable predecessor picker. Shared hierarchy supplies task numbers; a single successor traversal excludes circular links. Relationship cards explain timing in words and preserve the existing review/apply flow. New adjacent tests bring the suite to 120. This is a frontend-only release; the scheduling engine, API and database are unchanged.

Searchable task connections are live: frontend source `6bb55934c618206bfe20101617a7c5593df866b3`, static release `cas-gantt-20261129-links`. The API stays on `cas-gantt-20261129-calendar`. Public asset hashes and live search/review/cancel passed; the private browser-only Site was updated. All 120 tests and PostgreSQL 16 CI passed. See docs/DEPLOYMENT.md for the scoped rollback.
