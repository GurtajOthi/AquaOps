# Global command search and guided facility onboarding

Local feature release, November 1, 2026; client/server protocol **15**. Implemented and verified locally, without GitHub publication or deployment. Builds on the original three-column manager dashboard, private employee portal, shared navigation, Quick Actions, eligibility engine and SQLite persistence.

## Audit and protection

The existing application already supplied authenticated record APIs, supervisor configuration, advanced setup drafts, equipment sheets, calendar planning, record highlighting and own-record employee endpoints. These were reused rather than replaced. Search was missing; facility setup exposed many separate controls without an aggregate guided review. Checkpoint `b4d7c93` and three verified full snapshots preceded feature development. Search checkpoint: `bf2ea41`; integrated wizard checkpoint: `2c20a62`. Original development history, local accounts, configuration and operational workspaces remain separate from fictional test fixtures. The user's existing `main.py` edit is excluded from feature commits.

## Implemented search

- Shared header search button immediately before the bell, including administrator, manager and employee experiences. Ctrl+K / Cmd+K, Escape, arrows, Enter, pointer selection, outside dismissal and focus return use a native modal dialog with combobox/listbox semantics.
- Suggested commands, grouped record results, keyboard hints, explicit empty/error states and five recent permitted action IDs in memory. No search history or terms are persisted or sent to an outside provider.
- Authorized pages and actions reuse existing navigation and Quick Actions: Add Shift, Find Replacement, Log Chemistry, Create Maintenance Task, Start Inspection, View Staff, Open Schedule/Inventory and Continue Facility Setup. Employee commands are restricted to authorized own-work workflows.
- Staff name/position, dated shifts with permitted staff names, computed coverage gaps, maintenance, equipment, inspections, chemistry dates/values, inventory and approved document metadata. Search opens the existing record highlight, equipment sheet, private shift detail or exact coverage recommendation. It does not search uploaded file bodies, confidential incidents, staff contacts/notes or private employment/request metadata.
- Server authentication, CSRF, current-user revalidation, facility database isolation and record ownership filters. Employee search projects only permitted own/assigned records, not the supervisor workspace. Restricted document aliases cannot expose a private file through a shared metadata record.
- Bound SQL values and explicit trusted JSON field projections; Unicode case folding, exact/prefix relevance, at most eight words / 100 characters, 30 returned results, bounded collection and coverage candidates, 180 ms client debounce and a per-user request limit. No external search or AI service.

## Implemented guided setup

| Step | Functional controls |
| --- | --- |
| Facility information | Name, timezone metadata, optional appropriate facility contact, operating notes |
| Pool areas and equipment | Structured add/edit/remove area rows, associated equipment, new records, explicit archival of existing equipment with retained history |
| Staff and qualifications | Structured positions and required qualifications, certification catalog, optional new staff records; no automatic credentials or verified qualifications |
| Scheduling | Seven operating days, closed/overnight hours, area/position coverage periods, qualifications, work-hour/rest constraints and explicit enforcement switches |
| Pool operations | Facility-reviewed chemistry definitions/limits and rationale, itemized inspection templates, maintenance categories and optional reading reminder interval |
| Review and finish | Section feedback, counts, missing fields, future-assignment warnings, safety review and removal/archival confirmations, return-to-edit and completion summary |

Back, Save & Continue, Save progress, reload/resume, validation and unsaved-entry protection are functional. Incomplete scalar values can be saved in the draft without becoming live policy. Drafts are shared by authorized supervisors within this facility, not per-account. Stale revisions, changed source configuration and conflicting draft versions refuse replacement with useful errors; fields remain available for review. A deliberate discard removes only the wizard draft, not live settings.

Final application is one audited transaction. Optional version-4 state fields preserve existing databases without destructive migration: `onboardingDraft`, `facilityProfile`, `onboardingCompletion`, plus optional equipment area/archival metadata. Backup/import validation understands them. Existing accounts, qualifications, published shifts, readings, inspection result snapshots, incidents and work records are not rebuilt. Existing coverage identities and historical/current requirement values are retained. New future requirements use the same reviewed area/hour/position validation as existing scheduling. Existing operational equipment status wins over a stale draft value.

The compact Getting Started menu lives in secondary navigation while setup is incomplete; it disappears after reviewed completion. The original dashboard cards, blue chemistry panel, coverage visualization and Facility Logs remain. Advanced configuration remains available and stays open after saves. Configured areas appear in calendar filters and new recurring/shift forms; certification types appear in existing qualification entry suggestions. Accounts/authorization remain independently managed.

## Verification and acceptance evidence

| Requirement | Current evidence |
| --- | --- |
| Search authorization, privacy, scope, relevance and bounds | `tests/search.test.js`: unauthenticated/CSRF refusal; manager/operator/viewer/employee catalogs; private staff/incident/document suppression; own duties/shifts; Unicode, exact matches, no-results/injection literals, input bounds; second-facility cookie refusal; no audit/query or shift changes |
| Keyboard, record/action navigation and responsive search | `tests/browser-search.cjs`: Ctrl/Cmd+K, arrows/Enter/Escape/outside/focus; suggestions/recent actions; exact Heater, staff, own duty/shift/document; exact uncovered-period recommendations; Add Shift; manager/admin/mobile employee |
| Wizard validation, safe draft/application, compatibility | Five tests in `tests/onboarding-wizard.test.js`: empty-facility setup, malformed/duplicate definitions, immutable used measurement names/units, missing-section feedback, role denial, required confirmations, inactive drafts, conflicting source/config versions, preserved concurrent equipment status, full before/after audit snapshots, unchanged operational arrays |
| Persistence and recovery | Wizard test closes/reopens server, then creates/verifies a complete snapshot and restores into a new directory; retained draft/profile/completion, account and published-shift data |
| Guided user flow and integration | `tests/browser-onboarding.cjs`: all six steps, invalid contact correction, draft reload, area/equipment choices, optional staff/catalog, coverage, thresholds/templates/reminder, confirmations, no live changes until finish, hidden completed checklist, search resumption and reviewed area/position options in scheduling |
| Existing functionality | All **157 automated tests pass**; all **13 Edge browser suites pass** across main/access/portal/chemistry/recommendations/calendar/polish/recurring/UX/consistency/optimization/search/onboarding. Final successful suite logs are retained privately; earlier failing diagnostic logs are retained too |
| Larger workspace | `tests/scale.cjs`: **2,001 synthetic records**, bounded global search (433 ms observed, not a service guarantee), ten routes at 1280/768/390 px, pagination/filtering/CSV, restart, complete backup/restore, retained account login and revoked restored sessions; zero page errors |

Calendar regression tests were corrected to select a fixture's actual week rather than assume tomorrow appears in today's week on Sunday. This preserves the assertions rather than hiding missing records. An advanced-form save initially navigated into the wizard; mode handling was fixed and the legacy portal/setup regressions rerun successfully. Duplicate chemistry definitions now return explicit validation errors rather than an undefined helper error. These checks use fresh fictional fixtures, never retained operational data.

## Screenshots

All captures below use isolated fictional demo generations with visible Demo Mode indicators.

- [Suggested commands] (generated review artifact retained privately), [Heater results] (generated review artifact retained privately), [direct action] (generated review artifact retained privately), [recent actions] (generated review artifact retained privately), [employee phone search] (generated review artifact retained privately).
- [Facility information on phone] (generated review artifact retained privately), [areas and equipment] (generated review artifact retained privately), [staff and qualifications] (generated review artifact retained privately), [scheduling] (generated review artifact retained privately), [operations] (generated review artifact retained privately).
- [Desktop final review] (generated review artifact retained privately), [phone final review] (generated review artifact retained privately), [phone completion] (generated review artifact retained privately).

## Files and architecture

New: `backend/search.js`, `backend/onboarding.js`, `frontend/search.js`, `frontend/search.css`, `frontend/onboarding-data.js`, `frontend/onboarding.js`, `frontend/onboarding.css`, search/wizard API and browser tests, this report and fictional captures. Search was added in the earlier local milestone; wizard follows it.

Integration: `backend/app.js`, `server.js`, `frontend/index.html`, `model.js`, `script.js`, `portal.js`, `ux.js`, `menus.js`, `schedule.js`, `recurring.js`, launch protocol checks, package scripts and regression/scale tests. Updated README, administrator/employee/technical guides, roadmap, progress and release-readiness documentation. Older fictional regression captures were refreshed by their suites and preserved rather than discarded.

## Limitations and follow-up

- This remains a local, single-facility-per-database product. It is not a cloud tenancy model or independently reviewed production release.
- Timezone is validated and stored as facility metadata. Existing calendars still use workstation/browser-local civil times. Align those timezones before use; selecting a timezone does not convert old timestamps or implement a multi-timezone scheduling engine.
- Saved search is metadata-only and bounded. A broad query can omit lower-ranked records; use a more specific name/date. Uploaded contents and confidential incidents are deliberately excluded. Recent actions are session-memory conveniences, not durable history.
- The wizard creates staff records, not invitations/accounts or verified qualifications. Supervisors must use account and credential workflows separately. Equipment archival preserves history; recording a condition does not independently verify equipment safety.
- Existing records are never silently repaired to satisfy new policy. Warnings identify future assignments needing review; supervisors decide follow-up. Historical/current coverage cannot be rewritten in the wizard; create a future requirement. Existing templates/core limits are edited in place, not deleted by omission.
- Completion is a record of authorized configuration review, not proof of staffing attendance, water safety, regulatory compliance or operational readiness. Independent security/privacy/accessibility and facility procedure review remain necessary.

Launch using `Start-AquaOps.cmd` for retained local data, or `Start-AquaOpsDemo.cmd` for the isolated fictional demo. Restart a protocol-14 preview using its verified launcher rather than resetting its data. No paid services, external notifications, deployment or GitHub changes are part of this release.

## Final retained-data and launch checks

The actual, normal-demo and presentation workspaces match all **20 non-transient table hashes** in each pre-feature full snapshot. Sessions and notification detection timestamps are intentionally excluded; account/password rows, audit, files, workspace and scheduling/private binding tables are included. Revisions remain 0 / 5 / 3 and record counts 0 / 125 / 122. Fresh full snapshots passed verification before launch. Local ports 8000/8001/8002 report protocol 15 and their original distinct data-location fingerprints. No retained operational content was used for screenshots.

All **79 JavaScript syntax checks**, launcher PowerShell parsing and Git whitespace checks pass. The separate sanitized ZIP requested during this work remains its original snapshot and has not been overwritten with later edits. Local Git metadata/private history and recovery files stay outside that archive and outside publication.
