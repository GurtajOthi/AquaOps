# AquaOps UX refinement report

Local release, 2026-10-20. No GitHub push or deployment is part of this work. Protocol 12 requires restarting older local preview processes. The sanitized publication copy remains separate from private development history.

## Implemented changes

- Shared accessible bell, unread count, severity/type, stable recorded/detected timestamps, per-user read state, mark-one/all, full-center links, preferences and keyboard dismissal. Reading never resolves a coverage gap, expired credential or other operational issue. Opening the dropdown refreshes authorized notifications.
- Settings gear for every role. Own display name and supported time/notification preferences persist with optimistic version checks. Employee Settings makes no administrative calls. Facility/team configuration remains supervisor-only; account management/recovery remains administrator-only. Avatar, password change, refresh and sign-out remain available.
- Manager headings link to staff, tasks, operations, inspections and certifications; Facility Logs follows the selected tab. Coverage Map preserves its selected date in Team Schedule. View Employee focuses the exact staff record. Whole cards remain ordinary containers, so embedded forms and buttons keep working.
- Equipment relationships use saved task.equipmentId only. Similar names are never treated as links. Pool Operations shows linked tasks, corrective inspection findings and verification history. Completing a task never changes equipment condition. Returning non-running equipment to Running through generic editing is refused; a supervisor records observations/procedure, a revision-checked verification and explicit review of outstanding linked work. Historical equipment with linked tasks/verifications cannot be deleted.
- Certification cards show employee, credential, expiry, urgency and verification state with View Employee / Send Reminder. Reminders save to the linked active employee account, deduplicate the same credential/expiry/recipient for seven days and provide truthful saved/duplicate/error confirmations. No external channel is used. Renewals remain evidence submissions until supervisor approval. Facilities can require verified qualifications in Requests & Team; eligibility then excludes unverified/expired/rejected credentials. Editing verified credential details removes its verified classification.
- Employee greeting is compact. Needs Your Response precedes the next shift, duties, announcements and recent request activity. Offers can be accepted/declined on the home page with confirmation; acceptance is explicitly awaiting approval. Requests are grouped by response, approval, approved, declined, cancelled and completed/history. Outstanding offers use Decline; accepted offers may withdraw acceptance before approval; finalized requests have no withdrawal control. Server checks enforce the same boundary.
- Employee Day/Week calendar reuses the manager grid renderer, civil-date model, overnight splitting, overlap lanes, area tones and DST warnings. It has Monday–Sunday/time axes, navigation/Today, contained scrolling, accessible agenda, keyboard shift details and an own-shift coverage action. Employee data comes only from the private employee endpoint. Proposed offers and drafts never become assignments until authorized publication/approval.
- Secondary navigation is grouped by Operations, People & schedules and Facility. Alerts/Settings are reached through meaningful header controls. New notification/request/detail timestamps use readable local dates; time preferences apply to these new detail views. Existing calendar time gutter remains explicitly 24-hour workstation-local time.

## Architecture and files

New `backend/experience.js` adds role-scoped account/notification/reminder/equipment endpoints and additive account_preferences, notification_seen, certification_reminders and equipment_verifications tables. Writes reuse the session-rechecked transaction and audit infrastructure. `tools/storage.cjs` validates new optional tables during full-snapshot recovery; old snapshots remain supported.

New `frontend/ux.js` / `ux.css` implement shared controls, account settings, actionable credentials, equipment relationships and employee information hierarchy. New `time-grid.js` extracts existing manager rendering/positioning for reuse by `employee-calendar.js`. Updated app/portal/model, script/attention/schedule/index, server static allowlist, launcher protocol and package test command connect these components. Existing authentication, recommendation ranking, task association form, exact-record focus, notification center, recurring drafts/publication, uploads, audit and full recovery are reused.

New tests: `tests/experience.test.js`, `tests/browser-ux.cjs`. Existing browser/portal/polish/launcher/scale assertions follow the intentional heading indicators and header navigation. No security assertion was removed to bypass a defect.

## Verification matrix

| Requested gate | Evidence |
| --- | --- |
| 1–2 Bell and unread counts | browser-ux: admin/manager/mobile employee keyboard open, mark all, zero count, dismissal |
| 3 Notification permissions | experience API: recipient-only reminder visibility, unauthorized read IDs rejected; portal/access regressions |
| 4 Deep links | browser-portal exact-record focus; browser-polish coverage approval route; browser-ux employee/staff record focus and dashboard routes |
| 5–6 Settings/account menu | browser-ux: three roles, saved profile/preferences after reload, avatar/sign-out menu; browser-access password/session boundaries |
| 7 Dashboard navigation | browser-ux clicks six heading routes plus selected-date Coverage Map and View Employee |
| 8 Equipment consistency | experience: similarly named unlinked task excluded, completion leaves status unchanged, stale/unauthorized/unacknowledged verification refused; browser-ux authorized form and linked records |
| 9 Certification reminders | experience: seven-day duplicate reuse, stable timestamp, own read state; browser-ux saved UI confirmation |
| 10 Expiry/verification eligibility | experience strict policy test; operations/recommendations/recurring tests recheck required credentials and expirations |
| 11 Employee priority | browser-ux actionable offer on home above subsequent sections; browser-polish empty/error/mobile states |
| 12–14 Acceptance, approval, schedule | browser-ux home response → accepted but absent from schedule → authorized approval → employee assignment; portal/recommendation suites also exercise existing-shift reassignment and history |
| 15 Employee calendar | browser-ux seven day columns/24 hours, Day mode, exact overnight split geometry and keyboard detail without edit controls |
| 16 Draft isolation | recurring API and browser suite: unpublished draft absent, explicit publish then visible, approved replacement retains recurring metadata |
| 17 Calendar accessibility | calendar/browser-ux focus, native buttons/dialog, Escape, agenda; shared layout unit tests cover overlap chains and DST |
| 18 Mobile/tablet | browser-polish 320/390px, browser-ux mobile controls/calendar, scale 390/768/1280px with no page overflow |
| 19 Role/facility isolation | access/portal/demo/recovery suites, private own employee payload, separate fictional data directories; one facility workspace per server instance |
| 20 Persistence/recovery | experience restart and full restore of preferences/reminders/read state/verifications with restored sessions revoked; scale full 2,001-record recovery |

Validation commands: `node --test tests/*.test.js`; all nine `tests/browser*.cjs` suites using installed Edge via AQUAOPS_PLAYWRIGHT/AQUAOPS_BROWSER_CHANNEL; `node tests/scale.cjs`; source syntax and Git whitespace checks. Final gate results and local commit are recorded in AQUAOPS_PROGRESS.md. Earlier runs caught employee Settings refresh routing and outdated test navigation/selectors; these were corrected and rerun. A recovery test initially omitted its explicit fictional directory; corrected to `{dataDir}` and removed only the erroneous generated recovery copy. Existing facility records were not changed.

## Visual review and screenshots

The five supplied references were reviewed: (1) three-column dashboard/header, (2) lower logs/credentials, (3) employee hierarchy, (4) offers/history and (5) seven-box week. Updated screenshots preserve the manager white/blue/red cards, roster/maintenance/pool columns, water panel and logs. The employee blue gradient identity remains with a smaller greeting and response-first layout. The calendar changes only the employee schedule representation; manager behavior is retained.

All images below are newly generated isolated fictional fixtures with visible Demo Mode classification:

- [Manager dashboard/header] (generated review artifact retained privately)
- [Notification dropdown] (generated review artifact retained privately)
- [Manager Settings] (generated review artifact retained privately) / [employee Settings] (generated review artifact retained privately)
- [Explicit equipment relationships] (generated review artifact retained privately)
- [Certification reminder actions] (generated review artifact retained privately)
- [Employee response-first dashboard] (generated review artifact retained privately)
- [Employee weekly calendar] (generated review artifact retained privately) / [mobile] (generated review artifact retained privately)

## Limits and recommendations

Local functionality does not verify regulatory compliance, credential authenticity or physical equipment/water safety. Supervisors must perform approved checks and review evidence. Old equipment and credential records are not silently reclassified as verified, and existing similarly named tasks are not automatically linked. A reminder needs an active linked employee login; the UI reports failure otherwise.

No external messages, generative AI, public hosting or cloud services were introduced. Date-time records still lack UTC offsets; repeated/skipped DST endpoints require review, and workstation/browser local time must match facility practice. Preferences do not rewrite historical times. One facility workspace per server instance remains the boundary; this is not a new multi-tenant SaaS system.

Independent security/privacy/accessibility review, encryption/key management, TLS/network deployment, malware scanning, retention/purge policies, protected off-device backups and real facility pilot approval remain prerequisites outside this UX expedition. Notification detection/read/reminder history is retained locally; a reviewed retention policy is future work. New SQL histories/preferences require full snapshots, not the operational JSON merge export.

## Final validation and handover

**144/144 automated tests, all nine Edge browser suites and the 2,001-record scale/restart/full-recovery smoke passed**, with zero browser page errors. All 61 JavaScript sources/tools/tests parse, the PowerShell launcher parses and Git whitespace checks pass. New strict API integration verifies that recorded credentials and evidence uploads cannot satisfy verification-required policy until supervisor approval, and editing the verified evidence removes eligibility.

Fresh full snapshots at 08:43 UTC were verified before refreshing the three local previews. After restart, exact workspace, user and stored-file hashes match those snapshots; actual revision 0/0 records, ordinary demo 5/125 and presentation 3/122 are retained. Protocol 12 responds on ports 8000/8001/8002. Retained presentation login and the updated dashboard/header were checked in the in-app browser. No external notifications, push, deployment or hosting changes. The private development history and original full-history bundle remain preserved; sanitized publication copy stays clean at 0702489.

No known blocking defect remains for the requested local UX workflows. The review/deployment/DST/retention limitations above remain explicit; passing software tests do not prove real-world credential, equipment or water safety.

## Exact changed files

- `AQUAOPS_ADMIN_GUIDE.md`
- `AQUAOPS_EMPLOYEE_GUIDE.md`
- `AQUAOPS_MASTER_ROADMAP.md`
- `AQUAOPS_PROGRESS.md`
- `AQUAOPS_RELEASE_READINESS.md`
- `AQUAOPS_TECHNICAL_GUIDE.md`
- `README.md`
- `Start-AquaOps.ps1`
- `backend/app.js`
- `backend/portal.js`
- `frontend/attention.js`
- `frontend/index.html`
- `frontend/model.js`
- `frontend/portal.js`
- `frontend/schedule.css`
- `frontend/schedule.js`
- `frontend/script.js`
- `package.json`
- `server.js`
- `tests/browser-polish.cjs`
- `tests/browser-portal.cjs`
- `tests/browser.cjs`
- `tests/launcher.test.js`
- `tests/scale.cjs`
- `tools/storage.cjs`
- `AQUAOPS_UX_REFINEMENT_REPORT.md`
- `backend/experience.js`
- `docs/review/ux/certification-reminders.png`
- `docs/review/ux/demo-admin-settings.png`
- `docs/review/ux/demo-employee9-settings.png`
- `docs/review/ux/demo-manager-settings.png`
- `docs/review/ux/employee-calendar-desktop.png`
- `docs/review/ux/employee-calendar-mobile.png`
- `docs/review/ux/employee-dashboard.png`
- `docs/review/ux/equipment-relationships.png`
- `docs/review/ux/manager-dashboard.png`
- `docs/review/ux/notification-dropdown.png`
- `frontend/employee-calendar.js`
- `frontend/time-grid.js`
- `frontend/ux.css`
- `frontend/ux.js`
- `tests/browser-ux.cjs`
- `tests/experience.test.js`

Validated local implementation checkpoint: `d4658b1`. Public GitHub history was not updated by this UX release.
