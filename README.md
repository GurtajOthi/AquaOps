# AquaOps

AquaOps is a local web app for the daily work of running an aquatic facility. Supervisors can plan staffing, review coverage gaps, and follow up on inspections, maintenance, and water chemistry. Staff have a separate portal for their shifts, requests, and assigned work.

**Live demo:** https://aquaops-demo.onrender.com - fictional records only, sign in as `demo.manager` with `AquaOps-Demo-2026!`. The free instance sleeps when idle, so the first visit can take about a minute.

**Status:** Local MVP, release candidate `0.4.0-rc.2`. The demo uses fictional data. AquaOps is not a hosted service or a substitute for facility procedures, regulatory review, or supervisor judgment.

[Run the demo](#run-the-fictional-demo) · [What it does](#what-it-does) · [Architecture](#architecture) · [Tests](#tests)

## Run the fictional demo

Requires **Node.js 24.14 or later within 24.x** and a current browser. The commands work on Windows, macOS, and Linux with Git and npm installed. There is no database service, frontend build step, or API key to set up.

```sh
git clone https://github.com/GurtajOthi/AquaOps.git
cd AquaOps
npm exec --yes --package=pnpm@10.34.10 -- pnpm install --frozen-lockfile --ignore-scripts
npm run demo:presentation
```

Open **http://127.0.0.1:8002** and use the demo-only account details printed by the launcher. On Windows, `Start-AquaOpsPresentation.cmd` can start the same walkthrough. The [five-minute demo script](AQUAOPS_DEMONSTRATION_SCRIPT.md) shows how to review a coverage gap, follow up on an inspection, and switch to the employee portal. Use separate browser profiles or a private window for the second role; ordinary tabs share a session.

`npm run demo` starts a separate fictional workspace on **port 8001**. Neither demo copies records from the real facility workspace. Confirm the **Demo Mode** banner before entering any sample data.

## What it does

| Workflow | What you can do |
| --- | --- |
| Staffing and scheduling | Create shifts and recurring drafts, review qualification and coverage gaps, preview rotations and breaks against the saved roster, and publish reviewed schedules. |
| Shift replacements | See which staff are eligible and why, send in-app offers, and approve accepted offers after a fresh eligibility check. |
| Pool operations | Record water chemistry, filter and export reading history, and link a reading to corrective work. |
| Inspections and maintenance | Save inspection drafts, submit completed checklists, attach evidence, and keep supervisor acceptance separate from equipment status verification. |
| Employee portal | Review your own shifts, clock in and out, request time-entry corrections, update availability, respond to offers, and see assigned duties and approved documents. |
| Time entries | Record punches, keep an immutable history of approved corrections, and let a supervisor review pending corrections. No payroll export. |
| Supervisor reminders | Preview the generic Teams reminder a follow-up would carry. The app is not connected to Teams and sends nothing. |
| Reports and administration | Compare defined reporting periods, export CSV, configure facility rules and accounts, and verify or restore full snapshots. |

Shift recommendations are deterministic, not generative AI. An accepted offer does not assign a shift by itself; the supervisor approves it after the server checks eligibility and capacity again. See [how the ranking and approval work](AQUAOPS_SHIFT_RECOMMENDATIONS.md).

### Manager dashboard

[![Fictional manager dashboard with daily guard coverage, overdue work and chemistry status above the two-column workspace](docs/portfolio/manager.png)](docs/portfolio/manager.png)

<details>
<summary>See the mobile employee portal</summary>

<img src="docs/portfolio/employee.png" width="390" alt="Fictional employee portal showing station, shift, checklists and certification reminders">

</details>

The manager view links today’s gaps and tasks to their records. On phones, guards can check their current station, next shift, due checklists and certificate expiries. Both views use fictional data.

## Architecture

```mermaid
flowchart LR
    M[Manager dashboard] --> H[Node HTTP API]
    E[Employee portal] --> H
    H --> A[Server-side authorization]
    A --> W[Operational and employee workflows]
    W --> R[Deterministic eligibility and ranking]
    W --> D[(Local SQLite)]
    D --> B[Verified recovery snapshots]
```

- [`frontend/`](frontend/) contains the HTML, CSS, and JavaScript for the two interfaces.
- [`server.js`](server.js) and [`backend/`](backend/) serve the app and enforce access rules. Employee privacy does not depend on hiding controls in the browser.
- A local SQLite database stores one facility per server. Sharp handles photo processing. See the [technical guide](AQUAOPS_TECHNICAL_GUIDE.md) for storage, roles, and recovery.

### Start an empty local workspace

After installing dependencies above, run `npm start` and open **http://127.0.0.1:8000**. Use the generated token in `data/setup-token.txt` to create the first local administrator. There are no default real-workspace credentials. The server binds to `127.0.0.1` by default; see [`.env.example`](.env.example) for configuration. The app does not load `.env` automatically.

## Tests

```sh
npm test
npm run test:scale
```

`npm test` runs the unit and integration suite, including coverage calculations, schedule publication, access rules, and snapshot recovery. GitHub Actions runs that suite on Linux for pull requests to `main` and pushes to `main`; Windows launcher checks run only on Windows. The scale check is separate.

GitHub Actions runs the Node suite and a focused Chromium smoke suite for narrow-screen chemistry, narrow manager forms, rotation previews, and employee time-entry review. The browser scenarios use fictional records.

The lockfile includes Playwright for development. After the regular dependency install, install Chromium and run the same smoke suite:

```sh
npm exec -- playwright install chromium
npm run test:browser:smoke
```

For the broader browser suite, select the installed browser and run:

```sh
# macOS / Linux
AQUAOPS_BROWSER_CHANNEL=chromium npm run test:browser
```

```powershell
# PowerShell
$env:AQUAOPS_BROWSER_CHANNEL = "chromium"
npm run test:browser
```

If Microsoft Edge is installed, you can instead set `AQUAOPS_BROWSER_CHANNEL` to `msedge` and skip the Chromium install. Browser and integration tests create synthetic fixtures; they are not production or regulatory verification.

## More documentation

- [Product overview](AQUAOPS_PRODUCT_OVERVIEW.md) · [Admin guide](AQUAOPS_ADMIN_GUIDE.md) · [Employee guide](AQUAOPS_EMPLOYEE_GUIDE.md)
- [Recurring schedules and publication](AQUAOPS_RECURRING_SCHEDULING.md) · [Facility Operations report](AQUAOPS_FACILITY_OPERATIONS_EXPERIENCE_REPORT.md)
- [Release candidate report](AQUAOPS_RELEASE_CANDIDATE_REPORT.md) · [Release readiness and limitations](AQUAOPS_RELEASE_READINESS.md) · [Local pilot checklist](AQUAOPS_LOCAL_PILOT_CHECKLIST.md)
- [Roadmap](AQUAOPS_MASTER_ROADMAP.md) · [Development history](AQUAOPS_PROGRESS.md)

Keep real employee and facility data, credentials, uploaded files, and backups out of the repository.
