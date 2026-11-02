# AquaOps intelligence and connected operations

Local release: November 2, 2026 · protocol 17. No push, deployment, paid service or external notification was performed.

## Audit and protection

The existing application already had operational alerts, deterministic staffing eligibility/ranking, approval transactions, protected employee profiles/photos, recurring schedule drafts, chemistry follow-ups, failed-inspection corrective tasks, equipment associations/verification, reports, command search and guided setup. These were extended rather than replaced. Employee Activity previously displayed a limited audit excerpt; equipment details exposed related records without a combined chronological history. Task completion did not have a separate, fingerprinted work-acceptance record. Facility timezone was metadata while schedules used workstation-local civil times.

The initial inspection covered frontend/backend modules, models, authorization, relationship fields, SQLite/private workflow tables, tests, demo tools, documentation and local Git checkpoints. Visual baseline `cb2c482` and later functional refinements were preserved. Checkpoint `2fe8d42` precedes this implementation; the prior employee release is `6faf609`. Implementation checkpoint: `a718980`; a subsequent qualification-summary correction excludes expired credentials from current readiness counts.

Verified full snapshots were made before changes. After the preview refresh, all **23 baseline non-transient tables** matched their initial snapshots in each of the real, ordinary-demo and presentation workspaces. Sessions and notification-seen state were excluded from comparison. The two additive tables were empty in these retained, unvisited workspaces. Revisions/operational record counts remained 0/0, 5/125 and 3/122. Fresh full snapshots and restores into new private directories passed integrity checks; restored sessions were revoked. The preexisting user edit to `main.py`, original history, older snapshots and sanitized ZIPs remain preserved.

## Implemented and tested

| Capability | Behavior and acceptance evidence |
| --- | --- |
| AquaOps Intelligence | Compact three-card priority section between the unchanged three-column grid and Facility Logs; View All, category/status filters and pagination; explanation, rule, time window, source links, next action and traceable review history |
| Evidence and lifecycle | Stable rule/entity IDs; related gap/limited-pool findings consolidated; New, Acknowledged and Under Review; changed evidence returns to New; source evaluation controls Resolved/No longer current. A read/dismiss action never completes work |
| Staffing readiness | Next 28 days of saved future assignments checked against existing eligibility, qualification expiry, explicit verification evidence, combined availability windows, conflicts and time-review warnings. Missing information and policy/evidence warnings remain distinct from confirmed saved-record conflicts |
| Planned replacement | A supervisor can open risk/candidate evidence and initiate the existing Coverage request. Existing offer, employee accept/decline and supervisor approval remain mandatory. Browser verification confirms the incumbent remains assigned until approval |
| Equipment timeline | Existing detail sheet consolidates explicitly linked tasks, inspection findings, progress/evidence, task reviews, equipment observations and relevant audit changes. Type filters, protected attachments and 20-event keyset pages |
| Employee timeline/readiness | Existing Activity tab supports permitted own-record history and supervisor scope; qualifications, recorded expiry milestones, availability, assignment/request changes and relevant audit history. Overview distinguishes current verified credentials, expiry risks, account status and scheduling readiness |
| Connected corrective work | Inspection failures keep their existing corrective task. An authorized manager links that task to equipment/employee, records progress/evidence, requests review and records acceptance or changes requested. No duplicate task is created |
| Work acceptance | A review fingerprints current task content and all progress records. Reopening/editing work invalidates current acceptance; stale review decisions are rejected. Equipment operational verification remains a separate existing workflow |
| Facility performance | Existing Reports gains date filters, equal prior-period comparison, clearly separated current snapshots, staff-hour chart, accessible source data, metric definitions, source drill-downs and CSV. Unknown timestamps and unavailable durations are disclosed |
| Existing alerts | New connected rule findings join the existing supervisor notification system with stable identities. Employee aggregate/history restrictions remain enforced by APIs |

No ranking uses appearance, protected characteristics, generative AI or an external model. No chemical treatment is prescribed. No software result establishes regulatory compliance or facility/water safety.

## Relationships and storage

Existing identifiers are reused: `task.equipmentId`, `task.inspectionId`, `inspection.results[].taskId`, `taskupdates.taskId`, `task_staff`, qualification/staff IDs, shift IDs, request targets and approved assignments. Similar names never establish equipment history. Current explicit links do not prove historical causation.

Two additive SQLite tables are created on startup:

- `task_reviews`: immutable review rows keyed by review ID, task ID, decision, actor, timestamp, notes, previous review and content fingerprint.
- `intelligence_state`: stable finding identity, latest evidence, first/last observation, review state and traceable transitions.

Indexes support task-review lookup and audit time/entity queries. Canonical workspace schema and existing records are unchanged. Old snapshots without these tables remain supported; new full-snapshot verification validates their contents. Full SQLite recovery includes these histories. Operational JSON export alone does not include private workflow tables and is not complete recovery.

## Rules and metric integrity

- Staffing forecasts examine saved shifts ending after now and starting within 28 days. Mandatory checks reuse the scheduling engine. A verified credential expiring before shift end is evidence of an assignment risk, not a prediction that renewal will fail. When facility policy allows Recorded credentials, missing Verified evidence is explicitly a review warning, not a silently imposed assignment rule.
- Limited replacement pools mean at most one employee currently passes shared checks with recorded availability for an unfilled requirement. Three distinct future requirements with gaps trigger a recurring-period finding. Overlapping requirements are not represented as unique facility demand.
- Repeated equipment work means at least three distinct explicitly linked tasks with recorded creation times in the last 30 days. Progress rows on a single task are not separate repairs. Unknown/future creation timestamps are excluded.
- Repeated checklist findings mean at least three distinct inspections in 30 days sharing checklist/template identity and item label. This grouping does not infer equipment identity or root cause.
- Repeated chemistry exceptions mean at least three dated readings with numeric, unit-comparable exceptions against current configured limits in 30 days. Missing/unit-mismatched values are excluded. Changed limits do not establish retrospective regulatory violations.
- Severity reuses documented existing alert rules; connected recurring/verification findings are warning, missing-evidence forecast findings info, and confirmed assignment issues warning. Every card exposes the applied rule. Existing high-urgency configured alerts can be critical.
- Scheduled hours sum full current assignments grouped by start date; this is neither attendance nor historical publication state. Requirement shortfall is gap duration multiplied by missing headcount; overlapping requirements may double-count demand.
- Maintenance creation is creation-date filtered. First completion events come from available audit transitions for retained tasks; creation-to-first-completion means require known valid ordered timestamps. This is not independently verified repair duration. Reopened work is not counted as multiple first completions.
- Inspection counts use actual saved executions. A current `nextDue` field cannot support a historical scheduled-versus-completed rate, so no such rate or fabricated baseline is displayed.
- Open/overdue work, pending verification, unexpired latest-per-credential qualification coverage and affected upcoming assignments are current snapshots, clearly separated from historical period comparisons. Prior-period zero counts mean no included saved records, not proven absence of activity.
- Ranges are valid inclusive calendar dates, limited to 367 days; comparison uses the preceding equal-length period. CSV uses the existing formula-escaping exporter.

## Timezone handling

New instant-event displays and report day grouping use the validated facility timezone, or server timezone when not configured. Date-only credentials remain civil dates. Existing civil shift/availability timestamps are preserved and labeled; no published shifts or historical values are rewritten. Skipped/repeated clock endpoints use the existing calendar warnings. Staff-hour totals/charts are withheld when facility/server zones differ or relevant civil endpoints are ambiguous/nonexistent. Count metrics and source records remain available.

A comprehensive timezone-aware scheduling migration remains incomplete. Existing eligibility horizon, recurrence and legacy notification calculations still use workstation/server-local conventions. Align facility, browser and server zones for a supervised local pilot; test DST and historical policy changes before any broader deployment.

## Permissions and privacy

Authentication, CSRF, current-user fencing, SQLite transactions and revision checks are reused. Connected aggregate APIs and equipment histories require supervisor authorization. Employees can fetch only their own permitted employee timeline; other employee/equipment histories return not-found. Administrative account audit events remain administrator-only. Timeline SQL projects safe metadata instead of returning audit bodies; confidential incidents, passwords, sessions and unrelated personnel narratives are excluded. Protected files still use existing record-level authorization. No external transmission or invitation service was added.

Facility isolation is the existing one-facility-per-database/server boundary, not a new multi-tenant cloud claim. Existing operator/viewer roles retain their documented broader legacy shared access; deployment policy must review those roles.

## Verification

- Final readiness correction excludes expired credentials from current verified counts and labels the employee summary accordingly; the full automated suite and employee/connected browser workflows passed again.
- **173/173 automated tests passed**, zero failures/skips. The 12 new connected test cases cover rule evidence/deduplication, expiry versus missing verification, combined availability/conflicts, exact metric examples, timezone/DST safeguards, permissions, explicit linking, changed-evidence review reset, fingerprinted acceptance/stale edits, paginated history/filtering, incident suppression, replacement request reuse, restart and full recovery.
- **15/15 Edge browser suites passed**, zero reported page errors: base application, access, portal, chemistry, recommendations, calendar, polish, recurring schedules, UX, consistency, optimization, search, onboarding, employees and connected operations.
- The new browser suite exercises the actual manager and employee interfaces: preserved grid; review-state save; future-expiry evidence; supervisor replacement request → offer → employee acceptance → supervisor approval; explicit inspection/task/equipment association; completion → pending review → acceptance without equipment-status promotion; own employee history; equipment history; Reports/CSV; 390px overflow checks.
- Existing base geometry assertions now check the original grid remains compact and Facility Logs follows Intelligence without overlap. A formerly broad inspection selector is scoped to retained inspection records. The alert regression now verifies completion remains actionable until explicit work acceptance.
- **2,001-record scale smoke passed**, including desktop/390px pages, search, filtered schedule, exports, restart persistence, full recovery, retained account login and revoked recovered sessions. Observed search 382ms, desktop Reports 430ms, Dashboard 271ms in this run; these are local observations, not performance guarantees.
- All three retained workspaces passed pre/post table comparison and separate verified snapshot recovery. No real records were seeded, edited or reset. New feature browser screenshots use newly generated isolated fictional data.

Commands: `node --test tests/*.test.js`, `npm run test:browser`, `node tests/scale.cjs`. Browser commands require installed Playwright plus Edge; configure `AQUAOPS_PLAYWRIGHT` and `AQUAOPS_BROWSER_CHANNEL=msedge` when Playwright is supplied outside the project. Initial scale attempt lacked that environment variable and was rerun successfully. Intermediate browser failures were selector/placement assumptions and a case-sensitive CSV assertion; corrected runs passed. Private execution logs remain local and ignored.

## Actual screenshots

[Original manager dashboard with compact Intelligence] (generated review artifact retained privately)

| Interface | Fictional capture |
| --- | --- |
| Evidence and review state | [AquaOps Intelligence] (generated review artifact retained privately) |
| Forecast and replacements | [Staffing risk] (generated review artifact retained privately) |
| Explicit corrective association | [Inspection to maintenance] (generated review artifact retained privately) |
| Equipment history | [Equipment timeline] (generated review artifact retained privately) |
| Employee history | [Employee timeline] (generated review artifact retained privately) |
| Employee history on phone | [Mobile own history] (generated review artifact retained privately) |
| Performance | [Reports] (generated review artifact retained privately) |
| Mobile performance | [Phone reports] (generated review artifact retained privately) |
| Mobile dashboard | [Phone dashboard] (generated review artifact retained privately) |

Existing fictional regression captures were refreshed by their suites; they are not photographs of real personnel. Manager dashboard, equipment timeline and desktop/mobile performance captures were visually inspected.

## Files and components

New: `backend/operational-intelligence.js`, `backend/connected.js`, `frontend/connected.js`, `frontend/connected.css`, `tests/connected.test.js`, `tests/browser-connected.cjs`, this report and fictional captures under `docs/review/connected-operations/`.

Integrated: `backend/app.js`, `backend/experience.js`, `backend/employees.js`, `tools/storage.cjs`; frontend script, employee profile, recommendations, equipment UX and asset registration; `server.js`, launcher protocol, package browser command, launcher/base/polish regressions. README, master roadmap, progress, readiness and practical guides document the change. Reused avatar, dialog/sheet, icon, forms, dirty-state, formatting, CSV and record-navigation conventions. No runtime dependency was added.

## Limits and next priorities

Implemented and tested locally does not establish production, safety, privacy or accessibility certification. Remaining review includes real devices and other browsers, formal accessibility testing, supervisor procedures and separation-of-duty policy, filesystem encryption/access, secret/backup retention and restore drills, operational/regulatory validation and deployment prerequisites.

The system has no training-completion model, historic inspection schedule ledger, immutable past staffing publication snapshots or reliable historic threshold-version comparisons; none is fabricated. Timelines disclose missing dates and use explicit current/audited associations. Recorded expiry milestones are not proof of actual renewal/absence. Actor usernames are available metadata, not identity verification. Current work acceptance is separate from equipment observation; this release does not require a different reviewer than the person recording work.

Timeline audit reads use keyset pagination and 21-row SQL limits after filtering. Metadata events and analytics still operate on the existing loaded workspace; repeat/forecast rules can grow with staff/shift history. Intelligence review history is retained locally without an automatic retention policy. Large multi-year databases need profiling, retention policy and query/schema evolution before scale claims. The scale smoke is a regression check, not a concurrency benchmark.

Potential differentiation is demonstrated by source-linked explanations, proactive expiry review, connected task/equipment evidence and approval-safe handoffs. No empirical comparison against DigiQuatics was performed and no superiority is claimed. A municipal pilot should measure time-to-find a source record, time-to-approved replacement, missed/false-positive insight rates, task verification clarity and new-manager usability against an agreed baseline.

Recommended next work: timezone-aware scheduling migration with explicit historical treatment; historical inspection/publication and threshold-version ledgers; tested retention/pagination for multi-year insights; independent privacy/security/accessibility review; real-facility policy review and supervised usability pilot. Keep human approval and current mandatory eligibility checks at every assignment change.
