# Time entries and corrections

Employees open **My Schedule → My time entries** to clock in, clock out, or request a correction. Managers and administrators open **Team Schedule → Review time entries**, with a pending-corrections filter and an event history for each entry. The correction form accepts UTC and the entry uses its recorded facility time zone where available. The feature does not provide payroll export, rounding, breaks, or overtime calculations. An entry records a punch or a reviewed correction, not payable hours or a verified schedule.

## Employee access

The signed-in employee can only read and change entries for their linked staff record. The server determines the employee and stamps both punches using its UTC clock. An employee cannot supply a timestamp when clocking in or out.

| Method and path | Request |
| --- | --- |
| `GET /api/employee/time-entries` | List up to 50 of your newest entries. |
| `GET /api/employee/time-entries/:id` | Read one of your entries and its history. |
| `POST /api/employee/time-entries/clock-in` | `{}`. Creates one open entry; a second open entry is refused. |
| `POST /api/employee/time-entries/:id/clock-out` | `{ "version": 1 }`. Use the current version from the entry. |
| `POST /api/employee/time-entries/:id/correction` | Current `version`, proposed `start` and `end`, and an explanation in `note`. The timestamps must be full UTC ISO strings such as `2026-06-09T20:00:00.000Z`. |

The employee list also returns `week`: `{ from, through, entries, hours }` for the current facility week, Monday to today, totalled by the server so it stays right past the first page of entries. It counts closed entries clipped to those day boundaries, so an open entry or a correction still awaiting a decision is excluded until it closes, and the sheet labels the figure as recorded hours rather than payable hours. Supervisors do not receive this field on the management list.

A proposal does not change the current punch record. An employee can propose an end time for a missed clock-out. While that correction to the open entry is pending, a supervisor must decide it before the employee can clock out of the entry. Overlapping times are refused with a conflict response; adjacent entries are allowed.

## Supervisor review

| Method and path | Request |
| --- | --- |
| `GET /api/management/time-entries` | Managers and administrators can list entries. Use `staffId` to filter or `pending=true` to list outstanding corrections. |
| `GET /api/management/time-entries/:id` | Read one entry and its full history. |
| `POST /api/management/time-entries/:id/review` | Current `version`, `decision` (`approve` or `reject`), and a reason in `note`. |

Send JSON with the existing `X-AquaOps-Client: 1` and the signed-in session's `X-CSRF-Token` on POST requests. Reload if a version conflict occurs. Approval rechecks for overlaps and keeps the original punches, the proposal, and the decision in the entry's history. A rejection keeps the current effective times. Copy both `before` and `beforeId` from `next` to request the next page when needed.

## Recorded hours and the pay period review

| Method and path | Request |
| --- | --- |
| `GET /api/management/time-entries/recorded-hours?from=YYYY-MM-DD&through=YYYY-MM-DD` | Supervisors only. Facility calendar dates, inclusive, at most 366 days apart. Returns `{ zone, rows: [{ staffId, hours }] }`. |

Only closed entries count. Each entry is clipped to the facility day boundaries, so the 23-hour and 25-hour days of a daylight-saving change are measured correctly, and approved corrections apply. Open entries and entries still awaiting a decision are excluded. `hours` is elapsed recorded time, not payable hours: there is no rounding, break deduction, overtime or rate. The response carries staff identifiers and no names, so the client maps them to the roster.

In the **Review time entries** sheet the pay period opens on this week so far. **Review recorded hours** lists the same rows the CSV contains, with a total, before anything is downloaded. **Export recorded hours CSV** writes `Staff ID, Staff member, From, Through, Time zone, Recorded hours` for the selected period. A period that ends before it starts is refused on the page without a request; a missing, malformed or longer-than-366-day period is refused by the server with a 400.

`overnight` reports whether the effective start and end fall on different dates in the facility time zone recorded at clock-in. It is `null` when the recorded time zone or clock-out is missing. UTC timestamps are still retained.

Time entries are included in verified full SQLite backups, not the operational JSON export. Keep full backups in authorized storage; they include employee time records and correction notes.

The Chromium scenario (`node tests/browser-time-entries.cjs`, with Playwright installed) uses two fictional employee accounts and a manager to verify punch capture, privacy, correction review, the preserved punch history, the reviewed pay period before export, and a narrow display.
