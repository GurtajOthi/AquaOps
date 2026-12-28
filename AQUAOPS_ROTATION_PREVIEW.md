# Lifeguard rotation preview

The preview is a first step toward a supervisor-controlled rotation and break planner. It checks a proposed set of stand assignments and breaks against a selected shift and the saved roster. It does not create or publish a schedule. Open **Schedule → Preview rotations and breaks** to try the supervisor planner. A checked plan can be saved as a named draft, reopened later, updated, or discarded. A saved draft is a plan only: it never creates, edits, or publishes a shift, and the schedule itself is untouched.

## How the preview works

1. A manager or administrator selects a saved shift and a time window inside it. That shift identifies the facility area, such as Main Pool.
2. The preview request specifies the stands or zones within that area and the minimum number of people for each zone. These are inputs to compare against, not calculated safety requirements.
3. Every stand or break row must belong to one employee whose saved shift spans the full row in that same area. The preview checks the saved shift using the existing eligibility rules and excludes rows with issues from coverage counts.
4. The preview reports overlapping rows for any one person and exact intervals below the given minimum. A break does not count as coverage. An adjacent handoff is allowed when one row ends exactly as the next begins.

The saved-shift picker follows the displayed calendar date and filters. To use a different shift, close the preview and adjust the calendar. An open preview uses the roster revision it opened with. If the roster changes, refresh the calendar and reopen the preview before relying on new results. Editing the plan hides previously checked results until you run it again.

## Saved rotation drafts

`POST /api/scheduling/rotations` stores a checked plan under a name. Send `clientKey` (one identity per save attempt), the current `revision`, a `title` of up to 150 characters, the `anchorShiftId`, and the `plan`. The server re-runs the same roster review it uses for a preview, so an invalid plan or an expired qualification is refused at save time. Repeating the same `clientKey` with the same content returns the stored draft instead of creating a second one.

- `GET /api/scheduling/rotations` lists saved drafts with their last recorded summary; `GET /api/scheduling` includes the same list.
- `GET /api/scheduling/rotations/:id` returns the draft and a review recalculated against the current roster. When the anchor shift changed enough that the window no longer fits, `review` is `null` and `stale` explains why.
- `POST /api/scheduling/rotations/:id` updates the title or plan; it requires the draft's `version` and the current workspace `revision`, so two supervisors cannot overwrite each other silently.
- `POST /api/scheduling/rotations/:id/discard` deletes the draft. Discarding a draft never touches a published schedule.

Every save, update and discard is written to the audit log. Drafts are supervisor-only, like the rest of scheduling.

## Publishing a rotation

`POST /api/scheduling/rotations/:id/publish` turns a saved draft into the rotation employees see. Send the draft's `version` and the current workspace `revision`; the server re-runs the roster review rather than trusting the saved summary.

- Overlapping rows for one person, or rows naming staff who are not eligible for the anchor shift, are refused with HTTP 409. Fix the plan and save it again.
- Coverage gaps do not block publishing. They are stored with the publication so the supervisor's shortfall stays visible instead of being lost.
- When the review returns time warnings (facility and workstation timezone mismatch, or a daylight-saving transition date) the publish is refused until the caller sends `acknowledgeWarnings: true`.
- Publishing marks the draft `Published`. A published draft can no longer be edited, discarded or published twice; save a new draft to change the rotation.
- Publishing again for the same anchor shift and window replaces the earlier publication, and the replacement is written to the audit log.
- `GET /api/scheduling` returns `publishedRotations` for supervisors. `GET /api/employee` returns each employee their own `rotations` entries with only their stands and breaks, in date order.

### Publishing for a recurring series

`publish` takes an optional `scope`: `shift` (the default) publishes the anchor shift only; `series` also publishes every upcoming shift in the anchor shift's recurring series that has the same employee and facility area.

- Each shift gets its own publication, with the plan's window and row times moved to that shift's date. The draft records every publication ID in `publicationIds`.
- Each shift is reviewed on its own. If any shift has overlapping rows, ineligible staff, or a rotation window that does not fit its saved shift, the whole request is refused with the date in the message and nothing is published.
- A shift in another area, another employee, or outside the series is left alone. Republishing replaces the previous rotation for that shift and window only.

The planner also lists every shift in the displayed schedule with a **Published** or **No rotation** marker, so a supervisor can see which shifts still need one before opening them one at a time. Each row has a **Plan this shift** button that moves the planner to that shift, so the supervisor does not have to find it in the calendar first. The marker reflects the publications in the workspace, not a staffing judgement.

### Printing a published rotation

`GET /api/scheduling/rotations/publications/:id/pdf` returns the published rotation as a one-page A4 sheet: the title, the facility area and window, the stands with times and names, the breaks, any recorded coverage gaps, and who published it. The planner offers the same sheet as a **PDF** link on a published draft in the saved list. The sheet is supervisor-only, is never cached, and is built from the publication rather than recomputed, so it matches what employees see.

Publishing a rotation never edits the saved roster: shifts, coverage requirements and qualifications stay exactly as they were.

## API contract

`POST /api/scheduling/rotations/preview` uses the same session and CSRF checks as existing scheduling operations. Send the current workspace `revision`, an `anchorShiftId` from the saved roster, and a `plan`:

- `start` and `end`: explicit workstation-local `YYYY-MM-DDTHH:mm` values. For an overnight window, use the next date in `end`.
- `zones`: up to 24 `{ id, minimum }` entries. Provide at least one zone and a positive integer minimum.
- `rows`: up to 200 `{ id, kind, staffId, start, end, zoneId }` entries. `kind` is `stand` or `break`; only a `stand` has a `zoneId`.

The response returns `conflicts`, `gaps`, `rowIssues`, `warnings`, `revision`, and `previewOnly`. A stale revision returns HTTP 409. If facility and workstation timezones differ, or the window touches a local daylight-saving transition date, the preview returns `gaps: null` with a warning instead of estimating coverage. A review result is not a staffing or legal determination; apply the facility's approved procedures and supervisor judgment.

## Verification and next step

The test suite covers adjacent handoffs, breaks without relief, double bookings, overnight windows, stale revisions, unauthorized roles, and ineligible staff. The Chromium scenario (`node tests/browser-rotation-preview.cjs`, with Playwright installed) also checks missing break relief, adjacent handoffs, saving and reopening a named draft, publishing it to the assigned employees, the published draft becoming read-only, the employee portal rotation card, keyboard focus, employee restrictions, an unchanged published schedule, and the 320 px layout. `tests/rotation-drafts.test.js` covers the draft API: supervisor-only access, revision and version conflicts, stale anchors, and the audit trail. `tests/rotation-publish.test.js` covers publishing: supervisor-only access, version and revision conflicts, the overlap refusal, the timezone acknowledgement, replacement of an earlier publication, a published draft staying read-only, each employee seeing only their own stands and breaks, an unchanged saved roster, and a recurring series published across its upcoming shifts with the dates moved per shift.
