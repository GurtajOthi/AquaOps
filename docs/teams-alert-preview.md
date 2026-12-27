# Microsoft Teams alert preview

AquaOps can preview a generic reminder for an existing supervisor follow-up. It does not connect to Teams, require credentials, send messages, or run a background job. The preview is off unless a supervisor explicitly opts in on that request. No opt-in or delivery setting is saved.

## Preview a card

Managers and administrators can open **Action Required → Preview Teams reminder** and opt in for a one-time preview. The app never connects to Teams, and closing the preview clears that opt-in. The browser scenario (`node tests/browser-teams-preview.cjs`) checks that the preview starts off, stays supervisor-only, and makes no external requests.

For the same preview through the API, use an authenticated manager or administrator session to make a `POST /api/management/teams-alerts/preview` request with `X-AquaOps-Client: 1`, the session's `X-CSRF-Token`, and a JSON body:

```json
{"optedIn":true}
```

The response includes `mode: "preview"`, a `status`, and `message`. The statuses are:

| Status | Meaning |
| --- | --- |
| `disabled` | No opt-in for this request. No message. |
| `no-follow-up` | No eligible supervisor follow-up. No message. |
| `ready` | `message` contains a generic Adaptive Card envelope. Nothing was sent. |

The preview considers warning and critical follow-ups and excludes incident alerts and informational items. One card says that a supervisor follow-up exists. It contains no employee names, facility names, counts, record identifiers, dates, descriptions, or links. Detailed review stays inside AquaOps.

## Test the boundary

Run `node --test tests/teams-preview.test.js`. The simulation accepts an injected fake sender and has no route or network transport. The tests cover opt-in, the static card, excluded alert types, role checks, and simulated acceptance and failure. Acceptance by the fake sender says nothing about Teams compatibility or delivery.

Before any live pilot, verify the current Teams workflow requirements in a test tenant and approve the specific channel, administrators, and data policy. A live connector would also need protected credentials, duplicate suppression, and bounded retry behavior. Do not configure a production workspace from this preview.
