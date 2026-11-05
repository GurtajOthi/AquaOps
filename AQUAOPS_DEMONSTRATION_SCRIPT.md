# Five-minute AquaOps demonstration

Start **Start-AquaOpsPresentation.cmd** and open http://127.0.0.1:8002. Confirm the yellow **Demo Mode** banner and the fictional Harbour Aquatic Centre name. The ordinary demo launcher, **Start-AquaOpsDemo.cmd**, opens http://127.0.0.1:8001 and keeps its own fictional workspace.

Sign in as `demo.manager` using the fictional password printed by the launcher. Use a separate browser profile or private window for the employee on the same demo. Tabs within one profile share that demo's login. Candidate cards identify the matching employee account. `demo.employee` has the seeded headguard duties and authorized chemistry and inspection actions. `demo.admin` is available for setup and account administration demonstrations.

| Time | Show | What to say |
|---|---|---|
| 0:00–0:45 | Three-column dashboard and Global Command Search | AquaOps brings staffing, work, and pool records into one facility workspace. Search for Alex Morgan or Heater. |
| 0:45–1:45 | Schedule → Demo Coverage Drill → recommendations | Open the unfilled slot three days after the fixture was generated. Show eligibility reasons, select an eligible candidate, and send a fictional in-app offer. |
| 1:45–2:30 | Employee Requests → Accept Offer, then manager approval | Show the approval step and saved schedule. Employee acceptance leaves the shift pending supervisor approval. |
| 2:30–3:15 | Pool Operations and Inspections | Review the flagged fictional reading, its measured and saved times, and the failed opening check with linked corrective work. |
| 3:15–4:05 | Task details → Heater history | Open the progress evidence and explain the separate supervisor decisions for work acceptance and equipment status. |
| 4:05–5:00 | Intelligence, Reports, and employee portal | Open supporting evidence on an insight. Show a report filter or CSV action, then the employee's schedule, duties, qualifications, and availability. |

Use the seeded history for the five-minute path. For a hands-on session, enter fictional observations and a sample text attachment in a fresh presentation generation. The demo ranges and records are training examples. Facility safety decisions require approved procedures and authorized judgment.

## Rehearsal and replay

The fixture uses relative dates. Rehearse before a session and refresh the presentation if its drill has passed or been approved. Stop only the presentation process identified by its launcher. Then run:

```powershell
.\Start-AquaOpsPresentation.cmd -Reset
```

Reset switches to a new fictional generation and keeps the earlier generation on disk. The launcher refuses a reset while the selected preview is responding. A normal restart reuses the current generation. Use the [release readiness notes](AQUAOPS_RELEASE_READINESS.md) for setup, recovery and hosting limits. Invite participants to complete the [optional questionnaire](AQUAOPS_EARLY_FEEDBACK_QUESTIONNAIRE.md) after the session.
