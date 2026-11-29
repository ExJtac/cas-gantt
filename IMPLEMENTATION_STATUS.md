# Implementation status

v0.3.0 standalone release — November 27, 2026 UTC.

The local checkout now implements the document's standalone planning scope: WBS, configurable virtual grid/timeline, minute/shift calendars, constraints/manual scheduling, CPM/float, actuals/baselines, resources/materials, scenarios, templates, mapped XLSX/CSV, paginated PDF, collaboration/files/mentions, procurement permissions, queued previews/exports, recovery/MFA, optional OIDC/S3 adapters, mock entitlements and portable installation.

The README contains full installation, configuration, backups, recovery, update/troubleshooting instructions and complete GPT/Codex, Grok and Claude prompts. Default login is username/password, default file storage is local, and demo billing cannot charge money. No model API key is required.

Local verification: 120 passing tests with real PostgreSQL, successful production build, zero known dependency audit findings, Docker installation and health, 1,000-task browser render/filter/edit/reload, queued browser PDF download, visually inspected PDF, and separate database+attachment restore. See docs/VERIFICATION.md and docs/FEATURE_MATRIX.md for evidence and coverage limits.

Release state: v0.3 is pushed to GitHub and live at cas-tx.com/Ghannt. GitHub CI, live full-stack smoke checks, browser login/PDF download and isolated live backup restoration passed. See docs/DEPLOYMENT.md for the exact runtime source and rollback guidance. OIDC/S3 are optional configured adapters, not connected live providers. Broader device/accessibility review and production operations remain acceptance gates. Bidlark integration and live payments are deferred.

November 28 usability pass: focused task views, visible waiting reasons, fit-project and out-of-range Today navigation, safe filtered selections, empty-state recovery and concise downstream-impact review. Seven view-model regressions and representative desktop/mobile/1,000-task browser checks passed; see docs/VERIFICATION.md.

November 29 spreadsheet pass: readable FS/SS/FF/SF links with working-time lag, common headers, row-specific date/link validation, imported-row date previews, pasted spreadsheet cells and stable duplicate policies. Existing JSON dependency cells remain compatible. Blank CSV/XLSX records retain their source row numbers.

November 29 collaboration pass: rejected stale previews and saves retain their draft after the review closes. Recovery export and reopening use that exact candidate; review compares against its original project snapshot. Two-editor API checks preserve tasks, immutable baselines and history. Browser acceptance verified the recovery JSON and latest server work after reload. Export is required before leaving the tab; no automatic merge is claimed.

November 29 calendar pass: automatic earliest-start constraints snap to an available task-calendar shift. Midnight working finishes use consistent task, summary, project, deadline and export dates; midnight milestones retain their actual event date. Real API preview/apply/baseline and 1,000-task worker checks passed. Existing baselines remain immutable.

November 29 task-link usability pass: searchable predecessors show task number, section and crew; connection choices and gap/overlap explain their effects in plain language. Opening the picker leaves the draft unchanged. Circular/self/duplicate/group/archived choices explain their unavailability; held work remains held. A 1,000-task browser flow, keyboard selection/Escape, save/reload and 390px layout passed.
