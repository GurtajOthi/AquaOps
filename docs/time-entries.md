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

A proposal does not change the current punch record. An employee can propose an end time for a missed clock-out. While that correction to the open entry is pending, a supervisor must decide it before the employee can clock out of the entry. Overlapping times are refused with a conflict response; adjacent entries are allowed.

## Supervisor review

| Method and path | Request |
| --- | --- |
| `GET /api/management/time-entries` | Managers and administrators can list entries. Use `staffId` to filter or `pending=true` to list outstanding corrections. |
| `GET /api/management/time-entries/:id` | Read one entry and its full history. |
| `POST /api/management/time-entries/:id/review` | Current `version`, `decision` (`approve` or `reject`), and a reason in `note`. |

Send JSON with the existing `X-AquaOps-Client: 1` and the signed-in session's `X-CSRF-Token` on POST requests. Reload if a version conflict occurs. Approval rechecks for overlaps and keeps the original punches, the proposal, and the decision in the entry's history. A rejection keeps the current effective times. Copy both `before` and `beforeId` from `next` to request the next page when needed.

`overnight` reports whether the effective start and end fall on different dates in the facility time zone recorded at clock-in. It is `null` when the recorded time zone or clock-out is missing. UTC timestamps are still retained.

Time entries are included in verified full SQLite backups, not the operational JSON export. Keep full backups in authorized storage; they include employee time records and correction notes.

The Chromium scenario (`node tests/browser-time-entries.cjs`, with Playwright installed) uses two fictional employee accounts and a manager to verify punch capture, privacy, correction review, the preserved punch history, and a narrow display.
