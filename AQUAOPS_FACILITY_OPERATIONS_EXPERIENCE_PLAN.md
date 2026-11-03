# Facility Operations refinement audit and acceptance plan

November 3, 2026. Baseline 759d96f; protection checkpoint ee6dc91 and three verified retained-workspace snapshots. Preserve main.py, all accounts/records/settings/history and the original three-column dashboard. No push/deployment or external service.

## Ten current-build friction points

1. Chemistry and templates lack explicit pool/area association; equipment already retains onboarding area metadata but its operational form does not expose it. Generic latest values cannot identify a measured pool. Add optional reviewed-area fields without guessing historical locations; legacy/unscoped records remain distinct.
2. Chemistry history is a broad multi-column table without local date/area/search/sort controls. Add compact filters and a reading detail/follow-up route; keep values, units, actual time provenance and current-limit warnings visible.
3. Chemistry entry still presents a generic schema editor; measured time and units need clearer grouping and explicit guidance for earlier readings. Reuse the validated drawer, never prefill observed values or reinterpret old timestamps.
4. Corrective action entry requires navigating to a separate form and choosing the source again. Reuse explicit readingId/taskId relationships in contextual actions, without duplicate work orders or treatment prescriptions.
5. Checklist entry is an ungrouped list without visible completion progress. Preserve every item/result/required failure note and due date; add guided section/progress feedback and consistent actions.
6. Inspection history has no compact filters or clear outstanding-work versus verification summary. Completion of a task must not be described as verified resolution.
7. Evidence forms give little selected-file feedback. Add safe selection/preview/clear/error feedback; retained inspection evidence remains append-only unless an existing permission explicitly allows otherwise.
8. Maintenance progress, equipment association and supervisor review are split between separate page regions. Consolidate the existing task progress/evidence and connected-work controls in a contextual detail view.
9. Equipment details are long paragraphs before the timeline, with no contextual maintenance action. Improve source-linked sections/history and explicit status verification while retaining keyset pagination and protected evidence.
10. Intelligence/source navigation can force page scanning and lose operational context. Reuse evidence links and existing insight lifecycle; acknowledgement is not resolution. Label unknown historical time/area and current-limit comparisons honestly.

## Implementation and verification gates

- Preserve an exact runnable baseline for fictional before/after capture. Measure thirteen requested operational tasks and capture all twelve named screens plus representative mobile states.
- Add only necessary optional area metadata, validated against reviewed configuration for new/changed records; retain legacy fields untouched. No automatic multi-pool safety inference or threshold changes.
- Refine chemistry, checklists/history, maintenance details and equipment through shared existing renderers/forms/API handlers. Maintain explicit record IDs, protected storage, duplicate prevention and separate task/work/equipment verification.
- Run all automated/browser regressions; add focused area/history/filter/checklist/evidence/cross-module/permission/recovery cases; inspect actual screenshots and correct demonstrable issues. Compare retained table hashes and preserve main.py.
- Create AQUAOPS_FACILITY_OPERATIONS_EXPERIENCE_REPORT.md with all fourteen requested sections, honest measurements/results/limits, updated guides/progress/roadmap/readiness and local commits. Keep production/security/regulatory and historical-time limitations explicit.
