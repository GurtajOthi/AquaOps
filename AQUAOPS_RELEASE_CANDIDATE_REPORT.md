# AquaOps release candidate 0.4.0-rc.2

November 5, 2026. Source checkpoint `75465d26baf4feebcbef51ea2638982817cc06aa`. This release targets presenter-led local demonstrations using fictional records. Feature freeze is in effect. Changes are limited to demo safety, observed usability defects, package verification and presentation materials.

## Checkpoint and package

The source checkpoint contains the runtime, tests, dependency lock and presentation materials. This report and final screenshots are companion evidence committed after verification. The local review archive is `AquaOps-0.4.0-rc.2-demo-review.zip` with SHA-256 `96ce65a7f1c36f5a7f8ad4d7dbdf556e7663fa508722b39537577d82197d31da`. Its ZIP comment records the source commit.

The archive contains 163 allowlisted files from that commit, including two static prototype fixtures required by the visual regression and three fictional README images. It excludes working-tree edits, Git history, dependencies, workspace databases, environment files, setup tokens, attachments, private backups and logs. ZIP integrity, commit identity and secret patterns were checked. The source and tests contain synthetic passwords for repeatable fictional fixtures. Sample contacts use reserved example domains. The initial prototype files are static reference material. The visual regression strips their script tags. Older report links to repository-only evidence require the full checkout.

## Inventory and issue triage

The three-column manager dashboard retains Staff Roster, Maintenance Schedule and the blue Pool Status panel. The verified inventory includes staff profiles, photos and qualifications, recurring scheduling, availability, coverage recommendations and approvals, chemistry history and CSV, inspection drafts and evidence, maintenance and equipment history, Intelligence, alerts, reports, inventory, protected documents/incidents, guided setup, role administration and the private employee portal.

| Severity | Finding | Disposition |
|---|---|---|
| Critical | Exposure of facility records, loss of retained records, or inability to start the isolated demo | Isolation, launcher and preservation gates exercised. See the evidence below. |
| High | Demo login or logout could replace the facility cookie because localhost ports share a cookie namespace | Fictional instances use workspace-specific cookie names. The facility cookie is retained. Shared-cookie-jar regression verifies each instance authenticates and revokes only its own session. Previously signed-in demo users sign in again after the update. |
| High | Launch readiness checked app/protocol/path without explicitly requiring fictional mode | The demo launcher requires the server's fictional flag before opening it. Generation resolution checks protected paths. Each initialization uses its own temporary manifest. |
| High | Early archives omitted the original HTML/CSS reference required by the core browser suite | Included the two tracked fixtures and rebuilt the archive. The corrected package passes the core suite. |
| Medium | Desktop success toast obscured dashboard controls. Mobile status feedback also needed clear space. | Success status now stays in normal document flow with its existing dismissal and announcement behavior. |
| Medium | Employee duties heading said “today” while including overdue work | The heading and empty state identify due or overdue work. |
| Low | Cosmetic redesign and speculative workflow enhancements | Deferred for interview evidence. |

## Demo and regression evidence

Verification ran on Windows x64, Node 24.22.1, Playwright 1.62.1 and Edge 156.0.4314.58. The Node workstation zone was America/Toronto. The extracted candidate used the installed pinned Sharp 0.35.5 dependency and the local Playwright runtime. The ZIP contains its lockfile for installation. The tests generated fresh fictional workspaces inside the scratch extraction.

The **corrected, extracted ZIP** passed **194 automated tests and all 23 browser suites** with zero failures. The scale suite passed desktop/mobile navigation, search, restart persistence and full recovery of **2,001 records**. Tests ran with `node --test tests/*.test.js`, the exact `package.json` browser command list, and `node tests/scale.cjs`. The archive was checked after testing. Its runtime sources match the extracted files byte for byte.

The integrated manager and headguard rehearsal exercised actual browser navigation in one fresh fixture. Manager sign-in led through the dashboard, command search to Heater, Intelligence evidence, staff qualifications, schedule and coverage. The manager sent an offer. The employee reviewed the next shift, duties, certifications and availability, responded in Requests, then reviewed the approved schedule. The test checked that acceptance leaves the schedule unchanged until approval and that the approved assignment and audit record persist. Manager and employee used separate contexts. Administrator access and account restrictions were covered by the full browser list.

The facility operations journey reviewed and recorded fictional chemistry, submitted a failed inspection, attached evidence, opened its single corrective task, linked and assigned maintenance, reviewed equipment history, completed work with evidence and exercised supervisor review. A separate equipment test used the employee's mobile task flow and confirmed equipment status changes only after the explicit equipment check. The chemistry follow-up check retained the abnormal source measurement after work acceptance.

The Windows demo launcher was tested for cold start, restart and reset from the RC2 preflight extraction. All runtime, launcher and dependency files match the corrected ZIP byte for byte. The launcher check used its NoBrowser flag. Edge navigation was exercised separately. Port 8001 reported fictional mode and the package's isolated data identity. Restart kept the generation. Reset selected a fresh generation and retained the old database. The retained ordinary demo was restored on its original data identity. The presentation preview was refreshed using its existing generation. The first shell capture waited on an inherited handle. File-backed output resolved the verification issue. The extra integrated rehearsal initially selected an ambiguous disclosure and then asserted before an employee view finished loading. Using the named evidence disclosure and an explicit readiness check resolved both harness failures.

A supplemental Edge check held independent synthetic facility, ordinary demo and presentation sessions in one browser context. Login and logout left the other sessions usable. Restart retained the ordinary demo session. The harness initially expected HTTP 201 from setup and passed after using the established HTTP 200 response.

The automated demo cases verify real/demo import rejection, restricted manager and employee access, generation isolation, shared-host login/logout, and fictional classification after full recovery. A read-only comparison matched all 25 original non-transient tables in each of the three retained workspaces against the earlier verified snapshots. Both pre-existing edited files matched their starting hashes. Recovery testing used separate directories and revoked restored sessions.

## Current screenshots

Current images were generated by browser suites using newly seeded fictional fixtures. The legacy README images in the ZIP are illustrative and predate this checkpoint.

| View | Evidence |
|---|---|
| Manager dashboard and blue Pool Status | [Desktop dashboard] (generated review artifact retained privately) |
| Manager responsive layout | [Mobile dashboard] (generated review artifact retained privately) |
| Coverage gap and ranked candidates | [Recommendations] (generated review artifact retained privately) |
| Employee next shift and duties | [Employee mobile] (generated review artifact retained privately) |
| Chemistry history and review | [Chemistry history] (generated review artifact retained privately) |
| Equipment history and work acceptance context | [Equipment timeline] (generated review artifact retained privately) |
| Evidence-backed operational finding | [Intelligence] (generated review artifact retained privately) |

Visual checks included label readability, mobile width, dialog navigation and focus, visible source context, and success feedback placement. The desktop toast overlap was found in the first candidate's captures and corrected in RC2.

## Security and readiness boundaries

| Area and severity | Local fictional demo | Externally accessible fictional demo | Real-data pilot | Production |
|---|---|---|---|---|
| Authentication, transport and hosting, high | Verified with loopback, fictional accounts and scoped sessions | Blocked pending a hosting design, protected transport, separate credentials and independent access review | Same gate plus account policy and operational controls | Same gates plus monitoring and incident response |
| Private employees and protected attachments, high | Verified role scoping with fictional records and sample evidence | Blocked by hosting gate. Use only a separately generated fictional workspace in any approved design | Blocked pending retention, access, privacy and file security review | Requires assessed controls and ongoing review |
| Backup and recovery, high | Verified separate restore and session revocation | Requires approved host backup and recovery plan | Requires protected off-device backups and a facility restore drill | Requires monitored backups and periodic drills |
| Facility timezone and DST, high for operational scheduling | Toronto fixture and existing DST checks exercised | Keep fictional examples within a reviewed demonstration scenario | Review migration and policy before relying on civil times across zones or DST edges | Requires documented timezone rules and verified migration |
| Accessibility and usability, medium | Keyboard and responsive regression exercised | Requires review of the intended audience and delivery environment | Independent accessibility and real-device workflow review required | Maintain reviewed accessibility practices and regression coverage |
| Facility thresholds, inspections and operating policy, high | Fictional thresholds and procedures are clearly labeled | Use fictional scenarios under the hosting gate | Requires facility-approved operating and escalation policies | Requires ongoing facility policy review |

Current limits include one facility per database, existing workstation assumptions for offsetless historical times, facility-wide base chemistry ranges, and human verification of qualifications and operational decisions. The server uses loopback HTTP. Distinct demo cookies prevent application session collisions across workspaces. Browser cookie transport still follows host scoping. Separate browser profiles support parallel manager and employee logins within one demo. File checks and access rules require separate malware/content and privacy assessment before handling real uploads.

External public hosting cannot be recommended for this candidate. The shared fictional credentials and local architecture are intended for a presenter-controlled computer. Automated tests provide regression evidence. Independent security, privacy, accessibility and facility-policy assessments remain prerequisites for broader use.

## Safe demonstration and feedback

Extract the review ZIP into a separate folder. Install Node 24.14 or newer in the 24.x line and the pinned dependencies with `pnpm install --frozen-lockfile`. Open `Start-AquaOpsDemo.cmd` on Windows for the ordinary fictional demo on port 8001, or `Start-AquaOpsPresentation.cmd` for the presentation workspace on port 8002. The launcher prints the fictional account information. Use a fresh isolated presentation generation for outreach. If a retained preview occupies the same port, close only the intended preview identified by its launcher before starting the extracted copy. Confirm the yellow Demo Mode banner before using the workspace.

The [five-minute script](AQUAOPS_DEMONSTRATION_SCRIPT.md) covers the product's purpose, replacement approval, pool operations, maintenance, Intelligence/reporting and employee experience. Five minutes is the presenter pacing target. The [one-page feature summary](AQUAOPS_PRODUCT_OVERVIEW.md) provides the concise overview and current limits.

Offer the [optional questionnaire](AQUAOPS_EARLY_FEEDBACK_QUESTIONNAIRE.md) after a demo. Record de-identified observations in the [feedback backlog](AQUAOPS_FEEDBACK_BACKLOG.md). After interviews, reproduce bugs with fictional records, identify repeated points of confusion, and rank observed impact before making scope decisions. Keep suggestions unvalidated until the underlying workflow need is confirmed. Any hosted demo or real-data pilot requires separate approval and the relevant readiness gates above.
