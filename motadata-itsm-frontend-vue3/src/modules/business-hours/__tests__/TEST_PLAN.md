# Business Hours Module — Test Plan

## Module Overview

The `business-hours` module is an admin-child module (`directRoutesAvailable: false`) that lets administrators define working hours, break-times, excluded times and yearly holidays for SLA / time-bound calculations. It owns one list view, create/edit forms, and seven supporting components, plus the shared `src/data/business-hour.js` transformer used only by this module.

- **Source files**: 15 (4 module-level, 4 views, 7 components)
- **Shared transformer**: 1 (`src/data/business-hour.js`)
- **Test files written**: 18 (5 unit, 11 component, 2 integration)

## Test File Inventory

| Test File | Type | Source File |
|-----------|------|-------------|
| `__tests__/business-hours-module.test.js` | Unit | `business-hours.js` |
| `__tests__/business-hours-routes.test.js` | Unit | `business-hours-routes.js` |
| `__tests__/business-hours-api.test.js` | Unit | `business-hours-api.js` |
| `__tests__/config.test.js` | Unit | `config.js` |
| `src/data/__tests__/business-hour.test.js` | Unit | `src/data/business-hour.js` |
| `views/__tests__/main.test.js` | Component | `views/main.vue` |
| `views/__tests__/list.test.js` | Component | `views/list.vue` |
| `views/__tests__/create.test.js` | Component | `views/create.vue` |
| `views/__tests__/edit.test.js` | Component | `views/edit.vue` |
| `components/__tests__/business-hour-form.test.js` | Component | `components/business-hour-form.vue` |
| `components/__tests__/week-days-time.test.js` | Component | `components/week-days-time.vue` |
| `components/__tests__/excluded-times.test.js` | Component | `components/excluded-times.vue` |
| `components/__tests__/from-to-time.test.js` | Component | `components/from-to-time.vue` |
| `components/__tests__/week-day-time-row.test.js` | Component | `components/week-day-time-row.vue` |
| `components/__tests__/day-picker.test.js` | Component | `components/day-picker.vue` |
| `components/__tests__/yearly-holidays.test.js` | Component | `components/yearly-holidays.vue` |
| `__tests__/integration/create-flow.test.js` | Integration | `views/create.vue` + form + sub-components |
| `__tests__/integration/edit-flow.test.js` | Integration | `views/edit.vue` + form + sub-components |

## Coverage Summary

Last run: 2026-05-06 — 144 tests, 18 files, all green.

| File | Lines | Branches |
|------|-------|----------|
| `business-hours.js` | 100% | 100% |
| `business-hours-routes.js` | 100% | 100% |
| `business-hours-api.js` | 100% | 100% |
| `config.js` | 100% | 100% |
| `src/data/business-hour.js` | 100% | 82.5% |
| `views/main.vue` | 100% | 100% |
| `views/list.vue` | 100% | 100% |
| `views/create.vue` | 100% | 100% |
| `views/edit.vue` | 100% | 100% |
| `components/business-hour-form.vue` | 100% | 100% |
| `components/week-days-time.vue` | 100% | 100% |
| `components/excluded-times.vue` | 100% | 100% |
| `components/from-to-time.vue` | 100% | 100% |
| `components/week-day-time-row.vue` | 100% | 100% |
| `components/day-picker.vue` | 100% | 100% |
| `components/yearly-holidays.vue` | 100% | 100% |

Re-run with `npx vitest run --coverage src/modules/business-hours src/data/business-hour.js` to refresh.

## Quick Commands

```bash
# Run every business-hours test
npx vitest run src/modules/business-hours src/data/__tests__/business-hour.test.js

# Run a single test file
npx vitest run src/modules/business-hours/__tests__/business-hours-api.test.js

# Coverage for this module only
npx vitest run --coverage src/modules/business-hours src/data/business-hour.js

# Open the latest HTML coverage report
xdg-open coverage/index.html
```

## Known Gaps / Behavioural Notes

- `components/excluded-times.vue` `addExcludedTime` resets `formData` to `{ month: 1, day: 1, name: '' }` — `month`/`day` keys do not exist on this component (looks copy-pasted from `yearly-holidays`). Tests document the **current** behaviour; flagged for follow-up.
- `components/week-day-time-row.vue` uses `Moment(...).format('HH:mm A')` — the `HH` token is 24-hour, but the format also includes the AM/PM token, so PM defaults serialise as `'18:00 PM'` (not `'06:00 PM'`). Tests document existing behaviour; flagged for follow-up.
- `views/edit.vue` only redirects to `upgrade-plan` when `data.canEdit` AND license missing — record without `canEdit` stays editable even without license. Tests cover both branches.
- `from-to-time.vue` accepts both `modelValue` and legacy `value` props; tests cover both paths.
- The single uncovered branch in `src/data/business-hour.js` is the `userTimeFormat()` fallback that returns `'hh:mm:A'` when `getCurrentUser()` has no `timeFormat`. Triggering it requires re-mocking the auth module; deferred as low-risk.

---

## Coverage Run — 2026-09-01

**Suite:** 144 tests across 17 test files, all passing (`npx vitest run src/modules/business-hours/`)

**Coverage** (module sources only; `e2e/**` and `__tests__/**` excluded):
Statements 85.8% | Branches 87.5% | Functions 75.0% | Lines 84.9%

### Gaps to Cover

| File | Stmts % | Branches % | Funcs % | Uncovered Lines | Priority | Suggested Action |
|------|---------|-----------|---------|-----------------|----------|------------------|
| `views/list.vue` | 45.5% | 0.0% | 18.2% | 14–19, 28, 32, 37, 42, 56–60, 72–76, 88 | 🔴 High | Every uncovered line is inside a `FlotoCrudContainer` **named column slot** (`#name`, `#workingHourType`, `#timezone`, `#actions`). The global stub in `src/tests/setup.js` renders no slots at all, so none of them execute. Fix = override `FlotoCrudContainer` locally in `views/__tests__/list.test.js` with a stub that renders each named slot with an `item` payload. |
| `components/from-to-time.vue` | 78.6% | 100% | 40.0% | 8, 19, 23 | 🟡 Med | Time-change handlers on the from/to pickers are never invoked — emit from the picker stubs and assert the resulting emit |
| `components/business-hour-form.vue` | 83.3% | 83.3% | 77.4% | 27, 35, 37, 101, 103, 116, 121 | 🟡 Med | Remaining lines are the `ImportCsvContainer` `#title` / `#trigger` slot render functions; the mock renders no slots. Give the mock a `<slot name="trigger" :open="..."/>` to cover the import-trigger path |
| `components/yearly-holidays.vue` | 87.3% | 77.1% | 81.6% | 77, 80, 92–97 | 🟡 Med | Uncovered rows are the per-holiday edit/remove template branches and the recurring-vs-dated display fork |
| `components/week-day-time-row.vue` | 89.7% | 100% | 80.0% | 9, 17, 18 | 🟡 Med | Add/remove break-time row handlers not exercised |
| `components/day-picker.vue` | 88.9% | 100% | 75.0% | 3 | 🟢 Low | Single template line; computed getter/setter both already asserted |
| `components/excluded-times.vue` | 97.0% | 94.1% | 96.0% | 55 | 🟢 Low | One template branch in the rendered row |
| `business-hours-routes.js` | 20.0% | 100% | 0.0% | 8, 17, 25, 33 | ⚪ Skip | The four uncovered lines are the lazy `component: () => import(...)` thunks. Route shape, names, paths and meta are all asserted; resolving the chunks is an E2E concern |
| `business-hours-api.js`, `business-hours.js`, `config.js`, `views/main.vue`, `views/create.vue`, `views/edit.vue`, `components/week-days-time.vue` | 100% | — | — | — | ⚪ Skip | Fully covered |

### v-model → `update:*` audit

All 16 `v-model` bindings in the module now have a matching `update:modelValue` assertion:

| Component | v-model bindings | Covered by |
|-----------|------------------|------------|
| `components/business-hour-form.vue` | 8 (name, description, timezone ×2, workingHourType, weekDayTimes, excludedTimes, holidays) | `components/__tests__/business-hour-form.test.js` → `describe('v-model bindings')` |
| `components/yearly-holidays.vue` | 4 (month, day, year, name) | `components/__tests__/yearly-holidays.test.js` → `describe('v-model bindings')` |
| `components/excluded-times.vue` | 3 (dayNumber, day, name) | `components/__tests__/excluded-times.test.js` → `describe('v-model bindings')` |
| `components/day-picker.vue` | 1 (`currentValue` computed on `FlotoDropdownPicker`) | `components/__tests__/day-picker.test.js` — pre-existing write-back test |

