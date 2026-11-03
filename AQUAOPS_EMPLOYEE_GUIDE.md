# AquaOps employee guide

## Date reminders

Task due dates and qualification reminders use the facility day when a timezone is configured. An expiry reminder is not credential verification or a staffing approval. Existing schedules preserve their recorded civil times; contact the manager if the displayed zone or assignment time needs review. Profile photos, self-service permissions and offer approval steps are unchanged.

## Faster offer responses

Use Accept Offer or Decline Offer after reviewing the period and notes. The existing confirmation remains. Only a confirmed server response updates the request, and finalized offers do not present response buttons again. Acceptance is not an assignment: supervisor approval and eligibility checks still apply. Accepted responses are summarized on home; expand them or open Requests for withdrawal/history.

Your next confirmed shift, response offers and due duties remain prominent. Credential previews link to all your records. More workday actions is collapsible; announcements remain visible. Authorized search opens your own existing profile without exposing another employee's data.

## Facility time and retained schedules

Saved event instants display in the configured facility timezone. Your confirmed civil shift clock times and certification dates remain as recorded. Calendar context explains the distinction; ask the responsible supervisor to review mismatches or ambiguous DST endpoints. This display improvement does not change an assignment, credential verification or acceptance/approval requirement.

## My activity history

Open your own profile → Activity for permitted qualification, recorded expiry, availability, assignment and request history. Filter by type or Load older events. A recorded expiry is a saved milestone, not a decision about renewal or absence. Profile/account status remains separate from qualification verification and shift eligibility.

A supervisor may initiate a future assignment review. Review any actual coverage offer in My Requests, then accept or decline through the existing workflow. Acceptance does not assign a shift; supervisor approval and fresh eligibility checks are still required. Other employees' private histories, equipment histories and manager intelligence/report aggregates remain restricted.

Your administrator creates an `employee` login linked to your staff record. Use that individual account; an operator/manager account has different access. Your private portal does not show colleague contacts, credentials or confidential incidents.

Managers may prepare recurring schedules as drafts. Drafts do not appear in your confirmed assignments or available coverage. Only explicitly published assignments appear; new recurring assignments show their position and Published/Recurring context. Acceptance of a coverage offer still requires final supervisor approval.

## My Dashboard and schedule

- **My Dashboard** shows upcoming assignments, open duties, active requests and facility announcements.
- **My Schedule** lists your shifts and a selectable week. Times use the facility workstation's local time. The schedule records assignments, not attendance.
- Approved replacements update your schedule. Pages fetch current records when opened. Use Account menu → Refresh data to reload; review unsaved entries before discarding them.

My Schedule has previous/next week and Today controls. An empty date shows a recoverable prompt. Requests defaults to eligible available periods; **Show eligibility issues** explains exclusions without allowing an invalid assignment. If a private read fails, **Retry my records** reloads it without requiring a sign-out.

Coverage requests leave your existing assignment in place until an approved replacement is saved. Accepted offers are awaiting supervisor approval; they are not assigned shifts yet. Historical superseded credentials remain visible and are distinguished from the latest recorded expiry.

## Availability and time off

- In **Availability**, add Available/Unavailable periods. Unavailability takes precedence. This can flag conflicts with an existing shift; it does not delete that shift.
- Preview a recurring availability pattern for selected weekdays over at most 90 days, then explicitly apply it. Changed inputs require a new preview. Matching existing rows are skipped.
- Edit/remove periods you personally submitted. Supervisor-entered availability and approved leave require supervisor review.
- Submit a **Time-Off Request** for approval. Pending requests do not themselves change the schedule. Follow facility procedures while awaiting approval.
- Set preferred areas and weekly hours. These help rank offers; they do not override hard eligibility or promise hours.

## Coverage and offers

In **Requests**, select one of your upcoming shifts to request coverage. Eligible configured gaps show a volunteer form. Your current recorded qualifications, availability and scheduling rules determine eligibility.

You may accept or decline an in-app offer. **Acceptance is not final approval.** A supervisor must review and approve the replacement; only then does the schedule change. Changed offer times/areas/requirements need fresh review. No external message is sent, so check the portal and follow facility communications procedures.

Request history shows status, reference and decision notes. Withdraw pending requests/offers when no longer needed. Approved records require supervisor review rather than deletion.

## Duties, credentials and documents

- **My Tasks** contains duties explicitly assigned to your identity. Record notes, completion percentage and an optional PNG/JPEG evidence photo up to 5 MB. Do not put sensitive incident details into shared task notes.
- **Certifications** shows your recorded credentials. Submit renewal details and supporting PDF/TXT/CSV/PNG/JPEG up to 5 MB for supervisor review. Submission does not grant a qualification. Only you and authorized supervisors can retrieve your submission file.
- **Documents** provides approved facility material and authorized task evidence. Unavailable documents require supervisor review; changing a URL does not grant access.

## Daily Operations

Your supervisor must explicitly authorize chemistry logging and safety checklists. Use approved procedures and actual observed measurements. Answer every checklist item; failures require notes and a corrective due date and create a supervisor follow-up task. The application does not certify compliance or safe water.

Facility-defined supplemental measurements appear with their units/ranges; record actual observations, including out-of-range values. Required values must be recorded for new entries. In **My Completed Checklists**, review your latest 20 results and attach evidence to your own checks while authorized. Evidence is a shared operational inspection document: keep private credential/employee/incident information in its appropriate confidential workflow. Older unlinked inspections remain in supervisor history rather than being attributed to you by name.

Submit maintenance concerns for review. For incidents, use the confidential form and record the minimum necessary information. Only supervisors can retrieve the report afterward; retain its returned reference. **Use facility emergency procedures for urgent situations.** The application sends no emergency or external notification.

## Alerts and account

**Alerts** provides category/severity/read filters and links to related workflows. Marking an alert read does not resolve its underlying issue. Announcements and changed assignments can generate in-app alerts.

The compact **+ New** menu opens relevant forms. In Account menu you can refresh, change your password or sign out. Sessions last up to eight hours and clear cached records/unsaved forms on expiry or revocation. Finish one entry at a time and sign out on shared workstations.

Your dashboard refreshes during idle minute/focus checks; drafts and open workflows pause data replacement. Marking employment Inactive revokes linked employee sessions; changing a binding also revokes sessions and preserves previous identity/history in audit.

If a form reports a conflict, refresh and check what was saved before trying again. Contact an administrator if your staff link is missing/inactive; do not use another employee's login.

## Fictional demo

Open `Start-AquaOpsDemo.cmd`, then http://127.0.0.1:8001. Use `demo.employee` / `AquaOps-Demo-2026!`. The visible Demo Mode banner means all records are fictional. Use the normal launcher/port 8000 and your actual individual credentials for facility records.
## Notifications, Settings and the calendar

The bell shows your unread authorized notifications, offers, own requests and in-app credential reminders. Open with Enter/Space, use Review, mark read/all read, or View All Notifications. Escape closes the panel. Reading does not complete a duty or renew a credential. The gear opens your own Settings; save your display name and notification/detail time preferences. Other employee records, facility controls and administrative account settings are not available here. The avatar still provides password change and sign-out.

Your home places Needs Your Response before the next shift and duties. Accept or decline a coverage offer there and confirm the response. Accepted is still awaiting supervisor approval: it does not assign the shift. Requests separates response, pending approval and finalized/history groups. An outstanding offer uses Decline; accepted offers can withdraw acceptance before approval, while finalized requests have no withdrawal action. Certification renewal reminders link to your evidence submission; uploading a file does not verify it.

My Schedule now has Week (Monday–Sunday) and Day time-grid views, previous/next navigation, Today, a date selector and an accessible agenda. Times are local to the facility workstation/browser; the hourly axis defaults to 12-hour AM/PM clocks, with a 24-hour option in Settings. Scroll within the grid on a phone or use Day view. Overnight shifts split across days with continuation arrows; ambiguous DST endpoints are flagged for review. Click or keyboard-open an assigned block for dates/times, area, position, status and your duties. Duties without explicit shift links are labeled accordingly. Request coverage for this shift focuses the appropriate own assignment on Requests. Only supervisors can edit assignments. Offers/unpublished drafts are not confirmed shifts; approved replacement/publication changes appear after refresh.

## Consistent dates and header menus

Dates display as Oct 18, 2026; native date/time editing controls keep their original values and device-specific UI. Settings now uses a conventional gear. Choose 12-hour (default) or 24-hour in Time display; the preference applies to your own calendars, shift details and scheduling summaries after saving. Midnight is 12:00 AM and noon is 12:00 PM. Date/clock preferences never change an assignment. + New, the bell and avatar toggle normally, dismiss on outside click or Escape, and close each other when switched. Escape returns keyboard focus to the opening control; choosing a Quick Action focuses its workflow.


## Optimized workday and request history

My Dashboard places your next confirmed shift first, followed by coverage offers, accepted offers awaiting approval, due/overdue duties, certification reminders and announcements. Expand Update duty progress to save notes and completion; My Tasks retains progress-photo support. Submitting a credential does not verify it.

Requests puts responses and manager approvals before coverage/volunteering workflows. Finalized records remain in counted Approved, Declined, Cancelled and Historical sections; expand a heading to review the full history. Accepted offers do not assign a shift until supervisor approval. Refresh your private schedule after approval; Day/Week details and coverage requests remain available. Notification read status acknowledges the message, not completion of the underlying work.

## Find your work quickly

Use the header search button before the bell, or Ctrl+K / Cmd+K. Type your shift area/date, assigned task or approved document name. Search suggestions show only your permitted pages and actions; arrows and Enter open a result, Escape closes, and clicking outside dismisses. Your own shift opens its read-only detail. Search does not give access to coworkers' private records, supervisor setup or confidential incidents. Recent action suggestions are kept only in memory. Existing task, checklist, chemistry and request permissions still apply.

## Your employee profile and photo

Choose **My Employee Profile** on your dashboard or account menu. Overview lets you edit your work email and optionally add/change/remove your photo. Your name, position, employment status, account access and qualification verification remain supervisor-controlled. Other sections show only your own qualifications, availability, assignments and requests, with links to the existing authorized workflows.

Choose a JPEG, PNG or WebP up to 5 MB. Drag the crop to reposition, or use keyboard-accessible horizontal/vertical/zoom sliders, then **Use this photo**. Cancel leaves the saved photo unchanged. Remove restores initials throughout your portal. Images must be still, 32–8192 pixels per side and at most 16 megapixels. No external service receives them. Uploading a photo or qualification evidence does not verify your credentials or make you eligible for a shift.

## Profile readiness and coverage status

Profile Overview links your own verified/expiry, availability and scheduling counts to their existing sections. Saved windows do not guarantee availability for an entire shift; account activation does not verify qualifications. The profile shows loading and Retry profile for recoverable errors. Accepting a coverage offer still leaves it awaiting manager approval. Only the approved saved assignment should be treated as a schedule change. Existing self-service/photo permissions are unchanged.


## Saving an authorized checklist draft

In Daily Operations, authorized employees can **Save draft**, navigate away and resume their own partial checklist from My saved checklist drafts. Drafts are private to their author and do not count as submitted inspections. Complete all required results and failure follow-up before **Submit checklist**. A changed facility checklist requires review; saved answers are never silently moved to different questions. Evidence is attached to the submitted checklist, not to an unfinished draft. Selected image previews and Remove selected file affect the unsaved selection only. Uploaded evidence remains protected and retained. Never include confidential employee or incident details in shared operational evidence.
