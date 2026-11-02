# Product quality refinement plan

Baseline: `ed68049`, protected by checkpoint and verified snapshots. Preserve main.py and all stored records.

1. **P0 — prevent lost work / confusing decisions:** protect Intelligence notes during local filters/refresh; make risk dialog close/navigation preserve unsaved notes and return keyboard focus; distinguish stale pending task review from current evidence; avoid offering redundant review of already accepted work. Reuse server permissions and approval rules.
2. **P1 — consistent time display:** make the shared formatter use configured facility zone for actual instants, retaining civil schedules/date-only expiry unchanged. Expose only timezone metadata to private employee portal. Document DST/storage/publication boundaries; no guessed migration.
3. **P1 — concise, accessible presentation:** consistent controls/focus/feedback, native details/dialogs, touch targets, clear urgency labels and timeline grouping. Preserve original dashboard geometry and blue panel.
4. **P1 — measured performance:** record baseline UI/API and repeated formatter costs before editing. Remove demonstrated duplicate record evaluation/query work within a request, cache only immutable formatter instances, retain fresh eligibility checks.
5. **P1 — realistic regression:** all roles/routes, screenshots at desktop/tablet/phone; manager insight/source/review, recurring publication and replacement approval, inspection/evidence/verification histories. Existing suites plus changed-behavior tests, isolated data only.
6. **P2 — recovery and handoff:** compare baseline tables, verify full snapshots/recover into new directories, update rules/results/limitations, local commits only.

Completed audit findings, measured results and acceptance evidence are recorded in AQUAOPS_PRODUCT_QUALITY_REPORT.md. Existing search/onboarding, photo processing, schedules and operational CRUD will be reused, not replaced. Comprehensive timezone migration and independent accessibility/security certification remain outside a safe refinement.
