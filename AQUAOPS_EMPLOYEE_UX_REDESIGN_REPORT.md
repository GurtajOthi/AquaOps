# Employee management UX refinement

Completed local feature release, November 1, 2026. Client/server protocol **16**. No GitHub push, deployment, external invitations or real-data reset.

## Audit and existing systems reused

Staff already had persistent canonical records (`name`, position, email, notes, Active/Inactive), generic editing, qualifications, dated availability, shifts, employee-account bindings and supervisor permissions. The employee portal already restricted own records and supported private Certification requests with evidence and explicit supervisor approval. Shared facility policy and eligibility handled required qualifications, verification, expiry, availability, conflicts, rest and hours. Protected SQLite files, revision-fenced transactions, audit records and full backup/recovery were working.

The main usability gaps were the generic Add record form, no focused employee profile, no staff portraits and no safely isolated incomplete employee setup. The implementation retains those working data/permission/eligibility systems. The advanced editor remains available for notes and specialized existing workflows. The manager dashboard retains its original three columns, blue chemistry panel, coverage visualization and Facility Logs.

Safety checkpoint **cfec89f** preceded implementation. Verified full snapshots protected the actual, normal-demo and presentation workspaces; original development history and the user's existing `main.py` edit remain private and intact. Implementation checkpoint: **53aa502**; final verification/documentation follows in local Git history.

## Completed workflows

**Three-step Add Employee.** A right-side native dialog drawer becomes full-screen on narrow phones. Basics collects first/last name and primary position; work email and photo are optional. Qualifications suggests requirements from the existing reviewed facility policy without inventing credentials. Managers explicitly add known certification names, expiry/reference/evidence and an optional confirmed availability window. Review shows identity, recorded qualifications, pending verification, per-shift eligibility language and separate account status. The final action is **Create Employee**, followed by View Employee, Add Another Employee and Done. Nothing sends an invitation or creates a login.

**Fast creation and drafts.** Optional setup can be completed later. Save draft persists incomplete entries and the current step; Pending employee setup resumes them after reload. Drafts live outside the staff/qualification/schedule model, so they cannot count toward coverage, be assigned, qualify for shifts or receive account access. Discard deletes only the draft and its unreferenced current portrait. Saved draft versions reject stale replacement. The completed creation receipt makes concurrent and retried final requests return one staff identity.

**Duplicates.** Normalized work email is checked within the current facility, with no public/employee duplicate lookup. Warnings link to the existing authorized profile. Intentional separate creation requires confirmation, checked again transactionally; nothing merges or overwrites records. Name-only matching is not treated as a reliable identity.

**Professional profiles.** Overview, Qualifications, Availability, Scheduling, Requests and supervisor-only recent Activity organize existing records. Managers edit basics/status; advanced editing retains notes. Existing schedules, qualifications and history remain. Empty states and links lead back to established workflows. Large profile lists are summarized, with full history available in existing management routes. Account activation, employment status, credential verification and assignment eligibility remain separate concepts.

**Employee self-service.** My Employee Profile is accessible from employee home/account areas. Employees can view their own information, update their own work email and manage their own photo. They cannot edit another employee, name/position/status, accounts or verification. Existing own-availability, request and qualification-submission flows remain.

**Credential review.** New qualification rows are always **Recorded**, never Verified. Evidence entered at creation becomes a protected Pending Certification request using the existing request store, file authorization and supervisor decision API. A supervisor can review it without first creating a new employee account. Explicit approval adds the existing auditable Verified qualification record; it does not overwrite historical rows. Eligibility still uses the unchanged facility policy, including whether verified credentials are required. A photo, active record, active account or uploaded document is never itself proof of qualification. Same-expiry approval history now chooses the latest reviewed record for display; both the employee portal and profile distinguish Verified/current from historical Recorded rows, without altering assignment eligibility or ranking.

## Portrait processing and privacy

- JPEG, PNG and still WebP; maximum 5 MB, 32–8192 pixels per side and 16 megapixels. Both encoded limits and decoded content are checked. Corrupt data, SVG/executable disguises, unsupported/animated formats and invalid crops are refused.
- Sharp **0.35.5** decodes, normalizes orientation, crops/repositions/zooms and re-encodes metadata-free **384 × 384 WebP** portraits plus **64 × 64 WebP** thumbnails. Original portrait uploads and EXIF are not retained. Two concurrent image processors bound decoding work.
- Click-to-select, drag/drop, immediate circular crop preview, pointer repositioning, keyboard-accessible position/zoom sliders, replace/remove and initials fallback. Unconfirmed crops must be used or cancelled before continuing/saving.
- Images are private SQLite BLOBs behind authenticated opaque-ID URLs, not public static files or paths containing names. Existing authorized operational/supervisor roles may see staff portraits; employees can retrieve only their own. Ownership/role checks guard mutations, CSRF applies and stale profile versions refuse overwrites. Responses are no-store/nosniff with fixed image content type.
- Replacement, removal and draft discard clean up unreferenced current image rows in the same transaction. Older full backups retain their historical copies and remain private; deletion from the current database is not erasure from every snapshot.
- Qualification evidence uses the existing private request/file conventions. It is separate from portrait processing and retains the submitted evidence document for authorized review. No facial recognition, biometric matching, outside image service or appearance-based ranking is introduced.

The reusable `AquaEmployees.avatar()` supplies portraits/initials in compact roster and staff rows, profile headers, linked account/employee home, manager/employee shift details, schedule agenda and recommendation candidates. Thumbnail URLs are lazy-loaded. Portrait authorization and draft lists project SQL metadata; thumbnail requests fetch only the thumbnail BLOB, not full images or draft evidence. Portrait changes update existing avatar elements in place rather than refreshing away unrelated forms. Narrow calendar blocks and native selectors remain compact; they do not acquire large photos. Recommendation scoring and eligibility code are unchanged.

## Storage and compatibility

Four additive tables are created if absent:

| Table | Purpose |
| --- | --- |
| `employee_profiles` | Staff-linked portrait/structured profile metadata and edit version |
| `employee_drafts` | Supervisor-only incomplete three-step setup, evidence and progress |
| `employee_images` | Re-encoded portrait and thumbnail BLOBs |
| `employee_creations` | Idempotent final-creation receipts |

Canonical existing staff records/accounts/qualifications/schedules are not migrated or regenerated. New employee creation and optional availability/Recorded qualifications, evidence requests, portrait references and receipt are atomic. Profile changes retain existing notes and record history. Inactive status uses existing session revocation semantics. Version/revision checks prevent stale saves.

Full SQLite snapshots include and validate the new tables/references; old snapshots without them remain compatible. Recovery restores drafts and portraits into a new directory, preserves accounts/records and revokes restored sessions through the existing recovery mechanism. Operational JSON intentionally does not contain the private employee profile/draft/portrait tables; labels/guides direct complete recovery to full SQLite snapshots.

Install the declared dependency with `npm install`, or use `pnpm install --frozen-lockfile` for the included lockfile. There is no build step, external service or new environment-variable requirement. A missing decoder gives a useful install error rather than accepting an unprocessed upload.

## Verification

**161 automated tests pass**, including four new employee/image/qualification tests; all **14 Edge browser suites pass**. The final employee suite and targeted existing portal/polish suites were rerun after UX refinements. The **2,001-record** responsive/search/CSV/restart/full-recovery smoke passes. A separate **500-portrait** synthetic roster metadata/thumbnail read completed in **8 ms** in the final automated run; this is a local measurement, not a production latency guarantee. Tests use fresh fictional workspaces, not operational data. Eighty-four current runtime/test/tool JavaScript files pass syntax checks; launcher parsing and Git whitespace are checked separately.

| Requested acceptance gate | Executed evidence |
| --- | --- |
| 1. Creation with/without photo | Employee API and browser flows; canonical record saved, no account automatically created |
| 2. Photo validation | All three formats, corrupt/disguised content, malformed encoding, oversized bytes/dimensions/crop; bounded WebP output |
| 3. Crop, replacement, deletion | Pixel-color crop assertions; EXIF-rotated input; pointer/sliders, replace/remove; old image URL refused and initials restored |
| 4. Unauthorized photo access | Anonymous refusal, another employee's 404, protected draft portrait, own-only access |
| 5. Self-service permissions | Permitted own email/photo edits; role/name/status edits and another employee's record refused |
| 6. Duplicates | Case/space-normalized lookup, warning/Inspect browser flow, explicit separate-record confirmation, concurrent/repeated creation returns one identity |
| 7. Draft save/resume | Incomplete fields, reload/restart and full draft/photo snapshot recovery |
| 8. Draft staffing exclusion | Staff count unchanged before creation; no draft in canonical staff/qualifications/shifts; existing coverage/assignment tests retained |
| 9. Qualification verification | Forged Verified field rejected; new rows Recorded, strict eligibility rejects unverified; employee approval refused, supervisor decision creates Verified through existing workflow |
| 10. Existing editing | Profile save/version conflicts plus original advanced notes/edit regressions |
| 11. Roster | Portrait screenshot and original compact three-column/dashboard regression checks |
| 12. Scheduling | Existing conflicts/publication/calendar suites; actual saved-shift detail portrait, unchanged assignments at creation |
| 13. Recommendations | Existing ranking/exclusion/offer/accept/approve suite and candidate portrait rendering; engine unchanged |
| 14. Employee portal | Existing private portal suite; own profile, account/home avatar refresh and removal |
| 15. Responsive/accessibility | 1440/768/390 browser layouts, initial field focus, native dialog dismissal, labeled controls, inline errors, pointer and keyboard crop controls |
| 16. Compatibility | Existing employee/certification/availability/shift arrays retained; legacy model/API/browser suites pass |
| 17. Recovery/persistence | Server restart, full draft/profile/portrait/receipt recovery into new storage; existing large-workspace account/session recovery smoke |

The basic no-photo browser flow took **under one second** in the recorded final automated run. This demonstrates a short form path; it is not a human usability study or a typing-time guarantee. The UI requires only three basic fields before optional setup/review.

Session termination while a private draft is open is browser-tested: draft/evidence strings, profile data, duplicate matches and portrait metadata clear immediately.

Tests exposed and fixed a long-input regular-expression stack overflow in initial base64 validation, a focus lock that was too broad for ordinary field changes, and stale avatar rendering after removal. Regression tests also explicitly open the retained advanced editor before testing its old notes workflow; they do not bypass its functionality.

## Actual fictional screenshots

- [Add Employee — Basics] (generated review artifact retained privately)
- [Add Employee — Qualifications] (generated review artifact retained privately)
- [Add Employee — Review] (generated review artifact retained privately)
- [Employee Profile] (generated review artifact retained privately)
- [Original Staff Roster with portraits] (generated review artifact retained privately)
- [Mobile employee creation] (generated review artifact retained privately)
- [Employee self-service crop editor] (generated review artifact retained privately)

Portraits are explicitly fictional, code-drawn illustrations generated inside the isolated browser fixture. No real employee photo, user-added retained demo record or private upload appears in captures.

## Files modified

New: `backend/employees.js`, `backend/portraits.js`, `frontend/employees.js`, `frontend/employees.css`, `tests/employees.test.js`, `tests/browser-employees.cjs`, `pnpm-lock.yaml`, this report and seven fictional captures.

Integration: `backend/app.js`, `backend/search.js` (Add Employee alias), `server.js`, `frontend/index.html`, `script.js`, `model.js` (current qualification display tie-break), `portal.js`, `ux.js`, `schedule.js`, `employee-calendar.js`, `recommendations.js`, `tools/storage.cjs`, `package.json`, `Start-AquaOps.ps1`; existing browser/launcher/scale tests now recognize the drawer and explicitly open retained advanced editing when appropriate. Guides, README, master roadmap, progress and release readiness are updated. Older fictional regression captures refreshed by their suites are retained. The unrelated pre-existing `main.py` edit is excluded from commits.

## Limitations and remaining recommendations

- Local single-facility-per-database application. Independent production security, privacy, accessibility and facility-procedure review is still required. Passing tests are not a regulatory or staffing-safety certification.
- No invitation/email service is implemented or triggered. Account creation/linking remains administrator-only in existing Settings.
- Photos are optional. Stored portraits do not establish identity, attendance, qualifications or eligibility. Existing facility verification policy remains authoritative.
- No automated duplicate merging; work email is a probable duplicate signal, not a verified identity. Empty emails remain allowed; no name-only identity inference.
- Full SQLite backups are required for complete private employee recovery. Follow facility retention rules for old snapshots and credential evidence; current photo removal does not erase backups.
- Database files and backups are not encrypted by this feature; restrict filesystem access and apply facility retention policy. Responsive Edge testing does not replace physical-device, cross-browser or independent accessibility review.
- No standalone production-grade upload malware service or independent image-decoder security audit is claimed. Maintain the pinned dependency/lockfile and review updates before any public deployment.
- Existing workstation-local scheduling/timezone limitations and previously documented production prerequisites remain. This scoped work does not alter them.

Launch the retained facility with `Start-AquaOps.cmd`, or the isolated fictional demo with `Start-AquaOpsDemo.cmd`, after installing dependencies. Restart only an identity-verified older local preview; never reset its database to load this release.

## Final data-preservation and launch verification

After the guarded preview restart, all **20 pre-existing non-transient table hashes** match their original verified snapshots in each actual/normal-demo/presentation workspace. Sessions and notification detection timestamps are excluded. The only added tables are the four empty employee tables; no retained employee/profile/photo is seeded or rewritten. Revisions remain **0 / 5 / 3**, with **0 / 125 / 122** operational records. Fresh full snapshots pass verification after migration. The three previews report protocol **16** with their original distinct data-location fingerprints.

The original `main.py` edit still matches its protected copy exactly. Existing Git history, private backups and both previously delivered sanitized ZIP snapshots remain unchanged. New visual tests use separate fictional generations; retained data is never exported into screenshots. A final private full-history bundle is verified after the local release commit.
