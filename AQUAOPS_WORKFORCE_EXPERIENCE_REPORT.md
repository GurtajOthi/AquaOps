# AquaOps Workforce Experience Report

November 3, 2026 · local workforce refinement · protocol 20

## 1. Current-build audit

Audited the actual 891f9c9 source, not an older ZIP. Protection checkpoint e387a17 and verified full snapshots of all three retained workspaces precede implementation. The existing Staff Directory already had local search/role/status filters and compact avatars; employee creation already used a secure three-step/photo/draft workflow. Calendar day/week, overlap lanes, Copy Week/templates, draft review/publication, deterministic recommendations, private employee offers and manager approval were functional. Those implementations were reused.

The audit covered directory/profile/setup, qualification verification and availability, calendar/planning/coverage, recommendation explanations, offer/accept/approve state transitions, photos, permission boundaries and existing fictional demo fixtures. No new module, framework, backend schema or external service was introduced.

## 2. Friction identified

- Recommendation cards repeated technical score formulas, gave every check equal emphasis, and lacked direct employee or qualification inspection.
- A long expanded demo guide and proactive forecasting preceded the actual selected shift. The chosen coverage need should be primary; forecasting remains accessible.
- Candidate role, concise fit explanation, pending-response versus pending-approval counts and visible ineligibility reasons needed stronger hierarchy.
- Profile readiness was one dense paragraph. The route to an employee-filtered schedule required extra navigation and re-selection.
- Calendar gaps were clickable but could be far down the time grid; there was no compact contextual entry for active/upcoming gaps in the displayed period.
- Profile fetches lacked useful loading/retry UI and could race when one profile was closed and another opened before the first response returned.

## 3. Improvements completed

**Recommendations:** the selected shift now precedes forecasting, with dates/times, configured position (or explicitly Not configured), location, requirements, coverage reason, existing policy-derived urgency and offer/approval counts. The fictional guide is collapsible. Ranked candidates use compact two-column desktop cards and one column at smaller widths, with existing authorized photos/initials, role, fit score, concise explanation, workload and full check badges. Unconfigured rest/hour/qualification rules are explicitly labelled neutrally rather than implied to be independently validated limits. Full checks, conflicts, qualifications and 70/20/10 score evidence remain accessible in details. Excluded candidates remain clearly separate, with reasons visible before expanding technical details and no offer form.

**Connected actions:** View profile and Review qualifications open the existing authorized drawer without leaving the selected coverage period. Closing returns focus and retains the coverage target and unfinished offer notes. Outstanding offers distinguish waiting for an employee from Accepted / awaiting manager approval and link to existing tracking. The existing Send coverage offer, employee response, approval and revalidation paths are unchanged.

**Employee management:** active/inactive employment badges reuse existing profile status styling. Profile Overview now has compact, actionable counts for verified/unexpired credentials, expiry review, affected assignments and current/future availability windows. Each opens its existing section. Account access remains separate from staffing eligibility. Saved availability counts are explicitly not a guarantee of full-shift coverage. Manager-only Open employee schedule carries employee and next-shift date into the existing calendar, clearing incompatible area filtering. Existing profile editing, photos, draft setup, qualifications and history remain intact. Qualification expiry labels now use the facility day, preserving civil dates.

**Scheduling:** a compact coverage strip above the grid links to up to three prioritized active/upcoming staffing requirements and the full recommendations workspace. Existing urgency rules prioritize critical gaps. Ended gaps remain in calendar/history and are not promoted as current actions; an ended unfilled recommendation is not labelled resolved. Date, Day/Week, employee and area context persist on return. Existing published/draft blocks, overlaps, side panels, recurrence and review/publication are preserved.

**Reliability:** profile loading is announced, recoverable failures offer Retry profile, and delayed responses are ignored after close, replacement by another profile or session change. This uses the current drawer/API and avoids introducing another store. Required-field validation, notes, supervisor approval, current eligibility checks and backend-confirmed feedback remain mandatory.

## 4. Shared design and components

Reused AquaEmployees.avatar / protected thumbnails, the profile dialog and tabs, current status badges, AquaSchedule filters and grid, AquaCoverageStatus policy assessment, existing candidate payload/ranking, requestCard/portal submissions, native details, notices, current spacing/blue palette and existing manager/employee navigation. Scoped CSS refinements are in portal.css, employees.css and schedule.css. The original three-column dashboard and blue Pool Status panel are untouched.

Profile shortcuts use existing authorized records; no new role, file URL or endpoint exposes additional personnel data. Ranking does not use photos, appearance or protected characteristics. No generative AI model, paid API or outbound communication was introduced.

## 5. Workflow efficiency

The same fictional workflow runs against an exact pre-change source replay and the refined source. Twelve tasks are measured: the eleven requested tasks plus candidate qualification inspection. Controls count actual clicks, field edits, keyboard commands and confirmation dialogs within each task; navigation setup outside the task is excluded. Durations are automation observations, not human task benchmarks or universal speedup claims.

The concrete interaction reduction is candidate qualification inspection: command search shortcut → name query → profile result → Qualifications (4 controls) becomes Review qualifications (1). It preserves the selected shift and unfinished offer notes. Existing efficient employee setup, direct responses and required draft/publication/approval steps were intentionally retained rather than advertised as newly shortened.

Final measurements and screenshot dimensions are recorded in the evidence section below. No requirement or safety approval was removed to lower the counts.

## 6. Before/after screenshots and visual review

Fresh captures use new isolated fictional fixtures, never retained facility or demo records. The [before](docs/review/workforce/before/) and [after](docs/review/workforce/after/) sets include Staff Directory, profile, all three Add Employee steps, weekly calendar, shift planning, coverage gap, recommendations, sent offer, mobile employee response, manager approval and the resulting schedule. Representative mobile recommendation captures are included. Metadata and workflow measurements are in [comparison.json] (generated review artifact retained privately).

Review checks hierarchy, alignment, candidate density, full evidence access, badge clarity, responsive wrapping and context continuity. Required employee/manager approval states remain distinct. The actual selected shift and high-priority gaps remain visible; forecasting, full scoring and excluded detail are available without dominating the first view.

## 7. Before/after workflow comparisons

The measurement table below is generated from the completed browser journeys, including confirmations. Existing draft review/publication, employee acceptance and manager approval deliberately keep their steps. Readiness/profile actions improve navigation without claiming blanket productivity gains. Local browser durations are not controlled usability-study results.

## 8. Verification, permissions and preservation

Verification results are finalized below after current-source runs. The browser suite covers local filtering, employee creation/profile editing/photos, qualifications, availability, single and recurring scheduling, templates/Copy Week, publication privacy, conflict handling, eligible/excluded ranking, offers/decline/re-offer/accept/approve, persisted assignment/history, private employee access, search/onboarding, connected operations, responsive layouts and actual UI source navigation.

The new workforce suite additionally checks notes/target/focus retention while inspecting credentials; employee-filtered calendar navigation; Day/date context return from a coverage shortcut; historical gaps retained but not actionable; ended gaps not falsely resolved; facility-day qualification labels; closed/delayed profile response suppression; recoverable profile errors/retry; and no assignment before manager approval.

No backend eligibility/ranking/authorization implementation or schema was changed. All existing server safeguards still decide eligibility, draft visibility, photo access and approvals. No real offers, invitations or external messages were sent. All retained accounts, schedules, records, photos and audit history are preserved; full backup/recovery checks restore only into new private directories. main.py remains excluded and unchanged.

## 9. Remaining issues and operational limits

- Fit is a deterministic scheduling score, not a probability, AI prediction, credential verification or safety certification. Facilities must configure and review qualification, availability, rest/hour and area policies; missing policies are displayed explicitly.
- Legacy civil scheduling/timezone migration remains as documented in AQUAOPS_TIME_RULES.md. This sprint only corrects profile date-label interpretation and does not rewrite assignments or history.
- Large staffing pools still need realistic user/concurrency profiling and candidate-list usability trials. The current refinement preserves complete eligible/excluded evidence instead of silently truncating candidates.
- Independent accessibility, assistive-technology, privacy/security, device/browser and facility operating/regulatory review remain prerequisites for production use.
- The current facility boundary is the existing isolated workspace/database architecture, not a new multi-tenant security claim. Protected backup retention and recovery policy remain administrator responsibilities.
- Existing Add Employee, filters, recurrence/templates and direct offer responses were preserved where already strong. No unrelated redesign, public push, deployment, database reset or history rewrite occurred.

## 10. Recommendations for Expedition 2

Validate the workforce flow with managers on realistic dense rosters and calendar weeks. Test keyboard/screen-reader, large text/zoom, actual phones and virtual keyboards. Evaluate bounded candidate filtering/pagination with real scale evidence; keep exclusions and score definitions explainable. Plan explicit zoned scheduling/history semantics before multi-timezone use. Preserve approvals, verification, employee privacy and the original desktop dashboard in any subsequent refinement.

## Final measured evidence

| Fictional task | Before controls | After controls |
| --- | ---: | ---: |
| Find employee | 2 | 2 |
| Review qualifications | 1 | 1 |
| Add employee | 7 | 7 |
| Create shift through publication | 13 | 13 |
| Create recurring shifts through publication | 14 | 14 |
| Review coverage gap | 1 | 1 |
| Open recommendations | 1 | 1 |
| Inspect candidate qualifications | 4 | 1 |
| Send coverage offer | 2 | 2 |
| Employee accepts offer | 2 | 2 |
| Manager approves offer | 3 | 3 |
| Confirm schedule update | 3 | 3 |

Counts include observed confirmation dialogs and within-task route selection. Employee creation completes a basic record with optional qualifications skipped, accurately marked pending setup; no invitation or qualification verification is inferred. Candidate qualification inspection is measured before entering an offer note; if a note is already unfinished, the existing discard-warning acknowledgement remains before opening an editable profile. Closing without saving retains that note, as tested. Profile saves may refresh the underlying view; their existing warning is preserved.

Desktop recommendation capture: 4754 to 3394px at 1440px, with the same fictional roster and coverage need. Candidate mobile capture: 7136 to 7169px at 390px. Mobile is not claimed shorter: direct profile actions retain useful controls, and broad mobile navigation remains a later sprint. Profile drawer remains 600×1000px in the 1440px capture, with a scrollable body.

**Final verification:** 182/182 automated tests passed, zero failed/skipped/cancelled (14,920.0034ms). All 19 Edge browser suites passed: core, access, portal, chemistry, recommendations, calendar, polish, recurring, UX, consistency, optimization, search, onboarding, employees, connected, quality, simplicity, desktop-refinement and workforce. The final workforce/recommendation reruns also passed after visual/countdown polish. The 2,001-record scale, restart/persistence and full recovery smoke passed (observed import 83ms, search 517ms, dashboard 400ms, Staff 291ms; samples are not service guarantees or controlled speedup comparisons).

The new workforce suite tests populated candidates as well as resolved views at 1280/1024/768/390/320, actual published-shift detail/editing, profile retry/races, keyboard focus return, custom-action contrast 6.73:1, notes and coverage-target retention, twelve journeys and no early assignment. Before/after role setup uses only fresh fictional fixtures. Existing suites separately cover administrator/manager/employee authorization, private photos and incidents, templates/Copy Week/publication, qualification rejection/verification and historical recovery. No independent accessibility/security certification is claimed.

Initial failures were investigated rather than counted as passes: a wording change broke an existing browser expectation, so the established request label was retained; the new shortcut fixture was corrected to inspect its target day (only three prioritized links are shown in a week); a direct API-created historical fixture required an explicit schedule refresh before inspection. The final assertions confirm historical gaps remain visible and are not labelled resolved. Existing milestone screenshots regenerated by the full suite were restored to their prior committed versions; new workforce screenshots are retained separately.

All 25 original non-transient table hashes still match across three retained workspaces. Fresh snapshots and recovery into new private directories preserve baseline rows, add only the expected recovery audit event and revoke restored sessions. The unchanged main.py SHA-256 is b30544e8a0fd156009f81262ba5497b28cab7d8cb0ebe30d7464638bf03e933e. No schema/dependency change, push, deployment or live hosting modification occurred.

## Local handoff

Protection checkpoint e387a17; verified implementation/evidence commit 4bf3f66. This report, usage guides, README, progress, roadmap and release readiness are committed separately. Source changes are limited to frontend/employees.js and employees.css, recommendations.js and portal.css, schedule.js and schedule.css, the Staff employment badge in script.js, package.json, tests/browser-workforce.cjs and new docs/review/workforce evidence. Backend/schema/ranking rules are unchanged.

Launch with Start-AquaOps.cmd or Start-AquaOpsDemo.cmd. Existing local previews stay on protocol 20 because the backend contract is unchanged; reload the browser to fetch the new static assets. The fictional demo is http://127.0.0.1:8001/#recommendations. No existing demo generation was reset. The earlier Downloads source-review ZIP is a separate immutable snapshot; this expedition does not silently replace it.

### Published-shift visual correction

The final actual edit-panel review exposed oversized scheduling checkboxes inherited from generic control sizing. Scoped planner styles now keep native boxes at 18px, align them beside their labels and retain a 40px desktop / 44px mobile clickable label. Calendar, recurring and workforce suites were rerun after this CSS-only correction. The workforce regression checks actual geometry, checked/unchecked behavior, mobile label target height and editor overflow. No scheduling rule or publication step changed.
