# Deployment record

CAS Gantt v0.1.0 was published November 26, 2026 (America/Denver).

- Public promotion: https://cas-tx.com/Ghannt/ (the requested no-slash path redirects here).
- Public standalone editor: https://cas-tx.com/Ghannt/app/.
- Public MIT source: https://github.com/ExJtac/cas-gantt.
- The CAS-TX open-source catalog links to the promotion page, and its sitemap includes the new canonical URL.

The initial source commit was `be6ba80`. Release directory: `/var/www/cas-gantt/releases/cas-gantt-20261126-v010`. Caddy imports `/etc/caddy/cas-gantt.caddy` inside the existing cas-tx.com block. No product application service, database, customer upload store, DNS record or Bidlark source changed.

The release procedure verified SHA-256 preconditions for the live Caddy config, open-source catalog and sitemap. It installed a new immutable static directory, validated Caddy before reloading, added one catalog card, and added one sitemap URL. Existing files were backed up under `/home/deploy/cas-gantt-backups/cas-gantt-20261126-v010`.

## Rollback

Restore `Caddyfile`, `open-source.html` and `sitemap.xml` from that backup directory to their original locations, then validate/reload Caddy. Original catalog and sitemap live under `/var/www/cas-tx-redesign/releases/cas-20261114-edef4a3/`. Keep the static release for investigation. No database restore is involved.

## Future releases

Build and validate in this independent repository. Use a new release directory and update the Gantt include's root after validation, preserving old release directories for rollback. Preserve the CAS catalog card and sitemap URL when publishing later versions of the main CAS website. Do not run the initial `prepare-public.mjs` over an already-registered Gantt handler; it intentionally refuses that case.

## v0.2.0 — server workspaces

Published November 26, 2026 (local time; November 27 UTC) at the same promotion/app URLs. New immutable release: `/var/www/cas-gantt/releases/cas-gantt-20261126-v020`. API source: `/opt/cas-gantt/releases/cas-gantt-20261126-v020`, selected by `/opt/cas-gantt/current`.

Dedicated components: systemd `cas-gantt-api` under unprivileged `cas-gantt`, loopback port 4318; PostgreSQL 16 container `cas-gantt-db`, volume `cas-gantt-pgdata`, loopback port 5436, database/user `cas_gantt`. Credentials are root-only under `/etc/cas-gantt/` and never included in the repository. No existing application's database or service is reused.

Only `/etc/caddy/cas-gantt.caddy` changed during activation; the main Caddyfile SHA-256 remained `9758706faf2821bf353b5b1e80819147d6a54fa3e753ff099d7e2f71b9d0cd75`. The new include proxies `/Ghannt/api/*` and serves the new static release. Backup of the old include: `/home/deploy/cas-gantt-backups/cas-gantt-20261126-v020/cas-gantt.caddy`. Caddy validated before reload. No other application service was restarted, no DNS changed, and the existing CAS catalog/sitemap were retained.

`cas-gantt-backup.timer` runs daily at approximately 04:25 UTC with jitter; dumps are root-only under `/var/backups/cas-gantt`, with fourteen-day retention. The initial dump was restored to a new temporary database and all 11 tables verified. No production user/QA fixture was seeded. These on-host backups do not cover host loss. The host had approximately 19 GB free at installation; storage monitoring and off-host retention remain operational work.

Rollback the web release by restoring the backed-up Gantt include, validating and reloading Caddy. Retain the new database/volume, code and dumps: **do not delete server data** when rolling back the UI. The old v0.1 app has no server controls. If the API is stopped during investigation, preserve its credentials and database. Later backend migrations must be reviewed before reusing old code against newer schema versions.


## v0.3.0 — standalone planning release

Published November 27, 2026 UTC. Public promotion and app URLs are unchanged. Runtime source: `4263f5ae7f72d95cce3507b17d252ec12e3679c5`; [GitHub CI passed](https://github.com/ExJtac/cas-gantt/actions/runs/45957090494) with PostgreSQL 16. Later documentation-only commits record this deployment; the runtime artifacts remain this reviewed source build.

- Static release: `/var/www/cas-gantt/releases/cas-gantt-20261127-v030`.
- API release: `/opt/cas-gantt/releases/cas-gantt-20261127-v030`, selected by `/opt/cas-gantt/current`.
- Rollback/configuration evidence: `/home/deploy/cas-gantt-backups/cas-gantt-20261127-v030`, root-only. Keep private environment backups private.
- Local files: `/var/lib/cas-gantt/attachments`, writable only by the dedicated service. The service now permits this path under its filesystem sandbox. The MFA encryption key is retained in the private API environment; mock billing is enabled and cannot charge money. OIDC/S3 remain unconfigured.
- Pre-upgrade backup restored into a disposable database; both migrations and a repeated migration run passed before activation. Existing database/credentials were preserved. The database had zero projects before acceptance; one clearly named synthetic verification project was created afterward.
- Live registration/login, create/save/reload, dependency recalculation, stale-write rejection, baselines, comments, attachment roundtrip, templates, queued CSV/XLSX/PDF/JSON, approval/publication, share revocation and cross-tenant denial passed. Browser sign-in and queued PDF download passed. Static JS/CSS hashes match the local build; API health reports 0.3.0.
- Updated `/usr/local/sbin/cas-gantt-backup` now backs up database **and** attachments, pausing only CAS Gantt's API for a consistent pair. Daily timer remains active. Backup `cas-gantt-20261127T071654Z.dump` and its matching attachment archive restored into an isolated database/directory: 1 project, 2 tasks and 1 attachment, with byte-for-byte file comparison. Only disposable restore data was removed.
- API was active with zero automatic restarts. CAS and Bidlark homepages returned HTTP 200. No other application was restarted. The main Caddyfile remained SHA-256 `1edfa98d0278d68bfeb6f60dd2e0397b29d30d08aada9b304a62913accbc7f65`; only the dedicated Gantt include changed (SHA-256 `63650de990f59e1d845e7c65bab2786661a43c343aba4451f46314b06446c518`). Existing CAS catalog and sitemap were preserved.

For rollback, preserve the current database, attachments and encryption key first. The prior code/static release and scoped include remain available, but v0.2 cannot safely edit all v0.3 data: review schema/data compatibility before changing the API symlink. Prefer a forward fix or temporary maintenance over permitting old code to rewrite newer projects. Never restore the historic whole Caddyfile over unrelated current host changes. Do not overwrite production data with a backup without an explicit recovery decision. On-host backups still do not protect against loss of the host.


## November 28, 2026 — schedule clarity update

Frontend source `2c1b1bca9d2b7f6eabbed997ef5c2a44810b1f84` passed [GitHub CI](https://github.com/ExJtac/cas-gantt/actions/runs/46231911951) and the 94-test local suite. Static release `/var/www/cas-gantt/releases/cas-gantt-20261128-clarity` is live at the same CAS URLs. Focus filters, waiting reasons, fit-project/Today navigation and downstream-impact review were verified in the live browser. The public JavaScript and CSS match the tested build hashes. The pending test edit was canceled on the public demo.

This is a frontend-only update within v0.3. The API remains v0.3.0 at its existing code path; no backend restart, account/data changes or database migration were required by this deployment. CAS and Bidlark homepages and CAS Gantt API health passed read-only checks.

Only the dedicated Gantt Caddy include changed. The main Caddyfile remained SHA-256 `edc7c258361822648c24076ffc2e541cfbf6dcccefbda832f4be6c1ad95ba5cb`; the new include hash is `8864dfcbfc5b1de1d6274de870ba862ada1294af6c07c15f9291d0946d2a12fd`. Caddy validated before reload. The prior static release is retained. To roll back this frontend update, change only the Gantt include's release marker/root from `cas-gantt-20261128-clarity` to `cas-gantt-20261127-v030`, validate, and reload Caddy; do not alter API code or data. Deployment archives/scripts were held in temporary storage and removed afterward.

## November 29, 2026 — dependency-aware spreadsheet import

Runtime source [`343ec707014d8d74306c64478f23c7c8dd0f5576`](https://github.com/ExJtac/cas-gantt/commit/343ec707014d8d74306c64478f23c7c8dd0f5576) passed 106 local tests, TypeScript/production build and [GitHub CI with PostgreSQL 16](https://github.com/ExJtac/cas-gantt/actions/runs/46237172612). Both public static and API releases now use `cas-gantt-20261129-import` under `/var/www/cas-gantt/releases/` and `/opt/cas-gantt/releases/`; `/opt/cas-gantt/current` selects the latter. API health remains v0.3.0. No dependency or schema changes.

The existing database, attachments and encryption key were preserved. Before activation, the dedicated API was paused for a consistent database/attachment backup pair at `/var/backups/cas-gantt/cas-gantt-20261129T071612Z` (`.dump` and `.attachments.tar.gz`). Archive structure was validated; a fresh restore drill was not repeated for this schema-unchanged update. The previous release's restore evidence remains above.

Live authenticated import preview in the existing synthetic verification workspace accepted readable forward links and working-day lag, calculated the expected date, and left project version/task count unchanged; the temporary session was logged out. Public browser paste/mapping displayed correct Thanksgiving-adjusted dates; the preview was canceled. Public entry JavaScript/CSS hashes match the tested build. CAS, CAS Gantt and Bidlark landing pages returned HTTP 200. The private browser-only Site was also updated successfully, preserving owner-only access.

Only CAS Gantt's API service and dedicated Caddy include were changed. Main Caddyfile remained SHA-256 `de9e6da0abccc64ff66dfd29f57033e445e0664bc9cae0a8a9289aaf171bfba7`; the Gantt include is `df3de1a877ce29555b32d307db80cfb65e7e711f334549c2e43b1baff74e6056`. Caddy validated before reload. Prior releases remain available. For code rollback, select `/opt/cas-gantt/releases/cas-gantt-20261127-v030`, restart only `cas-gantt-api`, and change only the Gantt include's static root/release marker to `cas-gantt-20261128-clarity`, then validate/reload Caddy. Do not restore an old whole Caddyfile or overwrite live data.

## November 29, 2026 — rejected draft recovery

Frontend runtime source [`bd04ad84cf38de555e38e698931d18600b0065e4`](https://github.com/ExJtac/cas-gantt/commit/bd04ad84cf38de555e38e698931d18600b0065e4) passed 108 tests, TypeScript/production build and [PostgreSQL 16 CI](https://github.com/ExJtac/cas-gantt/actions/runs/46238189679). Static release is `/var/www/cas-gantt/releases/cas-gantt-20261129-recovery`. The API remains at `/opt/cas-gantt/releases/cas-gantt-20261129-import`; no API restart, migration, dependency change or data write was needed.

The isolated two-editor browser/API acceptance is recorded in docs/VERIFICATION.md. Public JavaScript/CSS hashes match that tested build; the live app loads and its Schedule/Paste controls remain available. Public promotion, API health, CAS and Bidlark landing pages returned HTTP 200. The private browser-only preview was updated successfully with owner-only access preserved. No conflict was deliberately created in a live user's project.

Only the Gantt Caddy include's release marker/static root changed. Main Caddyfile remains `de9e6da0abccc64ff66dfd29f57033e445e0664bc9cae0a8a9289aaf171bfba7`; Gantt include is `e776608230ac4deb442ca7e4901ddc3785b32c77d3c5ac2fb98c692981ca92f0`. Caddy validated before reload. Roll back this frontend update by changing only its release marker/static root to `cas-gantt-20261129-import`, validating and reloading Caddy. Preserve API code and data; do not overwrite the main Caddyfile.

## November 29, 2026 — calendar-boundary scheduling

Runtime source [`4e7b1012a101c67dffad1f4b1c13a64c62802f75`](https://github.com/ExJtac/cas-gantt/commit/4e7b1012a101c67dffad1f4b1c13a64c62802f75) passed 115 local tests, TypeScript/production build and [PostgreSQL 16 CI](https://github.com/ExJtac/cas-gantt/actions/runs/46239055526). Static and API release directories are now `cas-gantt-20261129-calendar` under `/var/www/cas-gantt/releases/` and `/opt/cas-gantt/releases/`. API health remains v0.3.0. No schema or dependency changes.

Before activation, the dedicated API was paused for a consistent database/attachment pair at `/var/backups/cas-gantt/cas-gantt-20261129T074138Z` (`.dump` and `.attachments.tar.gz`). Archive structures were checked; the earlier restore drill was not repeated for this schema-unchanged release. Existing data, attachments and encryption key were preserved. A live authenticated preview verified a Saturday/holiday earliest-start moved to December 1 and a midnight deadline produced no false warning; the entire saved project remained unchanged and the temporary session was logged out.

Public entry JavaScript/CSS hashes match the tested build; the live app loads normally. Promotion, CAS and Bidlark homepages returned HTTP 200. The private browser-only preview was also updated with owner-only access preserved. Main Caddyfile remained `de9e6da0abccc64ff66dfd29f57033e445e0664bc9cae0a8a9289aaf171bfba7`; Gantt include is `7a08e88799d13d44b5fe65b522ae63ad6231f785cbe7b13d15c6c996a5963f0c`. Caddy validated before reload.

For code rollback, select the prior API directory `cas-gantt-20261129-import`, restart only `cas-gantt-api`, and change only the Gantt include's static root/release marker to `cas-gantt-20261129-recovery`, then validate/reload Caddy. Preserve live data and the current main Caddyfile. Prior runtime directories remain available. Saved baseline snapshots are not rewritten by this forecast correction.

## November 29, 2026 — searchable task connections

Frontend runtime source [`6bb55934c618206bfe20101617a7c5593df866b3`](https://github.com/ExJtac/cas-gantt/commit/6bb55934c618206bfe20101617a7c5593df866b3) passed 120 local tests, TypeScript/production build and [PostgreSQL 16 CI](https://github.com/ExJtac/cas-gantt/actions/runs/46290773041). Static release is `/var/www/cas-gantt/releases/cas-gantt-20261129-links`. The API remains at `/opt/cas-gantt/releases/cas-gantt-20261129-calendar`; no API restart, migration, dependency change or server data write was needed.

Public entry JavaScript/CSS hashes match the tested build. The live browser found the rack-installation predecessor, displayed the plain-language connection, and reviewed the expected November 13 successor date. Cancel left the demonstration schedule at 11 tasks with its original November 12 finish. No browser console errors were observed. Promotion, CAS and Bidlark homepages returned HTTP 200; API health remains v0.3.0. The private browser-only Site was updated successfully with owner-only access preserved.

Only the Gantt include's release marker/static root changed. Main Caddyfile remains `de9e6da0abccc64ff66dfd29f57033e445e0664bc9cae0a8a9289aaf171bfba7`; Gantt include is `2ff60fe90ac66624d9cedeab5d0397470be1df2c8c54aa57d5ee823dec91b22a`. Caddy validated before reload. Roll back this frontend update by changing only its release marker/static root to `cas-gantt-20261129-calendar`, then validating/reloading Caddy. Preserve API code, live data and the main Caddyfile; prior releases remain available.
