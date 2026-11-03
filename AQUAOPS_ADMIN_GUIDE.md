# AquaOps administrator and supervisor guide

## Desktop refinement (protocol 20)

Staff Directory now filters locally by name/email, role and employment status. Clear filters restores the list without discarding other unsaved form values. Qualification counts describe retained credential records and unverified records, not staffing eligibility. Profile access and verification remain server-authorized. Chemistry tables keep readings and active warnings visible; expand Audit users or Saved measurement context for retained identities and limits. Facility-date reminders now use the configured timezone, while legacy civil scheduling still requires the review described in AQUAOPS_TIME_RULES.md. See AQUAOPS_DESKTOP_EXPERIENCE_REFINEMENT_REPORT.md.

## Compact dashboard and chemistry entry

The original three columns remain. Facility Logs previews five matching saved records; Filter log preview searches the complete collection before limiting results. View All Logs opens the existing full history with pagination and corrections. It does not transfer every preview filter. Full timestamps and row details distinguish measurement/save context.

Record Reading or Quick Actions → Log Chemistry opens the existing validated form in a drawer. Required configured measurements remain visible. Use the optional backdated-time section when needed; blank uses the existing server-save convention. Escape/Close protects unfinished entries, errors preserve values, and confirmed save returns focus. No treatment or compliance conclusion is generated.

Credential/check summaries prioritize urgent records; Review All retains all reminder/verification actions. Search an employee to open the existing profile directly. Reports keeps the performance CSV beside date filters; the control waits for current data. Employee acceptance remains pending until a supervisor revalidates and approves.

## Quality refinements and time display

Intelligence keeps expanded evidence after a review save. Changing filters/view or refreshing asks before discarding unfinished notes; cancelling keeps them. Risk-dialog Escape/source navigation protects notes and returns keyboard focus when closed. Acknowledgment still does not complete operational work.

Changed task evidence requires a fresh review request; current accepted work shows an acceptance summary. Equipment operational verification remains separate. Configure the facility timezone through reviewed onboarding for instant display; published civil schedules are unchanged. Calendar context explains any remaining local-zone mismatch. Review AQUAOPS_TIME_RULES.md before timezone changes or DST operation. No comprehensive schedule migration is implied.

## Connected operations (protocol 17)

On Dashboard, AquaOps Intelligence shows three priorities. View All filters categories/status; expand Evidence & next action for the applied rule, dates, source records and workflow. Save Acknowledged/Under Review with a note. This does not resolve the operational condition; changed evidence returns to New. Review history remains traceable.

People & Scheduling → Intelligent Shift Recommendations includes a 28-day proactive readiness section. Review affected assignments, qualifications and current candidates. Initiate replacement review only when appropriate: the incumbent stays assigned, offers remain in-app, and acceptance plus supervisor approval are required before a change.

Inspection failures already create corrective tasks. On Inspections/Tasks, open Connected corrective work to associate that existing task with equipment/employee. Record progress/evidence through the existing task workflow; once Completed, request supervisor review, then record Verified or Changes requested with observations/procedure source. Edits invalidate old acceptance. Equipment operational observation is a separate authorized action in Equipment details.

Equipment details and employee profiles → Activity combine authorized records with filters/Load older events. Unknown dates are disclosed; recorded expiry milestones are not observed absences. Reports includes Facility performance, shared date filters, previous-period counts, precise definitions, source drill-downs and CSV. Current snapshots are labeled; uncertain timezone/DST hour totals are withheld. Full SQLite backups include both new histories; JSON alone is not complete recovery.

## Launch the right workspace

- Real facility: `Start-AquaOps.cmd` → http://127.0.0.1:8000. Existing accounts remain. A genuinely new installation uses its local setup token; there is no default real administrator password.
- Fictional showcase: `Start-AquaOpsDemo.cmd` → http://127.0.0.1:8001. Accounts `demo.admin`, `demo.manager`, `demo.employee`; demo-only password `AquaOps-Demo-2026!`. Twelve fictional linked employees are available as `demo.employee`, `demo.employee2` … `demo.employee12`.
- Never copy demo records into real operations. The banner and database mode survive full recovery. Demo/real operational JSON merges reject.
- Stop only the specific process ID printed by the launcher. Closing the launcher does not stop the server. Do not stop unrelated Node processes.

## Action Required and safe setup drafts

Open **Action Required** in the header or **Alerts** in navigation. Red gaps are unfilled, orange offers/acceptances still need action, and green replacement labels appear after approval. Read status only acknowledges an alert; saved records determine whether it resolves. Configure starting-soon urgency in Schedule; the default 120 minutes is operational, not a regulatory rule.

Facility Setup offers six guided steps. **Save progress** retains partial fields and the current step without changing live settings. Review all sections, warnings and required confirmations before **Apply reviewed configuration & finish**. Earlier narrative and structured controls remain under Advanced configuration. Only administrators create linked local accounts in Settings; invitations are not sent.

For a presentation that preserves the standard demo, use Start-AquaOpsPresentation.cmd and follow AQUAOPS_DEMONSTRATION_SCRIPT.md. Use completed full SQLite snapshots for recovery; partial/live-WAL sources and unexpected SQL logic are rejected.

## Recurring schedule drafts

Open Schedule for Recurring shifts, Copy Week, Schedule Templates and Saved Drafts. Create Shift now includes recurrence options and saves a draft. Expand draft rows to edit assignments/times/requirements or choose Skip/Unfilled; save changes before Publish Schedule. Publication checks current eligibility transactionally. Employees see only published shifts. Edit/Delete on recurring records opens occurrence/future/all-future scope review; historical records remain and cancellations are archived. See AQUAOPS_RECURRING_SCHEDULING.md for pattern replacement, named positions, limits and a fictional walkthrough. Use full SQLite snapshots to recover drafts/templates/series/history.

## Set up a facility

1. Open **Facility Setup** as admin/manager. Review name, areas, local operating hours, roles, credential requirements, categories, procedure notes and optional chemistry interval. Existing configuration requires confirmation. Saving does not replace staff, shifts, thresholds or checklists.
2. In **Staff**, enter actual employees and independently verify certifications/expiry. Use Active/Inactive to retain employment history. Enter confirmed availability and approved unavailability.
3. Configure staffing requirements by period, area, required credentials and minimum count. These are facility-approved inputs, not legal defaults. Preview/apply weekly batches when useful.
4. In **Pool Operations**, enter equipment, approved chemistry thresholds and source procedures. Free chlorine, pH, temperature and alkalinity are built in. Supervisors may add up to 30 additional named/unit-bearing measurements with reviewed ranges and optional required status. No universal safety limits are supplied. Used identities/units are locked; archive and create a new definition rather than silently converting history. Saved values retain original context; charts/CSV include supplemental measurements.
5. Customize opening/closing checklist drafts in **Inspections**, then save facility-reviewed templates. Inventory records use actual quantities/units/restock thresholds. Configured category notes do not extend the fixed task-category choices.

## Create private employee accounts

Only an administrator manages accounts in **Settings**. Choose `employee` and explicitly select the employee's staff record. A staff record has at most one linked account. Employees cannot pick or change their identity themselves.

- `admin`: accounts, configuration, recovery, full operational access.
- `manager`: supervisory operations, scheduling, private request/incident review, configuration and reports; no account administration/full export/import.
- `employee`: own portal only. No colleague contacts/credentials, generic operational workspace, audit, manager APIs or general reports.
- `operator`: trusted legacy operations account with shared staff/operational visibility. It is **not** a private employee account.
- `viewer`: trusted shared read-only operations account. It is **not** a private employee account.

Use **Requests & Team**, or **Tasks → Private employee portal assignment**, to assign duties to explicit employee identities. A display-name owner alone does not grant portal access. Owner changes clear stale identity links; explicit assignment overrides the display owner. Optional equipment associations retain maintenance history. Grant chemistry/checklist permissions per employee only after authorization. Employees may submit confidential incidents, but cannot retrieve the restricted report afterward. Create a new individual account for a new person rather than reusing another person's login.

For a departing employee, mark staff Inactive and disable their account in Settings. Inactive staff cannot access private portal data or fill new staffing assignments; disabling also revokes sessions. Administrators can still disable a bound inactive account. Keep a second administrator and protect credentials.

## Schedule and fill coverage

- **Schedule** offers a Monday–Sunday time grid, previous/next/Today navigation, Day view, employee/area filters, click-to-view/edit and unique-assignment CSV. Dashed warning blocks open the matching Intelligent Shift Recommendations requirement. Overnight continuations and DST review bands preserve local-clock context. See [the calendar guide](AQUAOPS_TEAM_SCHEDULE.md). **Staff** provides detailed forms, availability, gap requirements, dated weekly patterns and history.
- **Find replacement** evaluates active status, valid named certifications through shift end, explicit full availability, unavailability, overlaps, configured rest, Monday-based weekly hours and area eligibility. Zero numeric policy limits disable that rule; configure approved values in Requests & Team.
- Recommendations explain recorded checks and rank soft preferred hours/areas, then lower scheduled workload. They use no protected characteristics or external AI. Eligibility is only as accurate as maintained records.
- For employee-requested coverage, review candidates in Requests & Team, send an **in-app** offer, wait for acceptance, then approve. No external message is sent. A manager may also approve an eligible volunteer for a configured gap.
- Acceptance/volunteering never finalizes an assignment. Approval rechecks eligibility, capacity, current request version and accepted period/area/requirements in one transaction. Changed offers require fresh employee review. Cancelled/rejected requests cannot be approved.
- Approving time off records unavailability; it preserves existing shifts and flags conflicts so a supervisor can arrange coverage. It does not silently erase an assignment.

## Daily operations

The compact original manager dashboard remains Staff Roster / Maintenance Schedule / Pool Status, with Facility Logs below. Expand task rows for actions and log rows for actor/time/limit details. Coverage map days/weeks are interactive.

Use **Alerts** to filter severity/category/read state and open relevant workflows. Read status is per account; alerts reflect current recorded facts, not safety certification. Review private requests/incidents regularly. Announcements are in-app; archive outdated notices in Requests & Team.

Use task progress/photos for retained maintenance evidence, inspections for immutable result snapshots and corrective tasks, and Pool Operations for timestamped measurements/corrections. Record actual measurement time for back-entry. Readings, credentials and attendance are not independently verified by AquaOps.

Reports provide date/category CSV, chemistry trends and manager staffing/replacement/qualification/maintenance/inspection/stock summaries. Current-rule coverage and current task-status summaries are labeled; they are not payroll, immutable past staffing reconstructions or jurisdiction-specific forms.

Supervisors' **All** report category includes authorized confidential incidents; choose appropriate categories before sharing exports. Idle dashboards update on minute/focus session checks while not editing/reviewing expanded panels. Drafts pause updates, and stale saves still require refresh/review.

## Back up and recover

Administrators can click **Settings → Create full local snapshot**, then **Verify snapshot**. This leaves the credential-containing SQLite file in the local backups folder; arrange protected off-device copies yourself. The browser JSON export is explicitly labeled **Export operational JSON** and is not complete disaster recovery.

```powershell
node tools/storage.cjs backup
node tools/storage.cjs verify "data/backups/VERIFIED.sqlite"
node tools/storage.cjs restore "data/backups/VERIFIED.sqlite" "data/recovered-copy"
```

The full snapshot includes accounts, identity links, portal requests/private evidence, permissions/preferences, read state, audit, records and files. Successful snapshots end in `.sqlite`; `.sqlite.partial` is incomplete. Verification checks private evidence/links too. Restore requires a new directory, preserves the source and revokes restored sessions. Test on another local port before switching.

The browser's JSON export is an **operational merge**, not complete account/portal disaster recovery. It omits SQL portal history and credentials. Use full SQLite backups for product recovery. Keep protected off-device copies and rehearse recovery; no backup upload/rotation service is configured.

## Troubleshooting

- Outdated server: stop its identified process and relaunch; do not reset the database.
- Stale revision/request: refresh, inspect current records and retry. A failed connection can leave an uncertain outcome; check for a saved record before resubmitting.
- Employee login has no active link: an admin must link the correct active staff record. Do not grant manager/operator privileges as a workaround.
- Demo reset: stop its port-8001 process; run `powershell -NoProfile -ExecutionPolicy Bypass -File .\Start-AquaOpsDemo.ps1 -Reset`. A new generation becomes current; the previous demo directory is retained. The real workspace is untouched.
- No npm: all startup, API tests and storage commands run directly with Node 24.14+ in the 24.x line.

Consult `AQUAOPS_RELEASE_READINESS.md` before facility reliance. This remains a local supervised product, without network deployment, MFA, malware scanning, encryption, formal purge rules or tamper-proof audit.
## Shared header and operational review (UX release)

Use the bell for your unread notifications. Open it with Enter/Space, follow Review to the associated record, mark individual items/all as read, or open View All Notifications. Read status does not resolve an issue. The gear opens Settings; your display name and notification/detail time preferences affect your account only. Avatar retains password change, refresh and sign-out. Secondary navigation groups Operations, People & schedules and Facility.

On Dashboard, use the Staff Roster, Maintenance Schedule, Pool Status, inspections, certification and Facility Logs headings. Coverage Map opens Team Schedule at the selected date. View Employee focuses that staff record.

For a credential due within 30 days, Send Reminder records an in-app reminder for the active linked employee login. The same credential/expiry/recipient is limited to one reminder within seven days. A missing linked login produces an error, not a delivery claim. Review submitted renewal evidence in Requests & Team. Approval records a verified qualification; a file upload alone does not. In Scheduling Policy, choose whether valid recorded credentials are acceptable or supervisor verification is required. Review existing credentials before enabling the stricter rule: older records remain unverified and can become ineligible. Changing a verified record's identity/type/expiry/reference removes its verified status.

Associate a maintenance task explicitly with equipment in its task form. Pool Operations → Equipment relationships & verification shows tasks and inspection findings connected through corrective tasks, with links and verification history. Similar names are not evidence of association. Completing a task does not update equipment condition. After approved physical checks, a supervisor expands Verify operational status, selects the observed status, records the procedure/observations and acknowledges any outstanding linked work before confirming Running. Stale revisions reject rather than overwrite newer work. These observations are records of human review, not automatic safety certification.

Full recovery snapshots include account preferences, notification history, reminders and equipment verification. Operational JSON export does not reconstruct these private SQL histories. See AQUAOPS_UX_REFINEMENT_REPORT.md for verified workflows and remaining review requirements.

## Date, clock and menu consistency (protocol 13)

Use the conventional gear for Settings. Time display offers 12-hour AM/PM (default) or 24-hour for your account, including both manager/employee calendar axes, blocks and details. A saved 24-hour choice is retained; legacy Browser preference now uses the 12-hour default without rewriting its stored row. Date-only values are displayed as Oct 18, 2026 without timezone conversion; offset-bearing timestamps use facility workstation/browser local time. Keep that environment aligned to the facility. DST review flags still apply. Native inputs, raw audit/API data, exports and backup filenames retain machine formats. + New, bell and avatar share outside-click/Escape/toggle/switch behavior; no external message channel is introduced. See AQUAOPS_UI_CONSISTENCY_REPORT.md.


## Optimized navigation and structured configuration (protocol 14)

Use Operations for inspections/chemistry/incidents, People & Scheduling for staff/certifications/calendar/recommendations/requests, Maintenance for tasks/equipment/inventory, and Facility & Administration for documents/setup/settings. The bell opens recent notifications; View All opens Action Required. Menus support arrow keys, Home/End, Escape and outside-click dismissal.

On Schedule, Add Shift, Recurring shifts, Copy Week, Apply Template and Review Draft Schedule open the planning sheet over the calendar. Save and review drafts, fix blocked rows, then explicitly Publish Schedule. Closing a sheet retains saved drafts and refreshes the calendar. Editing a calendar shift uses a sheet as well. Employees see only authorized published assignments.

The Advanced configuration view contains structured pool areas, positions and qualifications, maintenance categories and weekly operating hours. A closing clock before opening means overnight. Save structured draft to resume without activating rules. Review all choices and enforcement toggles, then confirm authorized review and Verify & apply. Area/hour/position checks and qualification requirements feed assignment/replacement/publication validation. Existing records and legacy narrative notes are retained, not inferred or rewritten. Historical or future records can need review under changed policy. Role labels are scheduling positions, not login permissions. Weekly hours do not include holiday exceptions.

Expand operational controls to configure dated coverage, enter checklist items individually and review chemistry limits. A saved configuration is not proof of safety/compliance. Use approved facility procedures and the existing chemistry/credential verification controls. Click equipment in Pool Status for explicitly linked work, findings, evidence and status verification; completing a task does not establish equipment condition.

## Guided setup and command search (protocol 15)

Click search before the bell, or press Ctrl+K / Cmd+K. Type a record name, area/date or action such as Add Shift, Find Replacement or Continue Facility Setup. Use arrows/Enter, Escape or click outside. Only permitted records/actions appear; confidential incidents and staff contact/private notes are not searchable. Existing destinations and forms remain authoritative.

Open Facility & Administration > Facility Setup, or use Getting Started while incomplete. Six steps configure facility/contact/timezone metadata, areas/equipment, positions/certifications/optional staff, hours/coverage/constraints, chemistry/checklists/categories/reminders and final review. Add structured rows and choose qualifications rather than entering comma-separated policy text. Use Save progress to retain incomplete fields, or Save & Continue after resolving section errors. Draft saves do not activate policy. Back and numbered steps let you revise choices.

Review every warning on step 6. Authorized safety-setting confirmation is mandatory. Confirm future scheduling effects and listed removals/archival when shown. Existing published shifts/history stay intact; new rules can make future assignments need review. Existing equipment is archived rather than erased; status changes use equipment verification separately. Completion hides Getting Started and does not establish water safety or compliance. New staff records do not create logins or verified certifications.

Drafts are shared among supervisors. If another workflow changes the draft or source configuration, AquaOps refuses a stale overwrite and retains fields. Review current settings, then deliberately discard/restart the draft if necessary. Discard affects only the wizard draft. Advanced configuration remains available for existing specialized controls and accounts; saved advanced forms remain open.

Timezone is recorded but does not migrate timestamps. Keep facility/server/browser local timezone aligned. Existing accounts, narrative setup notes, historical coverage and records are retained. See AQUAOPS_SEARCH_ONBOARDING_REPORT.md for tested limits and recovery evidence.

## Add and manage employees

Open Staff and choose **+ Add Employee** (also available through Quick Actions and command search). Enter first name, last name and primary role, then Continue. Work email and photo are optional. Step 2 suggests only facility-configured role requirements; recording a credential requires a name and expiry, with optional reference/evidence. Never infer verified status from an uploaded document. Confirmed availability can be entered or completed later. Step 3 previews setup and account status; choose **Create Employee**. No invitation is sent and no account is created. An administrator links accounts separately in the existing account workflow.

Use **Save draft** to resume incomplete entries from Pending employee setup. Drafts never count toward staffing or appear as active employees. Apply or cancel a pending photo crop before saving. The work-email duplicate warning offers Inspect to review the existing profile; intentional separate records require confirmation. Repeated final requests reuse one creation receipt rather than duplicate staff.

Click an employee name for the profile. Sections show Overview, Qualifications, Availability, Scheduling, Requests and recent Activity. Edit permitted basics in Overview, or use the retained Advanced record editor for notes and specialized existing workflows. Status changes do not rewrite historical assignments; inactive records and existing verification rules remain authoritative. An active login is separate from qualified staffing eligibility.

Upload a still JPEG/PNG/WebP up to 5 MB using the photo button or drag/drop. Crop by dragging or using position/zoom sliders, then **Use this photo**. Replace or remove as needed. Original uploads and metadata are discarded after processing. Photos are protected by authentication. Deleted/replaced current images are cleaned up, but older private full snapshots retain their historical copies; manage backup retention under facility policy. Use full SQLite backup/recovery for drafts and portraits, not operational JSON alone.

Evidence entered during employee creation becomes a protected Pending Certification request. Review it in Requests & Team using the existing approve/reject workflow; a new login is not required for supervisor review. Approval creates the existing Verified qualification history record. The linked employee owner can review their protected supporting document once authorized account access exists. Search accepts Add Employee as an alias for the existing Add Staff command.

## Workforce review shortcuts

On Schedule, use the active/upcoming coverage strip or a calendar gap to open the selected recommendation period. Returning to Team Schedule retains date, Day/Week and filters. Only three prioritized shortcuts are shown; the full workspace and calendar retain other and historical periods. Employee profiles offer an employee-filtered schedule link.

In recommendations, View profile or Review qualifications opens the authorized employee drawer. Closing without saving retains the coverage selection and unfinished offer note; the existing warning remains if other entries are unsaved because saving a profile may refresh the page. Fit scores do not verify credentials. Expand the check/scoring details and inspect explicit exclusions. Missing policies are marked Not configured. Send coverage offer is an in-app request, not an assignment; Accepted still requires a manager decision and current eligibility revalidation.


## Facility Operations workflows (local protocol 22)

Inspection forms now distinguish **Save draft** from **Submit inspection**. Save draft retains partial answers privately for the same account and creates no inspection, corrective task or staffing credit. Resume from My saved checklist drafts. If the underlying checklist changed, retained answers are shown for review rather than mapped onto different questions; archive the retained draft explicitly to start the current checklist. Evidence is attached after submission and remains appended under the existing access rules. Full snapshots include private drafts/receipts; operational JSON is not a complete private-history backup.

Inspection history filters do not replace the checklist currently being entered. Changing history filters asks before discarding unfinished evidence. Selected evidence previews are local, not saved; use Replace/Remove selected file before upload. After upload, protected links and the retained audit history apply. Do not attach confidential incident/employee information to shared operational evidence.

Chemistry detail identifies measured time separately from save time and compares base readings against current facility-wide limits. Unknown area/time is retained as unknown. The blue panel is the latest dated record across recorded areas, not a per-pool safety determination. Opening linked chemistry/maintenance sources retains the current route. Completed task work is not the same as supervisor acceptance or an equipment status verification.


Chemistry history filters also control its collapsible trend and CSV. Choose one recorded area to avoid combining unrelated pools; unknown-area records remain explicit. Open work sorts before completed history in Tasks. From Equipment details, review existing linked work, then use Create a linked maintenance task only for new work. Select Private employee portal assignment to bind an employee identity; the display owner alone grants no private portal access. Completion, work acceptance and operational-status verification are separate actions. Chemistry follow-up acceptance does not change or verify the original reading.
