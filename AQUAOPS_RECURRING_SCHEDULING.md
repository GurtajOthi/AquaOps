# Recurring scheduling — plan, review, publish

Local feature release, 19 October 2026. Administrator/manager access is required. The original manager dashboard, employee portal and weekly time-grid design are preserved. These changes are local; no GitHub upload or deployment is part of this release.

## Where to find it

Sign in as a manager or administrator and open **Schedule**. Above the normal calendar controls are:

- **↻ Recurring shifts** — create a new one-off or recurring draft.
- **Copy Week** — copy published assignments to a different week.
- **Schedule Templates** — create, edit, archive and apply reusable position patterns.
- **Saved Drafts** — resume incomplete work and view publication/discard history.

The workspace is also accessible at `#recurring` after sign-in. **Staff → Shift schedule → Create** now includes recurrence controls and saves a draft. Existing recurring shifts' Edit/Delete controls open **Edit / cancel series**. The weekly calendar remains the default Schedule view.

Real facility: http://127.0.0.1:8000/#schedule. Isolated demo: http://127.0.0.1:8001/#schedule. Independent presentation: http://127.0.0.1:8002/#schedule. Launchers remain Start-AquaOps.cmd, Start-AquaOpsDemo.cmd and Start-AquaOpsPresentation.cmd. Stop the specific older preview if the launcher reports an incompatible protocol; never stop unrelated Node processes.

## Create a recurring draft

1. Choose a draft name, employee or Unfilled, position, pool area, first local start/end and required qualifications.
2. Choose **Does not repeat**, **Daily**, **Weekly**, **Every two weeks**, or **Custom weekdays / interval**.
3. Repeating schedules require an end date or maximum count. With both, generation stops at whichever limit comes first. Daily intervals use days; custom intervals use weeks anchored to the Monday containing the first date. Weekly/biweekly use the first shift's weekday.
4. Click **Preview schedule**. Review every row and its current validation issues.
5. Click **Save schedule draft**. This persists work without creating any confirmed assignment or operational coverage rule.

Recurrence is bounded to **100 occurrences within a 180-calendar-day generation window**. This limits each batch; it is not a statutory scheduling notice period. Templates and copied weeks are bounded to 500 draft rows; template application is also limited to 180 calendar days. Each generated shift spans at most 24 local clock hours. Large plans should be split into reviewable batches.

The first/end clocks are retained on each date, including overnight end-date offsets. DST is not approximated with repeated 24-hour milliseconds. Unambiguous transitions preserve wall clocks and actual elapsed duration; a skipped or repeated endpoint is blocked for explicit correction or Skip. The application does not invent an offset for ambiguous historical data.

## Review and publish

Every generated schedule is initially **Draft**, including Copy Week, template application and the older weekly Shift/Coverage pattern builder. Availability patterns remain a separate explicit-apply workflow.

Expand an occurrence in a saved draft to change its employee, dates, times, position, area, qualification requirements or action:

| Action | Meaning |
| --- | --- |
| Assign | Propose a confirmed employee assignment; all mandatory checks must pass at publication. |
| Unfilled | Propose an additional unfilled position; publishing creates a position-specific staffing requirement, not an employee assignment. |
| Requirement | Review a saved/generated total-headcount requirement. Existing requirement edits retain this meaning. |
| Skip | Remove a proposed new row from publication. For an edit draft, leave that original occurrence unchanged. |
| Cancel | Cancel a selected future published occurrence at publication, retaining its original snapshot in history. |

**Save draft changes**, return later through Saved Drafts, and use **Refresh validation** after other managers or records change. Unsaved edits must be saved before publication. A stale draft version or workspace revision is rejected without partial changes.

Click **Publish Schedule** only after review. The server checks current employee status, full-period confirmed availability, approved leave/unavailability, overlapping assignments, qualifications valid through shift end, configured rest/weekly-hour limits and area eligibility. It also checks conflicts between rows in the same draft, exact original snapshots and DST endpoints. Template or historical assignments never substitute for these checks.

Publication writes the schedule, series metadata, draft status and audit together in one transaction. Duplicate/replayed publication cannot assign twice. No email, SMS or other external notification is sent. Employee schedules contain only published shifts; managers see separate amber Draft overlays and Published labels. Existing records without new status metadata remain published.

## Edit or cancel a series

Click a published recurring calendar shift → **Edit shift**, or open **Edit / cancel series** in the recurring workspace. Select an anchor occurrence and scope:

- **This occurrence only** — edit/cancel just that saved occurrence.
- **This and future occurrences** — include the anchor and later future records in its series.
- **Entire series (future only)** — include all future records, preserving active/historical records.

Optional bulk changes update selected clocks, area, employee or qualifications. Preview and save a draft, then fine-tune individual rows before publishing. Moving one occurrence does not rewrite the others. Cancelled/replaced snapshots, earlier draft versions in audit, and publication reviews are retained; cancellation does not erase history. There is no automatic undo after publication: propose a fresh reviewed change when needed.

To change the recurrence pattern itself, check **Replace the future recurrence pattern**, choose the first replacement date and new repeat/end/count settings. The draft explicitly includes old occurrences to cancel and the new sequence to create. This requires Future/Entire scope and a uniform position/employee pattern; mixed-position template groups use bulk or individual row edits instead. New occurrences still require current eligibility.

## Copy Week

Choose the source week and a different destination week. Dates are normalized to Monday. Only published shifts **starting** in the source week are copied once; an overnight shift retains its complete end offset. Preview, save a draft, then correct assignments or choose Skip/Unfilled for affected rows. Destination shifts are not overwritten.

Copy Week may display conflicts with shifts already in the destination, changed credentials or unavailable employees. These are mandatory publication blockers for Assign rows. **Save source week as template** loads a template draft without employee identities; review and save it separately.

## Schedule Templates

Add up to 50 reusable slots with a position, pool area, selected weekdays, local times, headcount and qualification requirements. Save a named template, such as Summer Schedule or Weekend Coverage. Existing templates can be edited with version checks or archived without deleting published schedules or existing draft history.

Choose the saved template, date range and optional employee assignment for each single-position slot. Defaults are unfilled; previous employee identities are not retained in templates. A multi-position slot must remain unfilled or be split into single-position slots before individual assignment. Preview and save the application as a draft, then publish after review.

## Unfilled positions and recommendations

Published unfilled positions appear as red calendar gaps and current Action Required issues. Click a gap to open the existing ranked recommendations. Offers still require employee acceptance and final supervisor approval; acceptance does not fill the gap. Approved replacements retain the requirement's position and series linkage.

New named-position requirements count only published shifts explicitly carrying that matching position. Existing unlabeled shifts remain visible and retain their old behavior for pre-existing general requirements; they are not assumed to fill a new named position. Distinct positions at the same pool/time therefore cannot silently count the same assignment twice. Position labels identify assignments; required qualifications must still be configured and independently verified. Grouped equal unfilled slots use a shared headcount requirement rather than duplicate rules. Conflicting qualification criteria for an identical position/area/time require separate position labels or a corrected consistent requirement.

Additional unfilled positions that partially overlap another assignment/requirement with the same position name are blocked until the operator aligns the periods or uses distinct position names. This deliberately avoids silently treating cumulative extra positions as interchangeable minimum rules; automatic partial-period staffing optimization is not implemented.

## Practical fictional demo

1. Run Start-AquaOpsDemo.cmd or Start-AquaOpsPresentation.cmd; confirm Demo Mode. Sign in as demo.manager using the demo-only credentials printed by the launcher.
2. Schedule → Recurring shifts. Set employee Avery Wilson, position Deck guard, a new fictional area, tomorrow 07:00–11:00, required Lifeguard and First Aid, Daily, count 3.
3. Preview and save. Sign in as demo.employee9 in another browser profile: the draft is absent from confirmed shifts.
4. Return as manager, correct any issues, and Publish Schedule. Refresh the employee's My Schedule: three confirmed assignments now appear.
5. Edit the second occurrence using Future scope and new times; preview and publish. The first occurrence is unchanged.
6. Try Copy Week. Keep destination conflicts visible; change affected rows to Skip or Unfilled before publishing.
7. Create a one-position weekend template without an employee. Apply it to a free future date, save a draft and publish. Click its red gap, offer an eligible employee coverage, accept in that employee's account and approve as manager. The gap resolves to a saved assignment.

Existing demo availability is bounded and qualifications expire; review the actual dates. Reset only a stopped fictional presentation if a fresh scenario is needed, retaining prior generations. Never copy real staff into a demonstration or reset a real database to prepare one.

## Storage, recovery and limits

Schedule drafts, templates, series and cancellation archives use additive private SQL tables. Published assignments/requirements remain in the existing workspace. Operational JSON exports do **not** reconstruct scheduling SQL history; importing unknown linked series is rejected. Use verified full SQLite snapshots for complete recovery. Snapshot validation checks the saved scheduling metadata/identities; restore uses a new directory and revokes restored sessions.

This remains one facility per database with workstation-local timestamps and in-app workflows. It is not automatic indefinite scheduling, payroll or labor-law compliance certification. Supervisors must verify availability, qualifications, position definitions, operating procedures and adopted policies. No production/network release or external notification service is added.

## Verification evidence

Final local gate: **137/137 automated tests**, **eight Edge suites**, and the **2,001-record responsive/restart/full-recovery smoke** passed. The recurring browser suite was rerun after the final overlapping-position safeguard. New tests cover recurrence frequencies/bounds, overnight/DST behavior, draft privacy, idempotent saves, single/future/entire edits, pattern replacement, archived cancellations, copied weeks, templates, mandatory eligibility, accurate position headcount, stale/concurrent publication, immutable review history and full recovery/damaged metadata. The fictional browser suite exercises the complete manager/employee Draft → Review → Publish and replacement workflow at desktop/phone widths.

[Draft review] (generated review artifact retained privately)
[Schedule templates] (generated review artifact retained privately)
