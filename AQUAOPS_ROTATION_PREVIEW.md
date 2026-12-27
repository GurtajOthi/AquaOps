# Lifeguard rotation preview

The preview is a first step toward a supervisor-controlled rotation and break planner. It checks a proposed set of stand assignments and breaks against a selected shift and the saved roster. It does not create or publish a schedule. Open **Schedule → Preview rotations and breaks** to try the supervisor planner. Draft inputs stay in the open preview and are discarded when you close it.

## How the preview works

1. A manager or administrator selects a saved shift and a time window inside it. That shift identifies the facility area, such as Main Pool.
2. The preview request specifies the stands or zones within that area and the minimum number of people for each zone. These are inputs to compare against, not calculated safety requirements.
3. Every stand or break row must belong to one employee whose saved shift spans the full row in that same area. The preview checks the saved shift using the existing eligibility rules and excludes rows with issues from coverage counts.
4. The preview reports overlapping rows for any one person and exact intervals below the given minimum. A break does not count as coverage. An adjacent handoff is allowed when one row ends exactly as the next begins.

The saved-shift picker follows the displayed calendar date and filters. To use a different shift, close the preview and adjust the calendar. An open preview uses the roster revision it opened with. If the roster changes, refresh the calendar and reopen the preview before relying on new results. Editing the plan hides previously checked results until you run it again.

## API contract

`POST /api/scheduling/rotations/preview` uses the same session and CSRF checks as existing scheduling operations. Send the current workspace `revision`, an `anchorShiftId` from the saved roster, and a `plan`:

- `start` and `end`: explicit workstation-local `YYYY-MM-DDTHH:mm` values. For an overnight window, use the next date in `end`.
- `zones`: up to 24 `{ id, minimum }` entries. Provide at least one zone and a positive integer minimum.
- `rows`: up to 200 `{ id, kind, staffId, start, end, zoneId }` entries. `kind` is `stand` or `break`; only a `stand` has a `zoneId`.

The response returns `conflicts`, `gaps`, `rowIssues`, `warnings`, `revision`, and `previewOnly`. A stale revision returns HTTP 409. If facility and workstation timezones differ, or the window touches a local daylight-saving transition date, the preview returns `gaps: null` with a warning instead of estimating coverage. A review result is not a staffing or legal determination; apply the facility's approved procedures and supervisor judgment.

## Verification and next step

The test suite covers adjacent handoffs, breaks without relief, double bookings, overnight windows, stale revisions, unauthorized roles, and ineligible staff. The Chromium scenario (`node tests/browser-rotation-preview.cjs`, with Playwright installed) also checks missing break relief, adjacent handoffs, keyboard focus, employee restrictions, no saved changes, and the 320 px layout. Persistent drafts and publication are separate next steps, and would require a fresh roster check before publishing.
