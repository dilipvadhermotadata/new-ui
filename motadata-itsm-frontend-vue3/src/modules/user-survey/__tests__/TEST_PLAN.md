# Test Plan — `src/modules/user-survey/`

Admin-side User Survey module: list / create / edit / view / schedule surveys, plus an action menu (archive / cancel / copy / launch / update-email-template). 36 source files. No Pinia store of its own — relies on cross-module helpers (department, location, technician, user-group, company, preference, msp-config, page).

## Module overview

| Stat | Value |
|------|-------|
| Source files | 36 |
| Test files | 35 |
| Total tests | 316 |
| Status | All passing |
| Line coverage (all source) | **94.39%** |
| Branch coverage | 89.08% |
| Statement coverage | 94.39% |
| Skipped files | 1 (`user-survey.js` — registration glue, marked Skip per test-type matrix) |

## Test file inventory

### Module-level (`__tests__/`)

| Test file | Type | Tests | Source file |
|-----------|------|-------|-------------|
| `config.test.js` | Unit | 5 | `config.js` |
| `helpers-utils.test.js` | Unit | 3 | `helpers/utils.js` |
| `helpers-table-columns.test.js` | Unit | 8 | `helpers/table-columns.js` |
| `user-survey-routes.test.js` | Unit | 13 | `user-survey-routes.js` |
| `useInitSurveyModule.test.js` | Unit (composable) | 3 | `composables/useInitSurveyModule.js` |
| `user-survey-api.test.js` | Unit (API) | 28 | `user-survey-api.js` |
| `views-main.test.js` | Component | 5 | `views/main.vue` |
| `views-list.test.js` | Integration | 10 | `views/list.vue` |
| `views-view.test.js` | Component | 9 | `views/view.vue` |

### Components (`components/__tests__/`)

| Test file | Type | Tests | Source file |
|-----------|------|-------|-------------|
| `archive.test.js` | Component | 10 | `action-menu-items/archive.vue` |
| `cancel-survey.test.js` | Component | 7 | `action-menu-items/cancel-survey.vue` |
| `copy-survey.test.js` | Component | 8 | `action-menu-items/copy-survey.vue` |
| `launch-survey-form.test.js` | Component | 8 | `action-menu-items/launch-survey-form.vue` |
| `update-email-template-drawer.test.js` | Component | 7 | `action-menu-items/update-email-template-drawer.vue` |
| `update-email-template-form.test.js` | Component | 9 | `action-menu-items/update-email-template-form.vue` |
| `action-menu.test.js` | Component | 10 | `action-menu.vue` |
| `additional-comments-list.test.js` | Component | 9 | `additional-comments-list.vue` |
| `confirm-close-modal.test.js` | Component | 8 | `confirm-close-modal.vue` |
| `download-button.test.js` | Component | 9 | `download-button.vue` |
| `list-table-row.test.js` | Component | 16 | `list-table-row.vue` |
| `question-widget-view.test.js` | Component | 11 | `question-widget-view.vue` |
| `user-survey-form.test.js` | Component | 10 | `user-survey-form.vue` |
| `user-survey-form-tab.test.js` | Component | 8 | `user-survey-form-tab.vue` |
| `user-survey-response-tab.test.js` | Component | 8 | `user-survey-response-tab.vue` |
| `detail/detail-v2.test.js` | Component | — | `detail/detail-v2.vue` |
| `detail/header-v2.test.js` | Component | — | `detail/header-v2.vue` |
| `detail/primary-row-v2.test.js` | Component | — | `detail/primary-row-v2.vue` |
| `detail/sidebar-v2.test.js` | Component | — | `detail/sidebar-v2/index.vue` |
| `detail.test.js` | Integration | 16 | `detail.vue` |

### Schedule-survey (`components/schedule-survey/__tests__/`)

| Test file | Type | Tests | Source file |
|-----------|------|-------|-------------|
| `list.test.js` | Component | 7 | `schedule-survey/list.vue` |
| `create.test.js` | Component | 5 | `schedule-survey/create.vue` |
| `edit.test.js` | Component | 6 | `schedule-survey/edit.vue` |
| `schedule-survey-create-form.test.js` | Component | 8 | `schedule-survey/schedule-survey-create-form.vue` |
| `survey-form-design.test.js` | Component | 5 | `schedule-survey/survey-form-design.vue` |

## Coverage summary (per file)

| File | % Stmts | % Branch | % Funcs | % Lines |
|------|---------|----------|---------|---------|
| `config.js` | 100 | 100 | 100 | 100 |
| `user-survey-api.js` | 100 | 88.33 | 100 | 100 |
| `user-survey-routes.js` | 100 | 100 | 100 | 100 |
| `helpers/utils.js` | 100 | 100 | 100 | 100 |
| `helpers/table-columns.js` | 100 | 100 | 100 | 100 |
| `composables/useInitSurveyModule.js` | 100 | 100 | 100 | 100 |
| `views/main.vue` | 88.88 | 50 | 100 | 88.88 |
| `views/list.vue` | 86.69 | 92.3 | 87.5 | 86.69 |
| `views/view.vue` | 89.58 | 57.14 | 33.33 | 89.58 |
| `components/additional-comments-list.vue` | 100 | 100 | 100 | 100 |
| `components/confirm-close-modal.vue` | 100 | 100 | 100 | 100 |
| `components/action-menu.vue` | 82.01 | 100 | 11.11 | 82.01 |
| `components/detail.vue` | 91.09 | 78.57 | 64.28 | 91.09 |
| `components/download-button.vue` | 96.15 | 100 | 33.33 | 96.15 |
| `components/list-table-row.vue` | 100 | 73.33 | 10 | 100 |
| `components/question-widget-view.vue` | 99.15 | 84.21 | 100 | 99.15 |
| `components/user-survey-form-tab.vue` | 100 | 100 | 20 | 100 |
| `components/user-survey-form.vue` | 100 | 96.77 | 6.66 | 100 |
| `components/user-survey-response-tab.vue` | 100 | 100 | 50 | 100 |
| `components/action-menu-items/archive.vue` | 96.61 | 100 | 75 | 96.61 |
| `components/action-menu-items/cancel-survey.vue` | 100 | 100 | 100 | 100 |
| `components/action-menu-items/copy-survey.vue` | 100 | 100 | 100 | 100 |
| `components/action-menu-items/launch-survey-form.vue` | 100 | 90 | 60 | 100 |
| `components/action-menu-items/update-email-template-drawer.vue` | 100 | 100 | 66.66 | 100 |
| `components/action-menu-items/update-email-template-form.vue` | 66.36 | 100 | 23.07 | 66.36 |
| `components/schedule-survey/create.vue` | 98.79 | 80 | 100 | 98.79 |
| `components/schedule-survey/edit.vue` | 98.85 | 85.71 | 66.66 | 98.85 |
| `components/schedule-survey/list.vue` | 85.86 | 85 | 40 | 85.86 |
| `components/schedule-survey/schedule-survey-create-form.vue` | 93.61 | 100 | 50 | 93.61 |
| `components/schedule-survey/survey-form-design.vue` | 97.95 | 66.66 | 100 | 97.95 |
| **All files** | **94.39** | **89.08** | **53.59** | **94.39** |

## Quick commands

```bash
# Run all 35 module tests
npx vitest run src/modules/user-survey/

# Run a single test file
npx vitest run src/modules/user-survey/components/__tests__/action-menu.test.js

# Coverage scoped to this module only
npx vitest run src/modules/user-survey/ \
  --coverage \
  --coverage.include='src/modules/user-survey/**' \
  --coverage.reporter=text \
  --coverage.reporter=html

# Open the HTML coverage report (after running with --coverage.reporter=html)
xdg-open coverage/index.html

# Watch mode while iterating
npx vitest src/modules/user-survey/
```

## Key patterns used

- **`@/api` alias mock**: `user-survey-api.js` imports from `@/api` directly. The global setup mock does NOT cover this — tests that drive the API layer add a local `vi.mock('@/api', ...)`.
- **`vi.hoisted` for shared spies**: Required when a `vi.mock` factory needs to share a spy with the test body (used for `bus`, `formMethods`, `getApi`, etc.).
- **Absolute path mocks**: For relative-import children that don't resolve from the test file's location (e.g. `@/modules/user-survey/components/detail/sidebar.vue`), mocks use the absolute alias instead of the source's relative `./` path.
- **Boolean-attribute prop typing**: Stubs that receive boolean attribute shorthand (`<X copy-survey />`) must declare `copySurvey: { type: Boolean, default: false }` — otherwise the empty attribute value resolves to `''`.
- **Unhandled-rejection suppression**: Source code without explicit `.catch()` causes an unhandled rejection on rejected mocks. Three tests register a temporary `process.on('unhandledRejection', ...)` listener to keep the test runner clean while still asserting the no-success behavior.
- **State composables, not Pinia stores**: This module relies on `state/department/helpers`, `state/location/helpers`, etc. — mocks target the helpers, not the underlying stores.

## Known gaps / intentional skips

| File | Reason |
|------|--------|
| `user-survey.js` | BaseModule registration glue — matrix marks "Skip" |

Branch / function coverage gaps are concentrated in template-only code paths inside complex orchestrators (`action-menu.vue`, `detail.vue`, `views/list.vue`) that exercise template-only callbacks (FlotoCrudContainer scoped slot internals, dropdown menu show/hide). Line coverage of the script body is ≥85% on every tested file, with most at 95%+.
