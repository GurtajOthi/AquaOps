# AquaOps date and time rules

Protocol 20 refinement; existing records are not migrated or rewritten.

| Value | Storage and display rule |
| --- | --- |
| Saved event instant | Server-generated ISO timestamp with `Z`/offset. Shared display uses reviewed facility timezone; timeline instants show zone abbreviations to distinguish repeated hours |
| Certification expiry / due date | Valid `YYYY-MM-DD` civil date; never convert via midnight in another timezone. Current-readiness counts exclude expired credentials. Eligibility is still checked through assignment end |
| Shift / availability endpoint | Existing offset-free civil timestamp, preserving recorded date/clock. Do not convert it as an instant or invent an offset |
| Recurrence | Existing civil-date recurrence keeps clock time across dates, including overnight date rollover. Save as draft; publication revalidates mandatory eligibility and conflicts |
| DST gap / repeated hour | Existing calendar flags nonexistent/ambiguous endpoints. Do not guess an offset; recorded clock fields remain unchanged. Actual instants can display EDT/EST distinctly |
| Overnight shift | Explicit end date, not inferred from an earlier end clock. Existing duration/overlap/publication rules remain enforced |
| Facility timezone change | Changes presentation of actual instants only. It does not reinterpret published civil schedules or certify them as correct; review affected future assignments and align facility/server/browser zones |
| Historical unknown timestamp | Preserve unknown date and disclose it. No fabricated onboarding, completion or inspection date |
| Reports | Connected metrics group actual instants by facility day and civil schedules by recorded start day. Unreliable elapsed totals remain withheld for facility/server mismatch or ambiguous endpoints. Existing historical policy/publication ledgers are incomplete |

When no facility timezone is configured, the existing local-workstation convention remains. Configure and review the facility zone through onboarding. Employee APIs expose only the timezone metadata needed for their own display; no private facility setup draft is exposed.

This is a display correctness improvement, **not a complete timezone-aware scheduling migration**. Date-only certification/due reminders and the employee-profile 30-day expiry window now derive their day/cutoff from the configured facility timezone, including midnight boundaries. Explicit civil dates are never converted, and invalid/unknown dates remain unknown. Legacy recurrence/eligibility, schedule creation/publication and calendar calculations still use server/workstation-local arithmetic. Before multi-timezone operation, design explicit zoned scheduling semantics, a historical interpretation strategy, offset disambiguation for repeated endpoints, reviewable migration/versioning, and publication acceptance tests. Never silently rewrite published shifts as a shortcut.

Regression evidence includes facility display independent of browser zone, civil date invariance, both repeated-hour instant offsets, spring-forward instants, overnight endpoints, existing 23/25-hour calendar days, recurring civil patterns, eligibility and draft/publication tests. Independent operational validation remains necessary.
