# Facility Operations experience — Expedition 2

Completed and verified locally, November 3, 2026, protocol 22. This is a local refinement release, not production or regulatory approval. Original source 759d96f; protection checkpoint ee6dc91; implementation checkpoints eb6fda9, ff90aa9, 084826d and 883a3ed; final verified source/evidence is committed locally after this report. No push, deployment, reset, service purchase or external messages.

## 1. Current-build audit

The current source, tests, operational screens, original dashboard and documentation were inspected. [The audit plan](AQUAOPS_FACILITY_OPERATIONS_EXPERIENCE_PLAN.md) records ten concrete friction points and the full acceptance scope: unknown area provenance, wide chemistry history, timestamp guidance, repeated source selection, unguided checklists, inspection filtering/status ambiguity, evidence selection feedback, split maintenance controls, equipment context and source navigation. Working modules were reused rather than rebuilt.

## 2. Existing workflows preserved

The original three-column Staff Roster / Maintenance Schedule / blue Pool Status dashboard, branding, navigation, employee portal, authentication, authorization, configurable thresholds, notifications, Intelligence, reports/exports and operational history remain. All 25 original non-transient table hashes match in each of three retained workspaces; only the additive empty inspection_drafts table was introduced there. Original accounts, audit rows and settings were preserved. New verified full snapshots were restored into separate directories and restored sessions revoked. main.py remains SHA-256 b30544e8a0fd156009f81262ba5497b28cab7d8cb0ebe30d7464638bf03e933e. Existing unrelated navigation-file line-ending changes are not staged. Local previews were refreshed only after confirming process ownership, AquaOps identity and the same workspace-location hashes.

## 3. Chemistry refinements

Optional reviewed area metadata is available on new chemistry/template/equipment records; immutable inspection snapshots retain their area. New/changed areas are server-validated against reviewed configuration; unknown legacy areas remain unknown. Employee payloads expose approved area names without configuration drafts.

The blue panel identifies the latest dated record across recorded areas, its actual measured/save provenance, current warnings and the facility reminder. It does not imply every pool has a recent reading. The existing drawer now has clear units/labels, an explicit Cancel action, retained input on errors and earlier-entry guidance. No observed values are prefilled from previous measurements. Blank measured time stays unknown; saved time is a separate audit fact and sorting fallback.

History has date/area/search/review/order controls, a compact eight-column numeric table, source-locked reading detail/follow-up and filtered CSV. Audit and supplemental snapshots remain available. A collapsible chart reuses the existing trend renderer with filtered rows, numeric axis labels, units, date endpoints, point tooltips and accessible data table. It shows at most 50 dated records, labels equally spaced recorded sequence (not elapsed time) and refuses a single trace across different/unknown areas. An unknown-area-only sequence is explicitly identified. Date labels/filters use facility display rules without rewriting historical civil values.

## 4. Inspection refinements

Checklist entry comes before template administration. The overview shows current due dates, recorded task counts and explicit unassigned-inspector guidance. No inspector assignment is invented: submitting identity is recorded; corrective work has its own assignment. Numbered fieldsets, per-item states, a completion meter and next-incomplete navigation guide every required result. Failure observations and corrective due dates remain mandatory.

**Save draft** persists private incomplete answers; **Submit inspection/checklist** performs existing final validation and creates real results/corrective work. Drafts never count as completed inspections, resolve findings or assign staff. Own-user authorization, version checks, template snapshots and atomic submitted receipts prevent cross-user access, stale overwrites and duplicate submission of a saved draft. Changed questions/areas are shown read-only rather than remapped; explicit archive retains history. Active drafts protect their template from deletion.

History can be searched/filtered/sorted by dates, recorded area and failed items without replacing a separate checklist in progress. Changing history asks before discarding unfinished evidence. Records identify saved area/actor and say Work: Completed separately from supervisor acceptance. Existing failed-item task IDs are reused; no duplicate corrective task is created merely to associate equipment.

## 5. Maintenance and equipment refinements

Open tasks are ordered before completed work, then by due date/priority; history remains accessible with existing filters and pagination. A contextual task drawer consolidates details, linked source findings/readings/equipment, display owner versus actual employee-portal assignment, progress, photos/history and existing supervisor controls. The connected task renderer is shared. Desktop table fitting and responsive layout were visually corrected.

Equipment details show recorded area/status, open work and explicitly historical failed-item counts, prioritize open/due links, retain verification history and expose existing evidence. A contextual Create linked maintenance task form reuses the current task API, locks the equipment ID and supports explicit employee identity assignment. It returns to equipment context and restores keyboard focus to the correct trigger. Archived equipment offers no new contextual creation action. Status changes remain explicit, authorized and auditable.

Activity history retains reverse chronology, actor/type/verification labels, protected evidence, existing filters and bounded keyset pagination. Facility-date grouping improves scanning without inventing missing events or timestamps. Work acceptance and equipment operational verification remain separate.

## 6. Cross-module workflow improvements

Chemistry and maintenance source links open manager detail panels over the current route; employee source links retain their private portal routes. Reviewing a linked task over an unfinished chemistry follow-up preserves the route and form values. Existing inspection/result navigation remains available, and unsaved work guards remain in effect.

Three tested journeys cover: (A) abnormal reading → source-locked follow-up → completed work → pending/accepted supervisor work review, with the original abnormal reading unchanged; (B) failed checklist → exactly one corrective task → equipment link → identity assignment → evidence → current supervisor acceptance; (C) equipment concern/history → contextual task → employee mobile completion/photo → supervisor request/acceptance → a separate explicit equipment check/status change. Completion never automatically promotes equipment to Running. Acknowledging an insight never resolves the source condition.

## 7. Visual design improvements

Existing HTML/CSS/JavaScript, local SVG icon system, blue/white surfaces and compact operations sheets remain. Scope-specific numeric alignment, checklist sections, task facts, equipment counts/date headings and predictable feedback avoid a framework or dashboard replacement. Tables retain horizontal scrolling within their wrappers where needed on narrow screens; native dialogs retain keyboard focus/Escape and dirty-entry checks. Chemistry, checklist, task and equipment surfaces passed 1024/768/390/320-width checks; core/desktop suites also cover 1440/1280 and role-specific layouts.

Evidence selection shows filename/size, selected-not-uploaded state, bounded canvas preview for PNG/JPEG, remove/replace-selection and inline header/size/type errors. Local preview needs no CSP relaxation, public image URL or blob persistence. Stored documents use existing authenticated file IDs and access checks. Inspection evidence remains append-only under existing history policy; no unapproved historical deletion was added. Document preview/retrieval is through protected links after upload.

## 8. Before-and-after screenshots

[The screenshot index](docs/review/facility-operations/README.md) links all twelve requested before/after categories: chemistry dashboard/entry/history, inspection overview/checklist/failed finding, maintenance overview/details, equipment profile/timeline, supervisor verification and operational Intelligence. Baseline images were generated by the protected original source; current images use fresh fictional fixtures. Additional reading detail, work-review controls and four mobile captures are included. There are **30 actual browser screenshots** in this expedition's evidence directories. The [manifest] (generated review artifact retained privately) records hashes.

Visual review covered alignment, typography, density, readable source/status distinctions and action placement. It led to moving checklist entry first, fitting the drawer's progress table, preserving the correct equipment trigger focus and capturing the full task workspace rather than only progress. Framing/viewport differences are not treated as performance measurements. Cropped components rely on the documented fictional-fixture provenance when the Demo Mode banner lies outside the crop.

## 9. Workflow efficiency measurements

The same thirteen-journey harness was executed against the protected baseline and the current source, in separate fresh fictional fixtures. [Raw measurements and methodology] (generated review artifact retained privately) include success, controls, route transitions, explicit scrolling, automation duration and page errors. All thirteen completed in both runs with zero page errors.

| Task | Controls before → after | Route transitions before → after | Automation ms before → after |
|---|---:|---:|---:|
| Record chemistry | 7 → 8 | 0 → 0 | 375 → 553 |
| Find historical reading | 2 → 3 | 1 → 1 | 234 → 193 |
| Review out-of-range measurement | 0 → 2 | 0 → 0 | 4 → 83 |
| Start inspection | 3 → 3 | 1 → 1 | 135 → 155 |
| Complete checklist | 7 → 7 | 0 → 0 | 168 → 162 |
| Attach inspection evidence | 5 → 5 | 0 → 0 | 231 → 181 |
| Create or link corrective action | 3 → 3 | 0 → 0 | 138 → 214 |
| Assign maintenance | 3 → 2 | 0 → 0 | 159 → 132 |
| Review equipment history | 3 → 2 | 0 → 0 | 111 → 106 |
| Complete maintenance | 5 → 3 | 0 → 0 | 176 → 131 |
| Submit progress evidence | 4 → 4 | 0 → 0 | 173 → 186 |
| Perform authorized supervisory verification | 14 → 12 | 1 → 1 | 710 → 712 |
| Review operational Intelligence finding | 5 → 5 | 1 → 1 | 226 → 255 |

Controls count explicit clicks, field/select/file entry, keyboard dismissal and confirmation once each; opening a navigation group and its link counts twice. Preparation/login is excluded. Automatic scrolling is not counted as a manual action. The baseline warning was already inline, so reading it has zero controls, not zero cognitive effort. Area selection/filtering and detailed review intentionally add useful actions. Work assignment, equipment review, completion and supervisory verification use fewer controls; no universal speedup is claimed. Automation durations include rendering/API waits and are not human usability times; repeated-input/human duration estimates were not invented. Mandatory request/acceptance/equipment checks remain even when they add steps.

## 10. Automated test results

**194/194 automated tests passed**, zero failures, skipped or cancelled. New tests cover reviewed-area validation/legacy compatibility, chemistry date/area/search/order filtering, private draft ownership/version/template/submission/restart/full recovery and chemistry follow-up insight lifecycle without altering source readings. Existing suites cover thresholds, evidence protection, assignment/role boundaries, task/inspection linkage, verification fingerprints, audit/metrics and recovery.

The 2,001-record scale suite passed desktop/mobile route loading, larger-workspace search, filtered scheduling, restart persistence and full recovery with retained account login and restored-session revocation. Retained-workspace verification separately checked all original tables/audit history and main.py across three actual local workspaces; tests did not reset those workspaces.

Commands: `node --test tests/*.test.js`, the complete `package.json` `test:browser` command list, `node tests/scale.cjs`, and the private retained-workspace verification harness. This shell lacked npm, so the exact package browser command list was executed sequentially via Node; no suite was omitted. Local Edge/Playwright paths were supplied through the existing environment overrides.

## 11. Browser test results

All **23 package browser suites passed**: core, access, portal, chemistry, recommendations, calendar, polish, recurring, UX, consistency, optimization, search, onboarding, employees, connected, quality, simplicity, desktop refinement, workforce, inspection drafts/evidence, equipment work, Facility Operations references and thirteen operational journeys. No page errors were reported. An outdated quality-test expectation was corrected from navigating to operations to verifying the contextual reading panel, retained insight route and range evidence; subsequent full runs passed.

Focused final visual regressions were rerun after the final table-fit/framing correction and passed. New cases exercise manager/employee save/error/in-flight edits/resume/submit/receipt, evidence preview/remove/validation/protected upload, history filtering without lost checklist entries, evidence-discard cancellation, route/unsaved-follow-up retention, chemistry work acceptance with unchanged source values, equipment creation/assignment/mobile employee completion/photo/review/timeline/status and four-width operations layouts. The thirteen-journey baseline replay also passed.

## 12. Known limitations

- Base chemistry ranges/reminder intervals remain existing facility-wide configuration, not per-pool or historical regulatory rules. Supplemental parameter snapshots retain saved units/ranges; base comparison is explicitly current facility-wide. Unknown area/time is never inferred.
- Offsetless historical civil timestamps retain their recorded meaning and workstation-zone ordering assumptions. Facility-zone instant display/date filters were improved safely; broad DST/timezone/historical migration is not attempted. Sequence charts do not claim elapsed-time accuracy or statistical prediction.
- Templates have no scheduled preassigned-inspector model. The UI says so and records the actual submitting actor. Corrective maintenance has explicit assignment.
- Drafts hold answers/metadata, not evidence files. Attach evidence after submission. Retained inspection evidence is append-only; authorized historical deletion/replacement is not introduced.
- Client preview/header checks and existing protected upload validation are not malware scanning, PDF sanitization or proof of content authenticity. Reviews record authorized observations, not independent engineering or regulatory certification.
- The snapshot architecture still loads a facility workspace into the browser; existing tables/history endpoints are bounded where supported. Larger facility datasets and actual device/usability trials remain necessary.

## 13. Remaining production-readiness risks

Independent security/privacy/accessibility review, facility-specific procedures/threshold/retention policy approval, protected off-device backups and recovery drills, real manager/employee trials, robust production hosting/session/transport/monitoring controls and a reviewed historical timezone migration remain required. No chemical treatment is prescribed, no water-safety determination is made and no automatic equipment readiness is inferred. Passing local tests does not establish production, municipal or regulatory readiness. No real notifications were sent and nothing was deployed.

## 14. Recommendations for Expedition 3

Validate this integrated workspace with actual facility managers and representative staff devices before expanding functionality. Prioritize observed long-history/table bottlenecks, structured inspection scheduling/assignment only if facility workflow requires it, explicit per-area policy review and a separately approved timezone/history migration. Preserve evidence provenance and supervisor decisions. Avoid adding decorative scores, inferred safety outcomes or duplicate modules.
