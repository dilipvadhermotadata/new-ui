# E2E Dashboard (Phase 1 MVP)

A zero-dependency, **local** web control panel for running this repo's Playwright
E2E tests against any live server — without hand-editing `.env.e2e`.

## Run

```bash
npm run e2e:dashboard
# → http://127.0.0.1:4599
```

(Or `node tools/e2e-dashboard/server.js`. Override the port with `E2E_DASHBOARD_PORT`.)

## What it does

1. **Pick a repo** — from `repos.json` (one entry today; add more to get a dropdown).
2. **Set the target** — live server URL + username + password → writes the repo's
   gitignored `.env.e2e` and clears stale `e2e/.auth/`.
3. **Verify login** — runs the `auth-setup` project against that server (~10s).
4. **Browse & run tests** — grouped **module → file → test** (driven by
   `playwright test --list`, so it shows exactly what Playwright will run).
   Instead of checkboxes, every level has a **▶ play icon**:
   - ▶ on a **module** runs all its files,
   - ▶ on a **file** runs that file,
   - ▶ on a **single test** runs just that test (`file:line`),
   - **▶ Run all** (top of the Tests card) runs everything.
5. **Run** — selected files or all, with two explicit modes:
   - **🖥 Show browser** — `--headed`; the Chromium window opens so you watch the
     run live (local machine only — a display-less server can't show it).
     Equivalent to `npx playwright test <path> --headed --workers=1`.
   - **⚡ Headless** — no window; fastest, the default.

   Workers default to **3** (remote QA servers saturate at the default 8). The
   **Selected — will run N file(s)** panel shows exactly which files run (as
   chips), and turns into **▶ Running …** during the run. Logs stream live.

   **Sandbox (Phase 3):** choose where the run executes —
   - **💻 Local** — `npx playwright test` on the host (default).
   - **📦 Docker** — runs inside the official Playwright image matching the
     repo's `@playwright/test` version (e.g. `mcr.microsoft.com/playwright:v1.59.1-jammy`),
     with the repo bind-mounted at `/work`, `--network host` (to reach the target
     server), `--user $uid:$gid` (no root-owned artifacts), and **headless only**
     (a container has no display). The generated `playwright-report` lands back on
     the host, so **Open report** still works. **Stop** issues `docker kill`.

   The Docker option is **auto-disabled** when no Docker daemon is detected
   (`GET /api/env`). Inspect the exact command either backend will run via
   `GET /api/run/preview?…&sandbox=docker` before executing.

   **Live results (right panel):** as the run streams, every in-scope test shows
   a colored status dot — ○ pending · 🟡 running · 🟢 passed · 🔴 failed · ⚪ skipped
   — grouped by file, with a progress bar and ✓/✘/○ counts. Results are parsed
   live from the Playwright `list` reporter and matched back to each test by
   `file:line`. The console log is below (collapsible).

   **📺 Live view (real-time):** a third run mode that shows a *live video feed
   of the test browser inside the dashboard*. It forces **local + headless + 1
   worker**, runs Chromium with a CDP debug port, and the server `connectOverCDP`s
   to the test's own browser and `Page.startScreencast`s — streaming JPEG frames
   over SSE (`/api/run/screen`) into an `<img>`. The view follows the active page
   as tests navigate — and a **reconnect loop** re-attaches when Playwright
   relaunches the browser between projects (e.g. auth-setup → authenticated).
   Stopping a run detaches CDP, force-kills after 4s if needed, and deletes the
   temp `.e2e-dash-live.config.mjs`. The fixed debug port is cleared of any
   leftover browser before each live run (a stale browser there would otherwise
   freeze the feed on the login page). (Single run at a time; adds overhead — for
   routine runs use Headless.)

   **Watch the browser (traces):** runs use `--trace on`, so every test records
   a full trace — **browser screenshots at every step**, DOM snapshots, network,
   and console. Click **🎞 Report & Traces** to open the Playwright HTML report
   *embedded in the dashboard*; click a test's **View Trace** to open the Trace
   Viewer (also embedded) and step through exactly what the browser did. Tracing
   adds run time + disk. (For real-time viewing instead of post-run trace, use
   📺 Live view — see above.)

   **Run lifecycle** is decoupled from the stream: starting a run is a `POST
   /api/run` (returns a `runId`); the live feed is a separate `GET
   /api/run/stream` (SSE) that **replays the buffered output and re-attaches**
   on reconnect. A dropped/reconnected browser therefore never restarts or
   collides with a run — a second start while one is active returns a clean
   `409`, surfaced in the UI as "a run is already in progress".
6. **Stop** — terminates the run; the summary shows **■ Stopped by user**
   (distinct from PASSED / FAILED).
7. **Open report** — serves the generated Playwright HTML report.

## Managing repos (Phase 2)

Use **Manage repos ⚙** in the UI (next to the dropdown) to add/remove repos —
no hand-editing needed:

- **Add** — enter a display name + absolute path. **Check path** validates it
  first (must be a directory with a `playwright.config.{js,ts,mjs,cjs}` and
  `@playwright/test` installed). An auto-generated id is derived from the name.
- **Remove (✕)** — unregisters the repo from `repos.json`. The repo on disk is
  **not** touched.
- Invalid repos show a ⚠ badge with the reason; selecting one disables Run until
  fixed (e.g. you still need to `npm install` in that repo).

Additions persist to `repos.json`, so you can still edit that file directly:

```json
{ "repos": [
  { "id": "frontend-vue3", "name": "ITSM Frontend", "path": "/abs/path/to/repo" }
] }
```

Each repo needs its own `playwright.config` and `@playwright/test` installed.

### Repo API (used by the UI)

| Endpoint | Purpose |
|---|---|
| `GET /api/repos` | list repos, each with `valid` + `reasons` |
| `GET /api/repos/validate?path=…` | pre-add validation of a path |
| `POST /api/repos` `{name, path}` | register a repo |
| `DELETE /api/repos?id=…` | unregister a repo |

## ⚠️ Phase 1 security model — do NOT host this as-is

This MVP assumes **localhost, single trusted user**:

- Binds to `127.0.0.1` only.
- Writes the target password to the repo's gitignored `.env.e2e` (same as
  `scripts/e2e-setup.sh`). Fine locally; **not** for a shared host.
- Only runs repos listed in `repos.json` — never an arbitrary path.

### Before giving this to QA "live" (future phases)

- **Auth + HTTPS** in front of the dashboard.
- **In-memory secret injection** — pass target creds as env to the child process,
  never write them to disk. (Note: the repo's `playwright.config.js` currently
  prefers `.env.e2e` / `.env.e2e.example` over `process.env`, so env injection
  needs that precedence relaxed first.)
- **Sandbox every run** — the 📦 Docker backend (Phase 3) exists but is
  **opt-in**, not enforced; `playwright.config.js` and spec files are arbitrary
  JS, so a hosted deployment should *require* Docker (and lock down the
  container: drop caps, restrict egress to the target server, no host secrets).
- **Job queue** for concurrent QA users (this MVP allows one run at a time).
- **Remote browser view** — a server has no display, so `headed` won't work;
  use the served HTML report / trace / video, or a CDP screencast stream.
