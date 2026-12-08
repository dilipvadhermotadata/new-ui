# auto-task-create — TEST_PLAN.md

## Module Summary

CRUD module for scheduled auto-task creation (one-shot or recurring).
6 module files + 1 already-tested data transformer. No Pinia store of its own —
relies on the global `form` store helpers, `useModules`, `useI18n`, and the
shared API client.

## File-by-File Plan

| # | File | Layer | Test Type | New/Update | Reason |
|---|------|-------|-----------|------------|--------|
| 1 | `auto-task-create-api.js` | API | Unit | New | 5 exports → assert HTTP method/URL/payload + response transforms |
| 2 | `auto-task-create-routes.js` | Routes | Unit | New | Parent + 3 child routes (`list`, `create`, `edit/:id`), lazy components, breadcrumb meta |
| 3 | `auto-task-create.js` | Module class | Unit | New | `BaseModule` extension — `name`, `routes`, `directRoutesAvailable: false` → `getRoutes()` returns `[]` |
| 4 | `config.js` | Config | Unit | New | Shape-only (5 keys, `directRoutesAvailable: false`) |
| 5 | `views/main.vue` | View shell | Component | New | `setCurrentModule('auto-task-create')` on mount, RouterView render |
| 6 | `views/list.vue` | View | Component | New | Renders `FlotoCrudContainer` with columns; fetch/delete/update wire to API |
| 7 | `views/create.vue` | View | Component | New | Submit → `createAutoTaskCreateApi` → navigate back; `processing` toggles |
| 8 | `views/edit.vue` | View | Component | New | Mounted fetch by id; success populates form, failure → `404`; submit → `updateAutoTaskCreateApi` |
| 9 | `components/auto-task-create-form.vue` | Form | Component | New | Conditional render on loading, throws if `customFields` lookup fails, emits `submit`, `handleChange` merges |
| 10 | `components/schedule-form.vue` | Form | Component | New | Frequency conditionals (5 inputs), options for survey/patch/default, `handleFrequencyChange` resets fields |

## Files NOT Tested

| File | Reason |
|------|--------|
| `src/data/auto-task-create.js` | Already covered by `src/data/__tests__/auto-task-create.test.js` |

## Integration Scenarios

None. The module owns no Pinia store; views are sufficiently exercised at the
component layer with the API mocked. Crossing into integration would duplicate
existing form-store integration coverage.

## Count Summary

| Type | Count |
|------|-------|
| Unit | 4 |
| Component | 6 |
| Integration | 0 |
| **Total new files** | **10** |

## Locations

- Module-level tests → `src/modules/auto-task-create/__tests__/`
- Component tests → `src/modules/auto-task-create/components/__tests__/`
- View tests → `src/modules/auto-task-create/views/__tests__/`

## Coverage Run — 2026-05-07

**Result**: ✅ 10 test files / 85 tests passed. HTML report at `coverage/index.html`.

| Metric     | %       |
|------------|---------|
| Statements | 100.00% |
| Branches   | 100.00% |
| Functions  | 60.00%  |
| Lines      | 100.00% |

### Per-file Coverage

| File | Stmts % | Branches % | Funcs % | Lines % | Priority | Notes |
|------|---------|------------|---------|---------|----------|-------|
| `auto-task-create-api.js` | 100% | 100% | 100% | 100% | 🟢 Low | Fully covered |
| `auto-task-create.js` | 100% | 100% | 100% | 100% | 🟢 Low | Fully covered |
| `config.js` | 100% | 100% | 100% | 100% | ⚪ Skip | Static config |
| `auto-task-create-routes.js` | 100% | 100% | 0% | 100% | ⚪ Skip | 4 lazy `() => import('./views/*.vue')` factories — istanbul artifact, not a logic gap |
| `views/main.vue` | 100% | 100% | 100% | 100% | 🟢 Low | Fully covered |
| `views/list.vue` | 100% | 100% | 100% | 100% | 🟢 Low | Fully covered |
| `views/create.vue` | 100% | 100% | 100% | 100% | 🟢 Low | Fully covered |
| `views/edit.vue` | 100% | 100% | 100% | 100% | 🟢 Low | Fully covered |
| `components/auto-task-create-form.vue` | 100% | 100% | 50% | 100% | 🟢 Low | 2 uncovered fns are compiled `onUpdate:modelValue` cache callbacks for stubbed children — istanbul artifact |
| `components/schedule-form.vue` | 100% | 100% | 33.33% | 100% | 🟢 Low | 6 uncovered fns are the same compiled `onUpdate:modelValue` cache callbacks — istanbul artifact |

### Gap Summary

No real logic gaps. All statements, branches, and lines are 100%. The 60% function-coverage figure is entirely due to:

1. **Lazy route imports** in `auto-task-create-routes.js` — these factories only fire when the router actually resolves a route in a real navigation, which unit tests intentionally avoid.
2. **Compiled `onUpdate:modelValue` cache callbacks** in the two SFC files — these are emitted by the Vue template compiler for `v-model:value` bindings on stubbed children (`MInput`, `MSelect`, `MDatepicker`, etc.). Because children are stubbed in component tests, the stubs never emit `update:modelValue`, so the callbacks never run.

Both classes of "gap" are istanbul artifacts of the test strategy (shallowMount with stubs + lazy route loading) and require no additional tests under the strict Vitest/VTU convention used by this project.

### E2E Flows (out of scope for this skill — captured for future Playwright work)

1. Create a recurring auto-task → assert it appears in the list
2. Edit an existing auto-task → assert the form prefills
3. Toggle enable/disable from the list row
4. Delete an auto-task with confirmation
5. Switch frequency (Once → Daily → Weekly → Monthly → Cron) → assert correct inputs render
