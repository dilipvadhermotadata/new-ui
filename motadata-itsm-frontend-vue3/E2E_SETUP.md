# E2E Test Setup

How to point Playwright at a server, log in, and run the suite.

> Detailed reference: [e2e/README.md](e2e/README.md). This file is the quick-start.

---

## 1. Configure (one of three ways)

### Option A — edit `.env.e2e` directly (simplest)

```bash
cp .env.e2e.example .env.e2e
# open .env.e2e in your editor and change these three values:
#   E2E_BASE_URL=http://172.16.13.40
#   E2E_USERNAME=your_user
#   E2E_PASSWORD=your_password
```

Rules:
- Include the scheme (`http://` or `https://`)
- No trailing slash on the URL
- No quotes, no spaces around `=`

### Option B — interactive script

```bash
npm run test:e2e:setup
```

Prompts for URL / username / password (password silent), writes `.env.e2e`, clears any stale stored session, optionally verifies login.

### Option C — inline env vars (one-off, no file edits)

```bash
E2E_BASE_URL=http://172.16.13.40 \
E2E_USERNAME=your_user \
E2E_PASSWORD=your_password \
  npm run test:e2e
```

Inline vars win over `.env.e2e` for that single invocation. Useful when bouncing between hosts.

---

## 2. About `e2e/.auth/user.json`

You **do not create or edit this file**. Playwright auto-generates it on every `auth-setup` run by:
1. Opening `<E2E_BASE_URL>/login`
2. Typing your `E2E_USERNAME` / `E2E_PASSWORD`
3. Saving the resulting cookies + localStorage to `e2e/.auth/user.json`

Every other authenticated test reuses that saved session, so login only runs once per test invocation.

**Caveat**: the saved session is bound to whichever URL you logged in to last. If you change `E2E_BASE_URL` later, **delete the directory** before running tests, otherwise authenticated specs replay an old-host session:

```bash
rm -rf e2e/.auth
```

The `npm run test:e2e:setup` script does this for you automatically.

---

## 3. Run

```bash
npm run test:e2e:check     # headed — verifies .env.e2e is correct
npm run test:e2e           # full suite
npm run test:e2e:ui        # Playwright UI mode
npm run test:e2e:headed    # watch the browser
npm run test:e2e:report    # open HTML report from last run
```

Filter to a single module or spec by passing extra args after `--`:

```bash
# one module
npm run test:e2e -- src/modules/packages/e2e/

# one spec
npm run test:e2e -- e2e/ticket/ticket-smoke.spec.js

# filter by title
npm run test:e2e -- -g "create request"
```

---

## 4. Verify what URL Playwright will hit

```bash
node -e "process.loadEnvFile('.env.e2e'); console.log(process.env.E2E_BASE_URL || 'http://localhost:3001')"
```

Prints the exact URL the next test run will use. Handy when you're not sure whether `.env.e2e` saved correctly.

---

## 5. Troubleshooting

| Symptom                                          | Fix                                                          |
| ------------------------------------------------ | ------------------------------------------------------------ |
| Tests open the *old* URL after editing `.env.e2e` | `rm -rf e2e/.auth` and rerun.                               |
| `ECONNREFUSED 127.0.0.1:3001`                    | `E2E_BASE_URL` not set and local dev server isn't running.   |
| Stays on `/login`, no error                       | Wrong creds in `.env.e2e`. Confirm with `npm run test:e2e:check`. |
| `ERR_CERT_AUTHORITY_INVALID`                     | Self-signed HTTPS — switch to http or enable `ignoreHTTPSErrors` in [playwright.config.js](playwright.config.js). |
| `Browser is not installed`                       | `npx playwright install`.                                   |

---

## 6. Project map (`playwright.config.js`)

| Project        | Tests it runs                                              | Auth required  |
| -------------- | ---------------------------------------------------------- | -------------- |
| `auth-setup`   | `e2e/auth.setup.js` — login + saves storage state.         | n/a            |
| `guest`        | login/signup/forgot-password/access-control specs.         | none           |
| `authenticated`| Most app specs (tickets, tasks, packages, my-*, etc.).     | reuses setup   |
| `chromium`     | `e2e/health-check.spec.js`, `e2e/example.spec.js`.         | none           |
| `task`         | `e2e/task/*.spec.js` — per-task QA recordings (video on).  | reuses setup   |

Run only one project:

```bash
npm run test:e2e -- --project=authenticated
```

---

## 7. File layout

```
playwright.config.js          # baseURL, projects, env loading
.env.e2e                      # YOUR credentials  (gitignored)
.env.e2e.example              # template          (committed)
e2e/
  auth.setup.js               # login routine — runs before authenticated tests
  .auth/user.json             # auto-generated session  (gitignored)
  helpers/
    login.js                  # loginViaUI() helper used by auth.setup.js
    constants.js              # selectors + credential fallbacks
  ticket/, task/, ...         # specs grouped by domain
```
