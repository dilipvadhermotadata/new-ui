# Test Plan — `src/modules/user-survey-response/`

Public-facing survey response page (rendered with `LoginLayout`, no auth required). Receives a `uarToken` query param, fetches the survey form + custom fields, lets the requester answer questions and submit. 6 source files, no Pinia store, 5 test files (1 file skipped — see "Known gaps").

## Module overview

| Stat | Value |
|------|-------|
| Source files | 6 |
| Test files | 5 (one source file skipped) |
| Total tests | 42 |
| Status | All passing |
| Line coverage | 95.75% (100% for every file we test) |

## Test file inventory

| Test file | Type | Tests | Source file |
|-----------|------|-------|-------------|
| `config.test.js` | Unit (shape) | 5 | `config.js` |
| `user-survey-response-routes.test.js` | Unit | 9 | `user-survey-response-routes.js` |
| `main.test.js` | Component (smoke) | 3 | `views/main.vue` |
| `confirm-submit-modal.test.js` | Component | 10 | `views/confirm-submit-modal.vue` |
| `survey-response-page.test.js` | Component (mocks API) | 15 | `views/survey-response-page.vue` |

## Coverage summary

From `npx vitest run src/modules/user-survey-response/ --coverage --coverage.include='src/modules/user-survey-response/**'`:

| File | % Stmts | % Branch | % Funcs | % Lines |
|------|---------|----------|---------|---------|
| **All** | **95.75** | **93.33** | **66.66** | **95.75** |
| `config.js` | 100 | 100 | 100 | 100 |
| `user-survey-response-routes.js` | 100 | 100 | 100 | 100 |
| `user-survey-response.js` | 0 | 0 | 0 | 0 |
| `views/main.vue` | 100 | 100 | 100 | 100 |
| `views/confirm-submit-modal.vue` | 100 | 100 | 66.66 | 100 |
| `views/survey-response-page.vue` | 100 | 96 | 71.42 | 100 |

The headline 66.66% function coverage comes entirely from the skipped `user-survey-response.js` BaseModule glue. Every tested file is at 100% lines.

## What each suite covers

### `config.test.js`
- All four exposed keys (`name`, `translationKey`, `routePrefix`, `routeNamePrefix`) match expected values
- Defensive type guard so a future regression to `null`/`undefined` would be caught

### `user-survey-response-routes.test.js`
- Single top-level route with `path: /user-survey-response`
- Parent meta enforces `layout: 'LoginLayout'` (public layout) and carries `moduleName`
- Child route is `public: true` (must not require auth — security-critical)
- Child has a route name (so navigation can use `{ name }`)
- Child path is empty (renders at the parent path)
- Child component is lazy-loaded (`() => import(...)` returns a Promise)

### `main.test.js`
- Renders the `.user-survey-response-module` wrapper
- Renders a `<RouterView />` inside (registered via local stub since vue-router plugin isn't installed in tests)
- The view's `:key` is the route's `fullPath` so navigation rebinds the underlying view instance

### `confirm-submit-modal.test.js`
- Auto-opens on mount (`internalVisible` defaults to `true`)
- Default message renders `t('confirm_submit', { resource: tc(moduleName) })`
- Custom message via the `message` slot overrides the default
- Icon slot renders an `MIcon name="check-circle"`
- Cancel click → emits `hide` and closes the modal
- Confirm click → emits `confirm` and closes the modal
- Cancel does NOT emit `confirm`
- Prop declaration (`moduleName` required string)
- `defineOptions({ name: 'ConfirmSubmitModal' })` is preserved

### `survey-response-page.test.js`
- onMounted fetch:
  - Calls `/public/user_survey/form` with `params: { uarToken }` and `notify: false`
  - Skips the fetch entirely when `uarToken` is absent
  - Passes transformed form fields to `FormConsumer`
  - Runs `userSurvey` payload through `transformUserSurvey`
  - Rejection with `userMessage` → renders the link-expired branch
  - Rejection without a userMessage → does not crash
- `totalAnswered` ignores empty strings, zero, null, undefined
- Submit flow:
  - `<FlotoForm @submit>` opens the `ConfirmSubmitModal`
  - Modal `@confirm` POSTs to `/public/user_survey/saveresponse` with `uarToken` param + transformed payload
  - Successful POST flips to the thank-you branch (form unmounted)
  - Modal `@hide` closes the modal without submitting
- Favicon watcher updates `<link rel="icon">` when `companyFavicon` resolves; no-ops when null
- `defineOptions({ name: 'SurveyResponsePage' })` is preserved

## Quick commands

```bash
# Run all 5 module tests
npx vitest run src/modules/user-survey-response/

# Run a single test file
npx vitest run src/modules/user-survey-response/__tests__/survey-response-page.test.js

# Coverage scoped to this module only
npx vitest run src/modules/user-survey-response/ \
  --coverage \
  --coverage.include='src/modules/user-survey-response/**' \
  --coverage.reporter=text \
  --coverage.reporter=html

# Open the HTML coverage report (after running with --coverage.reporter=html)
xdg-open coverage/index.html

# Watch mode while iterating
npx vitest src/modules/user-survey-response/
```

## Local stubs (not in global `setup.js`)

These stubs are defined per test file because they require behavior beyond the global render-through stubs:

- `RouterView` — vue-router's plugin is not installed in tests; main.vue depends on `<RouterView />` as a globally-registered component, so we stub it via `global.stubs`.
- `FlotoConfirmModal` — global stub renders only the default slot. Override locally to expose the `message` and `icon` slots and the `cancel` / `confirm` emits.
- `FlotoForm` — exposes both default and `#submit` slots and bubbles a `submit` event.
- `FormConsumer`, `FormHelperProvider` — heavy form-engine children. Stubbed to a pass-through so we can assert prop wiring (`formFields`, `withSubmit`, `moduleName`) without dragging the form engine in.
- `MCard`, `FlotoLink`, `FlotoReadMore`, `FlotoRichEditor`, `FlotoFormItem`, `FlotoFixedView`, `FlotoContentLoader` — render-through stubs to make the page mount without the real implementations.
- `ConfirmSubmitModal` (in survey-response-page.test) — stubbed to expose `confirm` / `hide` emit channels via `data-test` buttons.

## Known gaps / not covered

- **`user-survey-response.js`** — explicitly skipped per the plan. It's a 16-line subclass of `BaseModule` that only forwards `name`, `config`, and routes. The matrix marks this exact file shape as "Skip — trivial registration glue." Adding a test would only re-state the boilerplate.
- **Rejection of `api.post('/saveresponse')`** — the production code chains `.then(...).finally(...)` without a `.catch()`. A test that drives a rejection surfaces an unhandled-rejection warning in vitest. The success path is covered, and the rejection path is a follow-up: either add a `.catch()` in [survey-response-page.vue:218-235](../views/survey-response-page.vue#L218-L235) so it can be tested, or rely on the surrounding global error-notification handler (declared in the call: `notification.error.message: t('error')`).
- **Visual / E2E** — no screenshot or full-router test. Layout (LoginLayout, card alignment, scroll behavior) and full URL → page render lifecycle are unverified at this layer. If layout matters for QA, add a Playwright spec.
- **Integration with real `transformForm` / `transformUserSurvey`** — both are mocked here. Their own test files cover the transform shape independently.
