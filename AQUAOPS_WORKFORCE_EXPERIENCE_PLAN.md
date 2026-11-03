# Workforce experience audit and acceptance plan

November 3, 2026. Starting build 891f9c9 (protocol 20), protected by e387a17 and three verified snapshots. Preserve the unrelated main.py change and all retained records. No new modules or ranking/approval rule changes.

## Current-build findings

- Staff Directory already has local search/role/status filters, compact avatars, table pagination, preserved unsaved forms and direct employee drawers. Reuse rather than replace these improvements.
- Employee profile already has six functional sections, secure photos, own-profile restrictions and account/readiness distinctions. Overview puts readiness into one dense paragraph and lacks an immediate employee-filtered schedule action. Qualification expiry display still compares to workstation today rather than the configured facility day.
- Scheduling already has day/week/overlap grids, area/employee/date filters, draft separation, Copy Week/templates and review/publication. Gaps are clickable, but a long grid offers no concise visible route to the current period's gaps; strengthen coverage entry/context rather than replace the calendar.
- Recommendations already use deterministic eligibility/ranking, explicit checks and an offer/accept/approve workflow with revalidation. Cards repeat the full score formula above and inside details; all checks have equal visual emphasis. Candidate roles, direct profile/qualification review and concise exclusion reasons are missing. The expanded fictional walkthrough and proactive forecast precede the shift context. Offer tracking is below all candidates with no contextual pending-count navigation.
- Existing direct employee offer controls and protected manager decisions are working. Preserve them and exercise actual UI acceptance/approval; no automatic assignment or external notifications.

## Implementation priorities

1. Complete baseline fictional journeys and capture directory/profile/creation/schedule/shift/gap/recommendation/offer-response-approval before edits.
2. Refine the existing recommendation header, selected-shift summary, compact ranked cards, concise deterministic explanations, candidate profile/qualification actions, visible exclusion reasons and tracking context. Keep all raw checks/score explanations accessible.
3. Refine profile readiness/availability summaries and employee-filtered schedule navigation. Keep dates/accounts/verification distinct.
4. Add contextual schedule coverage links/counts preserving date, employee and area filters. Keep publication/eligibility untouched.
5. Verify eleven measured tasks before/after, role/photo/privacy and approval boundaries, full automated/browser regression and responsive/keyboard behaviour. Inspect actual screenshots, adjust demonstrable issues, update guides/progress and create AQUAOPS_WORKFORCE_EXPERIENCE_REPORT.md. Commit verified work locally only.

## Completion

All ten phases completed locally; exact results and limitations are in AQUAOPS_WORKFORCE_EXPERIENCE_REPORT.md. Original dashboard and backend rules preserved. 182 automated tests, 19 browser suites, twelve journeys, 34 captures and 2,001-record recovery smoke verified. Local commits only.
