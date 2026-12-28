# Running a public demo

AquaOps normally runs on your own computer and answers only on `127.0.0.1` or `localhost`. A hosted copy exists so a recruiter or a facility can open a link and click through the product. That copy is the fictional demo, never a real facility workspace.

## What the hosted demo is

- The same application, seeded with the fictional records from `tools/demo.cjs` (staff named Alex Morgan and Jordan Patel, a fictional Harbour Aquatic Centre, demo chemistry readings and inspections).
- Sign-in accounts `demo.admin`, `demo.manager`, `demo.employee` and `demo.employee2` through `demo.employee12`, with the password in `tools/demo.cjs`.
- Public and writable by anyone who has the link, which is why it holds only invented data. Changes visitors make are throwaway.
- No email, no external AI provider, no Teams connection, and no payroll export. Nothing leaves the container.

## How it runs

`node tools/demo.cjs serve` seeds a demo generation if one does not exist, then listens on `PORT` (default 8001) and `HOST` (default `0.0.0.0`). The `Dockerfile` in this repository builds that server on Node 24.

Two settings decide who can reach it:

| Variable | Effect |
| --- | --- |
| `AQUAOPS_PUBLIC_HOST` | Comma-separated hostnames this server answers to. Without it, every request whose `Host` is not loopback gets `403`. |
| `HOST` | Address to bind. `127.0.0.1` by default; a container sets `0.0.0.0`. |

Requests must also come from their own origin: a state-changing call whose `Origin` names a different host is refused, and the check compares the origin's host and protocol with the request's `Host`, so it works the same behind a TLS proxy.

## Deploy on Render, free plan

1. Create a Render account and choose **New → Web Service**.
2. Point it at this public repository, branch `main`, runtime **Docker**. Render reads the `Dockerfile`; the free instance type is enough.
3. Add the environment variable `AQUAOPS_PUBLIC_HOST` with the hostname Render assigns, for example `aquaops-demo.onrender.com`.
4. Deploy, then open the URL and sign in as `demo.manager` to confirm the demo banner appears and the schedule loads.

## The demo entry button

In demo mode the sign-in screen offers a single **Open the fictional demo** button. It posts to `/api/demo-entry`, which signs the visitor in as `demo.manager` without a password. The endpoint refuses any workspace that is not in demo mode, and it only succeeds when the `demo.manager` account exists, so a real facility workspace can never be opened this way. The button is not rendered outside demo mode.

## Keeping the instance awake

`.github/workflows/keep-demo-awake.yml` requests the landing page every ten minutes and retries for up to ninety seconds per attempt, which keeps the free instance from sleeping through the day. It can also be run by hand from the Actions tab. Scheduled workflows are best effort, so treat a cold start as possible rather than impossible.

## Caching in front of the app

Render serves the demo through its own edge cache. Application files are sent with `Cache-Control: no-store, no-cache, must-revalidate, max-age=0`, plus `CDN-Cache-Control: no-store` and `Surrogate-Control: no-store`, so neither the browser nor the CDN keeps a build from before a deploy. Each file also carries an `ETag` built from its bytes, and a request that already holds the current tag gets `304 Not Modified` instead of the file again.

After a deploy, a cached copy of the old build can still be served until the edge revalidates. To confirm what the running service has, compare the plain and versioned URLs; both must return the same bytes:

```sh
curl -s https://aquaops-demo.onrender.com/schedule.js | wc -c
curl -s 'https://aquaops-demo.onrender.com/schedule.js?v=1' | wc -c
```

## What the free tier costs you

- The service sleeps after about fifteen minutes without traffic, and the next visit waits roughly a minute for it to start.
- The container disk is temporary. A restart or redeploy re-seeds a fresh fictional demo, so anything a visitor entered disappears. That is deliberate here: the demo should not accumulate other people's records.
- No card is required for the free instance type. A paid instance would remove the sleep and keep a disk, and that decision belongs to the owner of the account.

## Local check before deploying

```sh
docker build -t aquaops-demo .
docker run --rm -p 8080:8000 -e PORT=8000 -e AQUAOPS_PUBLIC_HOST=localhost aquaops-demo
```

Open `http://localhost:8080` and confirm the **DEMO MODE** banner. `npm test` includes `tests/deployment.test.js`, which checks that a normal local server still refuses a foreign host, that a named public host is accepted, and that a hosted demo accepts its own https origin while refusing another site's.
