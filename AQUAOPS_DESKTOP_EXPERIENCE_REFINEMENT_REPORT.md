# AquaOps desktop experience refinement

November 3, 2026 · protocol 20 · local refinement, not production certification

## 1. Current-build audit and protection

Audited the actual 26a324e working tree, rather than the October source ZIP. Read the three-pass objective, current reports, frontend/shared renderers, backend date/authorization paths, retained schemas and test suites. Existing strengths were preserved: original three-column dashboard, compact home logs/chemistry drawer, direct employee offer responses, three-step employee/photo setup, day/week/overlap calendar, recurring drafts/review/publication, scoped search, onboarding, Intelligence, explicit operational links and private timelines.

Protection checkpoint: 3cb0278. Visual-pass checkpoint: 3946d8c. Three retained workspaces were snapshotted and verified before edits. No schema migration, new module, dependency or framework was introduced. The unrelated main.py edit is excluded; its SHA-256 remains b30544e8a0fd156009f81262ba5497b28cab7d8cb0ebe30d7464638bf03e933e.

## 2. Highest-impact problems

- Staff directory lacked local name/email, role and employment-status filters. Finding an employee required command search or scanning the full table.
- Desktop form/card/table/button/drawer density varied between older and newer routes. Staff rows, avatars and action sizes needed a shared rhythm.
- Role and qualification counts were not easy to distinguish; record counts must not imply staffing eligibility.
- Schema forms relied on native validation without consistent visible required-field guidance and inline recoverable error feedback.
- Repeated chemistry audit identities and saved supplemental-limit explanations competed with the actual measurements and current warnings.
- Date-only expiry/due reminders could disagree with facility-day Intelligence near midnight when server and facility zones differed.

Existing calendar, recommendations, report definitions, three-step setup, alerts and authorization were not rebuilt merely to create more changes.

## 3. Visual refinements

Refined shared desktop spacing (4/8/12/16/24px), 40px form controls, compact table actions, 13px table body, 16px section headings, 7/8px radii, aligned card headers/icons, employee drawer progress/photo/footer spacing, schedule toolbar controls and connected metrics/timelines. Existing white/blue/red identity, focus treatments and responsive breakpoints remain.

Desktop route styling explicitly excludes dashboard card geometry. At 1280px the three main columns remained 412px each, with aligned tops; dashboard content capture remained 1400×1576px at 1440px. Urgent chemistry, staffing and corrective warnings remain visible.

Chemistry values/units and current exception flags remain in the table. Native keyboard-accessible disclosures expose saved measurement context and audit users. These are presentation changes only: evidence, creator/editor identities, saved limits, exports and history are retained. An initial denser typography pass actually increased chemistry height; visual comparison caught it, prompting the bounded disclosures and removal of inherited disclosure padding rather than hiding active warnings.

## 4. Shared components reused/refined

Reused managementFilters, filteredRecords, renderResults, the existing table helper, EmployeeAvatar/photo authorization, employee drawer, operations-sheet, schedule planning sheet, native dialogs/details, notices, record-source navigation and bounded Intl formatter cache. Staff filtering updates only the existing table and count; it does not rebuild the page or erase other unsaved forms. Required-field labels and inline form errors use the existing schema editor. No competing status store or UI framework was added.

## 5. Workflow audit and improvements

| Requested workflow | Review/verification and decision |
| --- | --- |
| Add employee | Existing Basics → Qualifications → Review retained; tighter photo/progress/action spacing; employees suite exercises drafts, photos, creation, duplicate submission and self-service |
| Edit qualifications | Existing reviewed submission/approval and retained-history paths preserved; employees/portal/qualification tests cover verification; directory counts explicitly describe records, not eligibility |
| Create shift | Existing contextual planner and mandatory review/publication remain; calendar and recurring suites exercise forms and conflicts |
| Recurring assignments | Existing calendar planner/templates retained; recurrence/DST/overnight/draft tests remain authoritative |
| Copy schedule | Existing Copy Week and preview retained; recurring browser suite verifies review/publication, no shortcut around checks |
| Review conflicts | Existing labeled warnings and full contextual detail retained; conflict/eligibility tests rerun |
| Find replacement | Existing deterministic candidate explanations, source links and final revalidation retained |
| Respond to offer | Existing direct Accept/Decline and confirmation retained; employee acceptance still does not assign a shift |
| Log chemistry | Existing protected form/drawer retained; required labels, inline errors and compact saved-context disclosures refined |
| Complete inspection | Existing checklist/failure-generated corrective task path retained |
| Create maintenance task | Existing form and compact dashboard action retained; no duplicate task mechanism |
| Review Intelligence | Existing source links, protected notes and underlying-resolution semantics retained |
| Open employee/equipment history | Existing authorized profiles/timelines retained; directory filters survive profile close, source links clear only incompatible staff filters |
| Generate report | Existing date/category filters, accessible chart data, source definitions and CSV retained |

New directory controls: normalized local name/email search, role and employment status, explicit counts, Clear filters and helpful no-match text. Missing legacy staff status retains the existing Active interpretation. Role labels and qualification-record/unverified counts make distinctions explicit without changing eligibility. Browsers verify unsaved qualification text and keyboard focus survive filtering, clearing and profile navigation.

Generic forms identify required fields with text plus native labels/constraints. Errors are announced inline and preserve values. Existing saving/disabled states, backend-confirmed success, discard guards and approvals remain. No invitations or external notifications were sent.

## 6. Measurements and performance

A replay of exact baseline 26a324e was made in a separate private source directory. Same fictional employee lookup: command shortcut + name query + profile selection = 3 controls before; local directory query + profile selection = 2 after. Both complete without a route transition. Automation observed 437ms versus 62ms in the final captured run; these are harness observations, not human task-speed claims or general improvement percentages.

Staff card at 1440px: before 1400×1186px; visual-only 1400×961px; final 1400x1091px includes the new filters/counts and qualification guidance. Final dimensions are recorded in the screenshot comparison index. The original dashboard is unchanged in measured content height. Chemistry's first attempt grew from 2053 to 2275px at 1280; final capture is 1256x1818px, after disclosure adjustments verified visually and through open/close assertions.

Measured six actual authorized API requests per endpoint. Baseline replay medians: insights 14.75ms, search 8.00ms, performance 6.90ms, own timeline 5.75ms. The final capture measured 9.90/7.15/6.15/4.70ms respectively. Runs were not controlled benchmarks and are not evidence of a universal backend speedup. No speculative database index/cache was introduced. The concrete improvement is eliminating a directory page/API reload for local filters while preserving fresh server permission checks on profile access.

A 2,001-record synthetic scale smoke exercised dashboard, calendar/filtering/search, operational tables, reports, images, restart and full recovery. Observed import 310ms, search 1201ms, dashboard 306ms, Staff 383ms and Reports 385ms under concurrent suite load. These are observations, not latency targets. Existing pagination/keyset history, bounded suggestions and lazy protected thumbnails remain. Larger facilities and realistic concurrency still need profiling.

## 7. Screenshots

All images use isolated fictional fixtures; retained real workspaces were not used for screenshots. Twelve required interfaces are captured at both 1440px and 1280px in [before](docs/review/desktop-refinement/before/) and [final](docs/review/desktop-refinement/final/). The intermediate [visual](docs/review/desktop-refinement/visual/) set proves the Pass 1 gate before workflow edits.

| Interface | Before / final filename (append .png) |
| --- | --- |
| Manager dashboard | dashboard-1440 / dashboard-1280 |
| Staff directory | staff-1440 / staff-1280 |
| Add Employee | add-employee-1440 / add-employee-1280 |
| Employee profile | employee-profile-1440 / employee-profile-1280 |
| Weekly calendar | calendar-1440 / calendar-1280 |
| Shift creation | shift-creation-1440 / shift-creation-1280 |
| Recommendations | recommendations-1440 / recommendations-1280 |
| Chemistry | chemistry-1440 / chemistry-1280 |
| Maintenance | maintenance-1440 / maintenance-1280 |
| Equipment timeline | equipment-history-1440 / equipment-history-1280 |
| Intelligence | intelligence-1440 / intelligence-1280 |
| Reports | reports-1440 / reports-1280 |

Admin/employee desktop and 390px captures plus manager-mobile are included. New harness checks overflow at 768/390/320; existing simplicity suite also checks 1440/1024/768/390/320. Screenshot comparison dimensions are in [comparison.json] (generated review artifact retained privately). Historical reports retain their milestone captures.

## 8. Timezone correction and boundary

Added AquaFormat.day: offset-bearing instants become facility ISO dates; explicit date-only/civil inputs retain their recorded day; empty/invalid inputs remain unknown. Backend date-only due/expiry alerts, employee-profile expiry-window cutoff and frontend certification/due previews now use facility day. Thirty-day civil cutoffs use calendar dates, avoiding a host-midnight shift. Tests cover Los Angeles versus Auckland, midnight, DST instants, civil gap/repeated-hour preservation and no state mutation.

No shifts, assignments, history or expiry records were converted. Existing instant storage uses ISO offsets; display uses reviewed facility timezone. Legacy offset-free schedules/availability, recurrence, publication, eligibility arithmetic and calendar boundaries still follow existing workstation conventions. A complete timezone-aware scheduling migration needs explicit historical interpretation, DST disambiguation and reviewed publication rules. See AQUAOPS_TIME_RULES.md. This sprint does not claim to solve that migration.

## 9. Accessibility

Existing semantic dialogs/focus return, keyboard shortcuts, visible focus, reduced motion, role-aware controls, table headings and protected avatars remain. Directory count is a polite status region; table-only filtering preserves input focus and unsaved fields. Required guidance and inline role=alert messages are readable without colour. Native disclosures expose audit/saved-limit details by keyboard. Measured button contrast: Add Employee 5.45:1; Clear filters 7.79:1. This is a spot check, not a whole-application contrast audit or independent accessibility certification. Screen-reader/device usability review remains necessary.

## 10. Automated verification

Final current-source run: **182/182 automated tests passed**, zero failed/cancelled/skipped (14,125.629ms). **18/18 Edge browser suites passed**: core, access, portal, chemistry, recommendations, calendar, polish, recurring, UX, consistency, optimization, search, onboarding, employees, connected, quality, simplicity and desktop-refinement. The scale/restart/full-recovery smoke also passed. Private terminal logs are retained in .private-backups/desktop-refinement; they are not part of a public source release. New regressions cover facility-day alerts, date handling, directory filtering/no-match/context/unsaved values, required fields/table headings, contrast, preserved grid geometry, source navigation and saved chemistry context. Existing tests cover roles/photos, stale writes, publication, verification, private records, persistence and recovery.

## 11. Browser verification and failure correction

Pass 1 gate ran core, calendar, employee/photo and connected suites plus the new twelve-view visual harness before Pass 2. Full regression uses installed Edge and bundled Playwright, isolated servers and fresh fictional fixtures. No real accounts were used.

A connected browser rerun caught a test synchronization race: a repeated success message from the previous task save could satisfy the next wait while its render was still running; direct test invocation opened equipment before that refresh completed. The test now waits for the save's busy state to finish before the next workflow. This preserves real verification/approval semantics rather than adding arbitrary sleeps. Initial failed runs are retained in private logs; they are not reported as passes.

## 12. Data preservation and security

All 25 non-transient table hashes match the initial protection snapshot in each of three retained workspaces, including users, account links, records, private attachments, audit history and configuration. Sessions and notification_seen are excluded as transient. Recovered copies preserve all baseline rows; the recovery tool adds its expected audit event and revokes sessions. Fresh full backups verify integrity and restore only into new private directories. main.py hash is unchanged. No database was reset, overwritten or migrated.

Server authorization, private photos, incident access, qualification verification, equipment verification, stale writes and full recovery were rerun. Existing facility isolation uses one workspace/database per facility; this is not a new multi-tenant security certification. Independent assessment, protected backup retention, operational/privacy policy review and deployment hardening remain prerequisites.

## 13. Remaining issues

- Historical civil scheduling and full facility-zone migration remain incomplete; never silently reinterpret published shifts.
- Long operational pages, wide chemistry/inspection tables and very dense calendars require realistic facility usability trials; tables scroll inside their wrappers.
- Performance observations are local samples, not scalability guarantees. No unnecessary caching or index changes were made.
- Automated coverage does not replace assistive-technology, independent security, device/browser or facility-policy/regulatory review.
- No production, safety/compliance or independent accessibility readiness is claimed. No push, deployment, purchase or external communication occurred.

## 14. Dedicated mobile sprint recommendations

Keep current mobile behaviour stable. Next, validate actual 320/390px devices with users; consider thumb-reachable contextual action placement, long operational table summaries/detail navigation, dense shift selection and report traversal. Test screen readers, large text/zoom and virtual keyboards before any new mobile layout. Preserve employee approval/eligibility boundaries and the desktop three-column baseline.

## Local launch and handoff

Use Start-AquaOps.cmd for the retained facility workspace (http://127.0.0.1:8000), Start-AquaOpsDemo.cmd for isolated fictional demo (http://127.0.0.1:8001), or Start-AquaOpsPresentation.cmd for the separate presentation fixture. The three local previews were guarded by app/protocol/process/data-location checks before refreshing; no Reset option was used. Protocol 20 is required by the frontend/launcher. Existing setup and security prerequisites in README and the local pilot checklist still apply. The separately requested Downloads ZIP is an immutable review snapshot from its capture time; this later handoff does not silently replace it.

## Completion evidence and local commits

- 3cb0278: protection checkpoint; 3946d8c: tested Pass 1 visual gate; 24a259d: verified Pass 2/3 implementation, regression tests and fresh fictional captures. This report and guides are committed separately.
- Pass 1: twelve named views at both desktop widths, shared token/control/table/drawer review, original grid equality, visual comparison and pre-workflow core/calendar/employee/connected tests.
- Pass 2: all fourteen workflow decisions documented above; direct record/context preservation and measured directory lookup; existing approval/publication/verification paths rerun. No forced simplification of workflows already working well.
- Pass 3: full automated/browser suites, scale/restart/recovery, facility-day/DST/overnight regressions, role/privacy assertions, semantic/focus/contrast/overflow checks, retained-table comparison and guarded protocol-20 local startup.
- Source groups changed: frontend shared formatting/rendering/styles and role views; backend attention/employee expiry windows plus protocol guard; launcher/package test command; meaningful automated/browser regressions; current fictional screenshots and the report/guides/README/roadmap/readiness/progress. No database schema or dependency change.
- Explicit limitations are retained rather than represented as completed external assessment: historical timezone migration, independent accessibility/security/privacy/device testing and facility-specific operating approval.
