# AquaOps product quality refinement

November 2, 2026 · local protocol 18 · baseline `ed68049` · protection checkpoint `60d0a1f` · implementation checkpoint `9d770e6`.

This sprint refines existing workflows. The original three-column dashboard, blue chemistry panel, navigation, staff/photos, private portal, records and mandatory approval/verification controls remain. No deployment, push, purchase, external message or database reset was performed. The unrelated `main.py` edit is unchanged and uncommitted.

## Audit findings and priorities

The prioritized plan is [AQUAOPS_PRODUCT_QUALITY_PLAN.md](AQUAOPS_PRODUCT_QUALITY_PLAN.md). Existing frontend/backend modules, role boundaries, tests and previous release documentation were reviewed; actual isolated manager, employee and administrator screens were exercised.

| Interface / concern | Finding and disposition |
| --- | --- |
| Dashboard / Intelligence | Original grid already functional and compact. Reproduced loss of unsaved review notes when changing local view; fixed guards. Removed duplicate explanation paragraph while preserving full expansion, clearer urgency labels and expanded review context |
| Risk dialog | Closing/source navigation discarded notes and lacked reliable trigger-focus return. Added discard checks, native Escape handling, focus return and preserved notes on cancellation |
| Employee creation / profiles / photos | Existing three-step creation, draft resume, duplicate handling, secure crop/processing and own-record editing already worked. Reused, regression-tested; no replacement system |
| Roster / scheduling / recurring publication | Existing compact avatars, drafts, conflict checks and publication approval retained. Clarified recorded-clock/facility-zone context; no published shifts reinterpreted |
| Recommendations / coverage offers | Existing explainable eligibility, offer responses and supervisor approval retained. Candidate ranking and safety-related constraints unchanged |
| Employee / equipment timelines | Shared timestamps previously rebuilt an Intl formatter per event; now use bounded reusable formatters and explicit timezone labels. Consistent wrapping, spacing, links and focus styling; existing filtered/keyset authorization retained |
| Onboarding | Existing staged wizard is reused. Applying a reviewed zone updates shared instant display immediately; draft editing does not reinterpret records |
| Global Command Search | Existing scoped search/keyboard command flow remained functional. Larger-workspace benchmark passed; no speculative indexing/ranking rewrite or claimed search speedup |
| Maintenance / inspections | A stale pending review looked actionable until server rejection; UI now distinguishes current evidence. Already accepted work unnecessarily offered another review form; replaced with acceptance summary. Server stale checks remain mandatory |
| Chemistry / inventory | Existing validated logging, limits, follow-ups, adjustments and history retained. Shared formatting/focus/feedback refinements apply without prescribing treatment or changing stock records |
| Notifications / settings | Repeated loading of the same workspace inside one notification transaction; replaced with request-local state sharing. Existing read semantics, per-user preferences and account boundaries retained |
| Reports | Repeated date-formatter construction during metric aggregation; bounded formatter reuse improves measured API time. Preserved definitions, source links, prior periods, accessible chart data and unknown-data warnings |
| Accessibility / visual consistency | Added shared tokens, consistent close/focus/invalid-field/busy/error states, readable timeline wrapping and mobile controls. Native dialog/details and existing semantic tables retained; no independent certification claimed |

## Improvements completed

- Intelligence view changes, pagination, refresh and filters ask before discarding local notes. Declining preserves the form and selected filter. Risk-dialog source navigation and Escape also preserve notes when declined.
- Saving a review retains expanded evidence and the saved status instead of closing the context. Existing review state becomes the sensible default. Explanation text appears once and expands fully; zero-result pagination now reads 0–0 rather than 1–0.
- Review submissions show disabled Saving feedback and `aria-busy`; errors appear inline with an announcement and keep entries. Existing global status/dismiss controls remain.
- Risk dialogs restore focus to their trigger after a successful close. Source navigation guards run before existing record handlers, preventing accidental loss through a link.
- Task review responses expose `matchesWork` separately from accepted `current`. Stale pending work offers a fresh request, not an invalid acceptance action. Current accepted work has a clear summary and no redundant decision form. Editing/linking/progress still invalidates acceptance as before.
- Shared display formats actual instants in configured facility time. Timeline stamps include zone abbreviations, distinguishing the two 1:30 AM events during the fall-back transition. Credential dates and civil shift endpoints never convert.
- Manager and employee calendars disclose configured display zone and remaining local arithmetic/mismatch limitations. Applying reviewed onboarding settings updates display without rewriting stored timestamps.
- `quality.css` standardizes restrained blue/white tokens, context spacing, control/focus states, dialog typography, mobile touch controls and accepted/error feedback. Existing red logo, dashboard dimensions and water styling are preserved.

No authorization, credential verification, assignment acceptance/approval, evidence review or equipment observation was bypassed to reduce clicks. Existing employee/photo/scheduling flows were already coherent and were deliberately preserved.

## Measured performance

The same browser audit script ran **serially** against an isolated source copy of baseline `ed68049` and the refined source, using separate fictional fixtures and Edge on this computer. Six samples per operation; discard the first warm-up and report the median of five. The baseline copy never replaced the working repository. These are local observations, not production latency guarantees.

| Operation | Before | After |
| --- | ---: | ---: |
| Format 500 timeline instants | 37.4 ms | 3.2 ms |
| Intelligence API | 12.1 ms | 9.2 ms |
| Notifications API | 12.4 ms | 5.3 ms |
| Connected performance API | 17.7 ms | 5.9 ms |
| Own employee timeline API | 5.0 ms | 4.4 ms |

Changes cache **immutable formatter instances only**, bounded to 24 shared frontend formatters / 16 backend day formatters. Notification assembly shares a freshly loaded workspace within its existing transaction; connected review lookup/fingerprints are reused within a request. There is no cross-user record cache, time-based eligibility cache or stale assignment approval shortcut.

The 2,001-record smoke also profiled dashboard, staff directory, reports, search and responsive rendering. In its concurrent regression run, search was 540 ms, desktop Dashboard 286 ms, Staff 364 ms and Reports 297 ms. Those measurements are not a controlled before/after comparison, so no search/directory/calendar-wide speedup is claimed. Route-audit timings measure navigation-shell readiness, not a complete interactive latency budget. Multi-user/concurrency and multi-year benchmarks remain outstanding.

## Date and timezone correctness

[AQUAOPS_TIME_RULES.md](AQUAOPS_TIME_RULES.md) defines instants, date-only values, civil endpoints, overnight shifts, recurrence, DST, publication, configuration changes and historical ambiguity.

The safe correction is **facility-zoned instant presentation**, including employee views and actual repeated-hour offset labels. The employee API exposes only necessary timezone metadata, not private onboarding configuration. Invalid zone updates fail without replacing the last valid formatter zone. Logging out clears the display zone. Facility/server mismatches still withhold unreliable connected report duration totals.

A comprehensive scheduling migration remains incomplete: offset-free historical schedules, recurrence, legacy alerts and eligibility arithmetic retain workstation/server-local interpretation. Neither a new display zone nor this sprint assigns offsets to ambiguous historical records. Published civil schedules remain byte-for-byte unchanged. Operators must align zones and review DST/future assignments before a local pilot; broader zoned scheduling requires an explicit versioned design and migration review.

## Verification and realistic journeys

**177/177 automated tests passed**, zero failures, skips or cancellations. Four additional cases cover configured-zone display independent of browser location, repeated-hour/spring-forward instants and overnight invariance, invalid-zone updates, and stale pending-review freshness/rejection. Existing authorization, qualification, recurrence, 23/25-hour DST, publication, chemistry, upload, portrait, search, integrity and recovery tests passed.

**16/16 Edge browser suites passed**, with zero reported page errors:

`browser`, `browser-access`, `browser-portal`, `browser-chemistry`, `browser-recommendations`, `browser-calendar`, `browser-polish`, `browser-recurring`, `browser-ux`, `browser-consistency`, `browser-optimization`, `browser-search`, `browser-onboarding`, `browser-employees`, `browser-connected`, `browser-quality`.

The final enhanced quality suite passed again after adding direct source-navigation and stale/accepted-work checks. The final automated run also passed after calendar-context refinements.

| Journey | Executed evidence |
| --- | --- |
| Manager | Dashboard → expand finding → acknowledge → actual source link → return → saved status; declining view/filter/source changes retains notes; trace history remains |
| Staffing | Existing employee suite exercises create/edit/photos/drafts and credential evidence approval; recurring suite covers preview/conflicts/draft publication/copy; connected/recommendation suites cover replacement request → offer → employee acceptance → manager approval, with no early assignment |
| Operations | Inspection result/failure → existing corrective task → explicit equipment/employee association → progress/photo evidence → requested supervisor review → accepted work → equipment timeline. Equipment status is not promoted by completion |
| Review freshness | Complete/request review → edit supporting work → stale decision rejected → UI offers fresh request → new authorized decision → accepted summary without duplicate form |
| Roles / responsive | Manager routes, administrator settings and employee routes exercised at 1440/768/390px; original grid additionally checked at 1280/929/768/670px. Own-only histories, photos and confidential access boundaries remain tested |
| Recovery | 2,001-record restart/export/full recovery passes; recovered sessions revoked; all three retained databases separately snapshotted and restored into new directories |

Initial development checks caught a syntax error during a local refactor and a client/server protocol-gate mismatch; both were corrected before the successful final runs. The isolated baseline harness also needed its synthetic test directory initialized. No failing result is counted as a pass.

Commands: `node --test tests/*.test.js`, `npm run test:browser`, `node tests/scale.cjs`. For the bundled development runner, set `AQUAOPS_PLAYWRIGHT` to its installed package and `AQUAOPS_BROWSER_CHANNEL=msedge`. Tests create isolated fictional fixtures; they do not authenticate to retained facility data. Browser testing is not an independent screen-reader/accessibility audit.

## Before and after captures

All captures use fictional data. Fixture dates/IDs are generated at run time, and after-captures include actions exercised by the test journeys. This is workflow/style evidence, not a pixel-identical data comparison. API benchmarks occur before those mutations.

| Interface | Before | After |
| --- | --- | --- |
| Original manager dashboard | [Before] (generated review artifact retained privately) | [After] (generated review artifact retained privately) |
| Existing Reports | [Before] (generated review artifact retained privately) | [After] (generated review artifact retained privately) |
| Employee mobile portal | [Before] (generated review artifact retained privately) | [After] (generated review artifact retained privately) |
| Administrator settings | [Before] (generated review artifact retained privately) | [After] (generated review artifact retained privately) |

Additional actual captures: [saved insight] (generated review artifact retained privately), [stale review] (generated review artifact retained privately), [accepted current work] (generated review artifact retained privately). Existing regression captures of employee photos, onboarding, calendar and connected timelines were refreshed by their suites. Dashboard and accepted-work captures were visually inspected.

## Preservation, security and recovery

Verified pre-change snapshots cover the real, ordinary-demo and presentation workspaces. **All 25 baseline non-transient tables remain identical** after the preview refresh in each workspace; session/notification-seen bookkeeping was excluded. Revisions and operational counts remain 0/0, 5/125 and 3/122. Fresh complete snapshots passed integrity checks and restored safely into new private directories with zero surviving sessions. No table/schema migration was needed in this sprint.

Authentication, CSRF/session revocation, same-facility database scope, current-user fencing, protected portraits/files, confidential incident restrictions, revision transactions and audit history remain. New request-local state sharing stays inside existing authorized transactions; immutable formatter caches contain no employee/operational records. Existing mandatory eligibility and approval checks execute again before assignments change.

The application remains one facility per database/server. Legacy operator/viewer shared access is not private employee access. Full SQLite backups contain private records and require filesystem protection; operational JSON is not complete recovery. Existing backups, original history and sanitized ZIPs were retained. The preexisting `main.py` hash remains unchanged. No live hosting or GitHub remote was modified.

## Changed files and reuse

- New: `frontend/quality.css`, `tests/browser-quality.cjs`, quality plan/report, time rules and fictional screenshots under `docs/review/product-quality/`.
- Refined: shared `frontend/format.js`, Intelligence/dialog/workflow UI in `frontend/connected.js`, instant-zone setup/reset in `frontend/script.js`, onboarding apply, manager/employee calendar context labels, asset registration and protocol 18 launcher/client checks.
- Backend: request-local state reuse in portal/experience/connected modules; current review freshness projection; bounded day formatter reuse in operational intelligence. No canonical schema, eligibility policy or image-processing change.
- Tests: format/connected regressions, browser package command and protocol assertions. README/progress/roadmap/readiness/guides updated. Existing avatar, photo security, navigation, dirty-form, modal, table, approval and recovery components reused.

## Remaining risks and external review

Not established by these tests: independent security/privacy/accessibility certification, physical-device/cross-browser equivalence, regulatory suitability, real staffing/chemistry policy validity, multi-tenant hosting, high-concurrency reliability or competitive superiority.

Recommended next reviews: keyboard and real screen-reader journeys; contrast/touch targets across every operational state; secure workstation/storage/backup retention; incident access and local privacy obligations; supervisor work/equipment procedures and separation-of-duty policy; explicit timezone migration with historical/DST disambiguation; multi-year retention and query profiling; supervised usability testing with real managers using approved fictional cases. Existing tooltips and small legacy dashboard controls need broader assistive-technology/device review rather than an unsupported blanket accessibility claim.

The handoff point is a tested local refinement release. No new module or paid integration was added. Outstanding timezone architecture, historical-ledger gaps and production prerequisites are documented rather than hidden behind cosmetic changes.
