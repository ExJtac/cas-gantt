# Next steps

v0.3 is pushed to GitHub and deployed to CAS. The 120-test suite, CI, live workflow smoke checks, browser login/PDF download and backup restore passed; see docs/VERIFICATION.md and docs/DEPLOYMENT.md.

1. Run user acceptance on actual construction workflows using synthetic/redacted schedules. Expand browser/device/accessibility coverage as issues are identified; the current check is representative, not certification.
2. Self-hosters enabling OIDC or S3 must validate their own provider configuration. Non-demo hosting needs tested off-host backups, retention/monitoring, and operational ownership. No external provider or paid billing is required for the CAS demo.
3. Only after standalone acceptance, plan the Bidlark shell/API adapter. Do not implement or deploy it as part of this standalone work. Live payment processing requires a separate explicit request and provider acceptance.

The November 28 usability pass covers focused views, safe selection/filtering, fit-project navigation and a concise change review. Continue with real-world scheduling acceptance before adding more surface area.

The November 29 pass closes the spreadsheet dependency exchange gap with readable predecessors and reviewable import dates. Broader vendor-specific formats (native MPP/XER) remain outside the supported CSV/XLSX/JSON interchange; do not advertise support without implementing and verifying it.

Shared-schedule conflict recovery now preserves rejected proposals through review dismissal and provides an explicit recovery export. Continue user acceptance of intentional reapplication against the latest schedule; keep automatic merging out of the advertised feature set until its conflict semantics are specified and verified.

Calendar-boundary acceptance now covers nonworking earliest-start constraints and midnight shift finishes across summaries, deadlines, baselines, exports and workers. Continue using realistic construction calendars for acceptance; test counts alone do not establish market leadership or exhaustive scheduling correctness.

Task-link selection now supports name/section/crew/ID/task-number search and plain-language timing. Continue acceptance with real schedules containing similarly named work across sections; the 1,000-task browser check verifies this workflow, not exhaustive accessibility or scheduling correctness.
