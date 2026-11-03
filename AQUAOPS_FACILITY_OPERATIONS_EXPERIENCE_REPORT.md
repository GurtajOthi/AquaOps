# Facility Operations experience — Expedition 2

Status: **in progress; not a completion or release-readiness claim**. November 3, 2026. Baseline 759d96f; protection checkpoint ee6dc91; implementation checkpoints eb6fda9 and ff90aa9. No push/deployment.

## 1. Current-build audit

See AQUAOPS_FACILITY_OPERATIONS_EXPERIENCE_PLAN.md for the ten current-build friction points and the full acceptance gates. Existing source and runnable baseline were inspected; working operational modules were reused.

## 2. Existing workflows preserved

Original three-column dashboard, blue chemistry panel, employee role boundaries, immutable inspection results, protected attachments, task assignments, separate work acceptance/equipment verification, Intelligence lifecycle and backup/recovery remain. Three retained workspaces preserve all 25 original non-transient table hashes. The additive inspection_drafts table is empty in those retained workspaces. main.py retains SHA-256 b30544e8a0fd156009f81262ba5497b28cab7d8cb0ebe30d7464638bf03e933e. No real records were reset or deleted.

## 3. Chemistry refinements

Optional reviewed area association; historical area remains unknown rather than guessed. Local history search/date/area/order/current-review filters; source-locked reading review and follow-up; filtered CSV. Dashboard explicitly labels the latest dated record across recorded areas. Reading detail separates actual measured time from save time and identifies current facility-wide range comparisons. Earlier-entry guidance does not invent a measurement time or copy old values. Further density/grouping/trend refinements remain under review.

## 4. Inspection refinements

Numbered checklist sections, completion progress, failure observations/due validation and next-incomplete navigation. Real private versioned Save draft / Resume / Submit, template snapshots to prevent question remapping, retained submitted/archive receipts. Partial drafts do not count as inspections or create corrective work. Evidence remains attached after submission. History filters update only history, protect unfinished evidence and preserve separate checklist entries. Stored records display explicit area/actor provenance and distinguish task completion from supervisor acceptance.

## 5. Maintenance and equipment refinements

Contextual task drawer consolidates existing progress/evidence, source inspection/chemistry, equipment association, actual employee-portal assignment and supervisor review. Existing connected task renderer is reused. Selected evidence files show type/size, canvas image preview, replace/remove-selection and inline errors; stored evidence is append-only under existing permissions. Equipment detail now shows explicit area, open work and historical failed-item counts, prioritizes open/due tasks, and provides an existing task form with its equipment association locked. Creation returns to the same equipment workspace; closing restores the correct equipment control. A new browser journey verifies creation/assignment → employee mobile evidence/completion → supervisor request/acceptance → timeline → separate explicit operational status verification, with no early equipment promotion. Timeline date-grouping/readability and further workspace polish remain pending.

## 6. Cross-module workflow improvements

Manager chemistry/task source links open contextual detail panels over the current page. A linked task can be reviewed over an unfinished chemistry follow-up without losing the route or entered follow-up. Employee source routes remain restricted to the employee portal. Source IDs are retained; no name-matching or automatic duplicate tasks. No task completion promotes equipment status or prescribes treatment.

## 7. Visual design improvements

Existing HTML/CSS/JavaScript retained; no new framework. Scoped operations sheets, guided checklist fieldsets, compact task facts, evidence feedback and responsive history controls. Canvas previews require no CSP relaxation, public image URLs or blob URL storage. Final desktop screenshot review and mobile/tablet gates remain pending.

## 8. Before-and-after screenshots

Twelve operational reference views exist in docs/review/facility-operations/before and after. Before views use the exact runnable baseline. Current after images remain intermediate, not final acceptance evidence. Final evidence must cover all twelve requested categories plus representative mobile states and be visually reviewed.

## 9. Workflow efficiency measurements

Only three of the thirteen requested before/after tasks are measured so far: record backdated chemistry, find historical reading and review out-of-range measurement. No improvement percentage or broad speed claim. Ten additional measured operational tasks and full chemistry/inspection/equipment journeys remain required.

## 10. Automated test results

All **193 automated tests passed**, zero failures/skips, at the draft/evidence milestone. New coverage includes reviewed area/history filters and eight private-draft suite tests covering ownership, stale versions, template changes, mandatory submission validation, duplicate prevention, restart and full recovery. The complete automated suite was rerun after the history/context changes: 193/193 passed, zero failures/skips. Full retained-workspace backup/recovery verification passed for all three workspaces and revoked recovered sessions.

## 11. Browser test results

Core Edge suite, connected operations suite, chemistry/reference capture harness and new draft/evidence browser regression passed at their recorded milestones. New regression executes manager and employee partial save, recoverable server error, edits during in-flight save, navigation/resume, final submission/receipt, invalid evidence header, canvas preview/remove, protected upload and 390px layout. History regression verifies independent checklist preservation and cancelling evidence discard. Context test verifies linked task review retains route and unsaved follow-up. All **20 package browser suites passed** against the current changes. The initial run stopped at an outdated browser-quality assertion expecting a chemistry route change; that assertion now checks the contextual reading panel, retained insight route and configured-range evidence. The corrected suite and every remaining suite were rerun and passed. After the later equipment refinement, its new complete journey regression, existing optimization suite and operational reference harness also passed. The package list now has 21 suites; a final complete 21-suite run remains required. This is a milestone regression result; broader expedition acceptance still requires the unfinished journey/visual gates.

## 12. Known limitations

Full thirteen-task comparison, all final screenshots, equipment workspace refinement, complete connected workflow acceptance and final regression run remain unfinished. Base chemistry ranges remain current facility-wide settings, not historical approved thresholds per area; saved supplemental parameter snapshots are retained. Earlier civil timestamps are preserved; no broad timezone migration or silent reinterpretation. A template has no preassigned inspector model; do not present a fabricated assignee. Draft evidence is not persisted until final inspection submission. Attachment header/type checks and authenticated retrieval are not malware scanning or document-content certification.

## 13. Remaining production-readiness risks

Independent security/privacy/accessibility review, facility-specific policy validation, protected off-device backups and restore drills, actual device/usability trials and validated historical/timezone migration remain required. Software calculations do not establish water safety, regulatory compliance or equipment readiness. No production or regulatory certification claimed.

## 14. Recommendations for Expedition 3

Finalize this expedition's unfinished acceptance gates before expanding scope. Then validate the refined operations workspace with facility managers and employee device trials, larger operational histories and a reviewed timezone/history migration plan. Preserve supervisor decisions and evidence provenance throughout.
