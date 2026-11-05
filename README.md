# AquaOps

For a local fictional walkthrough, start **Start-AquaOpsPresentation.cmd** and use the account details printed by the launcher. The five-minute script covers scheduling, pool operations, reporting and the employee portal. [Demonstration script](AQUAOPS_DEMONSTRATION_SCRIPT.md) · [Feature summary](AQUAOPS_PRODUCT_OVERVIEW.md) · [Optional questionnaire](AQUAOPS_EARLY_FEEDBACK_QUESTIONNAIRE.md)

## Facility Operations — protocol 22

Chemistry history now has reviewed area/date filters, source-linked follow-up, filtered CSV and accessible record-sequence trends. Guided inspections distinguish private **Save draft** from validated **Submit**, preserve changed-template answers for review and retain protected evidence. Contextual maintenance/equipment workspaces connect assignment, progress and supervisor acceptance while keeping equipment status verification separate. The original three-column dashboard and blue Pool Status panel remain intact.

Verified locally: 194 automated tests, 23 browser suites, thirteen baseline/current operational journeys and a 2,001-record restart/recovery check. See the [Facility Operations report](AQUAOPS_FACILITY_OPERATIONS_EXPERIENCE_REPORT.md), [screenshots and measurements](docs/review/facility-operations/README.md) and [acceptance evidence](docs/review/facility-operations/acceptance.md). These are local verification results, not production or regulatory approval.

## Desktop refinement — protocol 20

The original three-column dashboard remains intact. Shared desktop controls, tables and drawers now follow a compact spacing system. Staff Directory adds local search/role/status filtering that preserves unsaved form values and profile context; chemistry audit/saved-limit context expands without hiding current warnings. Facility-day reminder corrections preserve all historical civil schedules. See [desktop refinement evidence and limitations](AQUAOPS_DESKTOP_EXPERIENCE_REFINEMENT_REPORT.md) and [time rules](AQUAOPS_TIME_RULES.md).

**A full-stack aquatic facility operations platform with explainable staffing recommendations and private employee workflows.**

AquaOps brings schedules, qualifications, inspections, maintenance and pool records into one local application. Supervisors can identify uncovered periods and operational follow-ups, while employees get a clear view of their own responsibilities.

The project grew from a compact dashboard prototype into a persistent, role-based application. Its original three-column manager dashboard remains the visual foundation. The current release is a **locally runnable MVP**, with automated and browser verification; it is not approved for production or regulatory use.

The local demonstration candidate is **0.4.0-rc.2**. The release report records the exact source checkpoint, package checksum, test results and hosting requirements. [Release-candidate report](AQUAOPS_RELEASE_CANDIDATE_REPORT.md)

## A look inside

These screenshots come from isolated fictional fixtures. No real employee or facility records are shown.

### Manager dashboard

[Manager dashboard: staff roster, maintenance and pool status] (generated review artifact retained privately)

### Employee portal

<img src="docs/review/release-candidate/employee-mobile.png" alt="Private mobile employee dashboard with next confirmed shift, coverage offers and actionable duties" width="390">

### Weekly scheduling

[Weekly calendar with red coverage gaps and area-coloured assignments] (generated review artifact retained privately)

## Core features

| Area | Implemented workflows |
| --- | --- |
| Managers and administrators | Staff Roster / Maintenance Schedule / Pool Status dashboard, Facility Logs, account management, permissions, structured facility setup with inactive drafts, reviewed areas/hours/positions and qualification rules |
| Private employee portal | Own shifts/week, availability and recurring patterns, time-off/coverage requests, offers, duties/photos, credential submissions, approved documents and authorized daily operations |
| Staffing | Interactive day/week calendar, qualification-aware assignments, conflict detection, coverage requirements, urgency, explainable candidates and supervisor-approved replacements |
| Operations | Timestamped chemistry and supplemental measurements, configurable limits, history/charts, corrective actions, equipment and maintenance progress/evidence |
| Inspections | Custom opening/closing templates, retained results, failed-item corrective tasks and evidence attachments |
| Records | Inventory adjustments/low stock, controlled document uploads, confidential incident submission and restricted review |
| Intelligence and traceability | Evidence-backed dashboard insights, proactive qualification/assignment review, authorized employee/equipment timelines, separate work acceptance and equipment verification |
| Reporting | Filtered operational summaries, staffing/replacement/certification forecasts, source-defined period metrics, accessible chart data and CSV |
| Reliability | SQLite transactions, stale-write protection, audit history and verified full snapshots restored into new directories |

Role-aware Quick Actions open working forms. **Action Required** consolidates operational issues with priority, explanations, read state and direct workflow links. Saved records resolve issues; marking an alert read does not resolve the work.

## Recurring schedules and draft publication

Open **People & Scheduling → Schedule**. **Add Shift**, **Recurring shifts**, **Copy Week**, **Apply Template** and **Review Draft Schedule** open a planning sheet on the calendar. Daily, weekly, biweekly and custom patterns preserve local clock times. Generated schedules are saved as private manager drafts; publication revalidates every assignment before employees can see it. Occurrence/future/entire-series edits preserve historical records and archive cancellations. Position-specific unfilled requirements connect to existing ranked replacements and approval. [Practical guide and demo](AQUAOPS_RECURRING_SCHEDULING.md).

## Explainable shift recommendations

The recommendation engine is **deterministic; it does not use a generative AI model** or send employee records to an external API.

1. Detect a saved staffing gap or employee coverage request.
2. Check active employment, certifications through shift end, confirmed availability, approved leave, schedule overlap, configured rest/hour limits and area eligibility.
3. Rank only eligible employees using recorded workload and soft preferences. Candidate cards explain every check and the 0–100 fit score. A scoring reference is not a legal work-hour limit.
4. A manager sends an in-app offer; the employee accepts or declines.
5. A supervisor approves after fresh eligibility/capacity checks in a transaction. **Acceptance alone never assigns a shift.** The schedule, audit and alerts update from the saved decision.

[Detailed scoring and workflow guide](AQUAOPS_SHIFT_RECOMMENDATIONS.md)

## Technology and architecture

- **Frontend:** vanilla JavaScript, HTML and CSS; responsive manager and employee experiences; no build step.
- **Backend:** Node.js 24 built-in HTTP server and server-side authorization.
- **Storage:** built-in SQLite, WAL/full synchronous transactions, operational workspace plus account/session/file/audit and private workflow tables.
- **Authentication:** salted scrypt hashes, expiring HttpOnly/SameSite cookies, CSRF checks and account/session revocation.
- **Testing:** Node test runner and Playwright with Microsoft Edge.
- **Image processing:** pinned Sharp dependency for decoded, metadata-free employee portraits. No cloud account, AI API key or database service is required.

```mermaid
flowchart LR
    M[Manager / administrator UI] --> H[Node HTTP API]
    E[Private employee portal] --> H
    H --> A[Authentication and authorization]
    A --> W[Operational and employee workflows]
    W --> R[Deterministic eligibility and ranking]
    W --> D[(Local SQLite)]
    D --> B[Verified recovery snapshots]
```

One facility is stored per database/server. Separate scoped APIs enforce employee privacy; frontend visibility is not the access boundary. Trusted legacy operator/viewer roles intentionally have broader shared access. [Technical documentation](AQUAOPS_TECHNICAL_GUIDE.md) explains role details, formats and recovery.

## Local setup

Requires **Node.js 24.14+ within 24.x** (verified on 24.22.1) and a current browser. SQLite uses Node's built-in API. Run `npm install` for the pinned Sharp image-processing dependency; alternatively, use `pnpm install --frozen-lockfile` with the included lockfile.

```powershell
git clone https://github.com/GurtajOthi/AquaOps.git
cd AquaOps
npm install
node server.js
```

Open **http://127.0.0.1:8000** and keep the terminal open. On a new installation, read the generated local setup token at `data/setup-token.txt`, then create your own administrator account. **There are no default real-facility credentials.** On Windows, `Start-AquaOps.cmd` finds a compatible Node runtime, starts a hidden preview and opens the browser.

Optional variables: `PORT` (default 8000), `AQUAOPS_DATA_DIR` (default `data/`) and launcher-only `AQUAOPS_NODE`. See [.env.example](.env.example); .env files are not loaded automatically. The server binds only to 127.0.0.1. Keep the same data directory to preserve records.

## Fictional demo and presentation

```powershell
node tools/demo.cjs start
# Independent replayable presentation on port 8002:
node tools/demo.cjs start --presentation
```

The ordinary demo uses **8001**; presentation uses **8002**. Windows alternatives: `Start-AquaOpsDemo.cmd` and `Start-AquaOpsPresentation.cmd`. The launcher prints **demo-only** credentials for generated fictional accounts. They are reproducible sample credentials, never live credentials. Confirm the **Demo Mode** banner.

Twelve fictional employees, qualifications, gaps, operations/history, sample documents and a labeled illustration are generated into separate retained directories. Real records are not copied or overwritten. Use separate browser profiles/private windows for simultaneous roles; ordinary tabs share a session. [Ten-step walkthrough and safe replay](AQUAOPS_DEMONSTRATION_SCRIPT.md).

## Testing and verification

Latest local verification: **180 automated tests, seventeen Edge browser suites, and a 2,001-record persistence/recovery smoke test passed**. The current local feature release includes intelligence, connected histories, reviewed corrective work and recurring schedule publication. This local release has not been pushed to GitHub. Coverage includes roles, CRUD, scheduling conflicts, offer/accept/approve, private employee workflows, uploads, CSRF/revocation, stale updates, recovery and responsive layouts. [Simplicity verification and screenshots](AQUAOPS_SIMPLICITY_AND_UX_AUDIT.md).

```powershell
node --test tests/*.test.js
```

Browser tests need Playwright and an installed supported browser (development only). For example, install Playwright with `npm install --no-save --package-lock=false playwright`, then:

```powershell
$env:AQUAOPS_BROWSER_CHANNEL = 'msedge'
npm run test:browser
node tests/scale.cjs
```

If npm is unavailable, run the seventeen browser scripts listed in [package.json](package.json) directly with Node. Set `AQUAOPS_PLAYWRIGHT` to an existing Playwright package path if needed. Tests create ignored synthetic fixtures, not live facility records. The app itself requires no Playwright package.

## Development status and limitations

This is a locally usable MVP within the documented scope, not a hosted or production-certified system. Configured staffing and chemistry warnings do not prove compliance or pool safety. Authorized operators must verify credentials, thresholds, procedures and observations.

Remaining work includes independent security/privacy/accessibility and facility safety review, protected off-device recovery rehearsal, network TLS/MFA/hosting, malware scanning, formal retention/purge, encrypted storage and scheduled off-device backups. Reviewed structured settings enforce configured weekly hours, areas, positions and qualification requirements; legacy notes remain informational. Holiday exceptions and broader employment/safety policies need separate review. Offset-free timestamps need manual DST ambiguity review. No external invitations/SMS/email or generative AI are configured. [Release readiness](AQUAOPS_RELEASE_READINESS.md) lists exact boundaries.

## Documentation

- [Administrator guide](AQUAOPS_ADMIN_GUIDE.md) · [Employee guide](AQUAOPS_EMPLOYEE_GUIDE.md)
- [UI/UX optimization and verified before/after screenshots](AQUAOPS_UI_UX_OPTIMIZATION_REPORT.md)
- [Date/time presentation, gear and header menus](AQUAOPS_UI_CONSISTENCY_REPORT.md)
- [Navigation, notifications and employee calendar](AQUAOPS_UX_REFINEMENT_REPORT.md)
- [Recurring schedules and publication](AQUAOPS_RECURRING_SCHEDULING.md)
- [Team calendar](AQUAOPS_TEAM_SCHEDULE.md) · [Staffing recommendations](AQUAOPS_SHIFT_RECOMMENDATIONS.md)
- [Technical setup, roles and recovery](AQUAOPS_TECHNICAL_GUIDE.md)
- [Fictional demonstration](AQUAOPS_DEMONSTRATION_SCRIPT.md)
- [Roadmap](AQUAOPS_MASTER_ROADMAP.md) · [Development progress](AQUAOPS_PROGRESS.md)
- [Pilot checklist](AQUAOPS_LOCAL_PILOT_CHECKLIST.md) · [Release readiness](AQUAOPS_RELEASE_READINESS.md)

Local databases, sessions/setup material, uploads, test fixtures and operational backups are excluded from publication. Never commit actual facility data or reuse demo credentials for real accounts.

## Search and guided setup

Use the header search icon or Ctrl+K / Cmd+K to find authorized records and actions. Arrow keys and Enter open results; Escape closes the palette. Staff, equipment, shifts, gaps, maintenance, inspections, chemistry, inventory and approved document metadata are role-filtered on the server. Employee search exposes only permitted own/assigned records. Incident contents and staff private fields are excluded. No external search provider or generative AI is involved.

Facility Setup now guides supervisors through six steps: facility information, areas/equipment, staff/qualifications, scheduling, pool operations, and final review. Save progress resumes an inactive shared draft. Live settings change only after explicit authorized review, with confirmations for future scheduling effects and removals. Existing records and published shifts remain. The compact Getting Started menu disappears after completion. Timezone is metadata; keep server/browser clocks aligned with the facility. Wizard completion does not establish operational readiness or compliance.

See [the feature report](AQUAOPS_SEARCH_ONBOARDING_REPORT.md) for acceptance evidence, fictional screenshots and limitations. Search/onboarding were introduced in protocol 15; the current local simplicity release uses protocol 19.

## Employee management

Staff now includes a compact **Add Employee** drawer: Basics, Qualifications, then Review. First name, last name and primary role are required; work email and additional setup are optional. Inactive setup drafts resume safely and never enter the staff/coverage model. Duplicate-email warnings link to the existing authorized profile; separate records require explicit confirmation. Creation does not create login access or verify qualifications.

Employee profiles organize existing overview, qualifications, availability, schedules, requests and relevant activity. Optional portraits support crop, reposition, zoom, replacement and removal. Sharp validates and re-encodes JPEG/PNG/WebP into protected WebP portraits/thumbnails; original images and EXIF are not retained. Portraits appear in compact roster rows, profile/account areas, shift details and replacement candidates. Employees can manage only their own photo and work email; supervisor-controlled fields and credential verification stay protected.

See [the employee UX report](AQUAOPS_EMPLOYEE_UX_REDESIGN_REPORT.md) for fictional screenshots, verification and storage/recovery limitations. Full SQLite backups include private portraits and employee drafts; operational JSON is not a complete profile recovery format. This employee feature was introduced in protocol 16; the current simplicity release uses protocol 19.


## Intelligence and connected operations

**AquaOps Intelligence** adds compact source-backed findings beneath the preserved dashboard columns. Each finding explains the record condition, rule, urgency, time window and next step. Acknowledgment does not resolve work, and changed evidence prompts a fresh review. Existing employee/equipment views provide authorized, filtered activity histories.

A 28-day assignment review identifies expiry, verification-evidence, availability and conflict concerns without predicting absences. A supervisor can initiate the existing replacement workflow; employee acceptance and manager approval still precede assignment changes. Failed inspections keep their existing corrective tasks, with explicit equipment links, evidence and separate supervisor work acceptance. Completion never automatically makes equipment Operational.

Reports now compare saved-record periods with precise metric definitions, source links, accessible chart data and CSV. Current snapshots are labeled separately from history; missing dates and unreliable timezone duration calculations are disclosed. No composite safety/compliance score or invented inspection completion baseline is generated.

Protocol 17 verification: **173 automated tests, 15 Edge browser suites and the 2,001-record scale/recovery smoke passed**. [Implementation report, actual fictional screenshots, calculation rules and limitations](AQUAOPS_INTELLIGENCE_AND_CONNECTED_OPERATIONS_REPORT.md). Existing civil schedules remain workstation-local; this is not a complete timezone migration or production-readiness certification.


## Product quality refinement

Protocol 18 preserves the original dashboard and existing workflows while protecting unsaved Intelligence/risk-review notes, restoring dialog focus, clarifying stale versus accepted maintenance work, and using the configured facility timezone for actual instants. Civil schedules and expiry dates remain unchanged. Immutable formatter reuse and request-local state sharing improve measured local Reports/notification latency without caching eligibility decisions.

**177 automated tests, 16 Edge suites and the 2,001-record persistence/recovery smoke pass.** [Quality report, before/after screenshots and measured results](AQUAOPS_PRODUCT_QUALITY_REPORT.md) · [Explicit time rules and remaining migration requirements](AQUAOPS_TIME_RULES.md). This remains a locally verified product, not an independently certified production release.


## Simpler everyday workflows

Protocol 19 keeps the original three-column dashboard while replacing permanent detail with five-row log previews, full-history links, a validated chemistry drawer and concise credential/checklist summaries. Employee offers have direct Accept Offer / Decline Offer controls, with supervisor approval still required. Staff search opens the existing profile directly; report exports are beside their filters.

Measured fictional pages are shorter: desktop manager 2572→1791px, mobile manager 5275→4055px, mobile employee 1810→1472px. Search removes one click and one page transition; declining removes a dropdown edit. Chemistry intentionally adds an open-panel click rather than permanently occupying the homepage. [Current-build audit, ten screenshot pairs, measurements, tests and limits](AQUAOPS_SIMPLICITY_AND_UX_AUDIT.md). Verification: 180 automated tests, 17 Edge suites and the 2,001-record persistence/recovery smoke pass. No new product module, dependency or database migration.

## Connected workforce experience

Scheduling, employee profiles and explainable replacement recommendations share direct record actions and preserved context. Candidate cards show role, scheduling fit, eligibility checks and workload; unconfigured policies and exclusions remain explicit. Managers can inspect qualifications, send an in-app offer and review its response before approving an assignment. Profile readiness counts are not staffing certification. The original dashboard and existing approval/publication safeguards remain. [Workforce audit, 34 before/after captures, twelve measured journeys, tests and limitations](AQUAOPS_WORKFORCE_EXPERIENCE_REPORT.md). Verification: 182 automated tests, 19 Edge suites and 2,001-record persistence/recovery smoke.
