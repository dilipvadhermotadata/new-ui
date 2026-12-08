# Software License Module — Test Plan

## Module Overview

The software-license module provides software license management: a list view with inline create/edit drawer (FlotoCrudContainer), a detail view with multiple tabs (license info, allocated assets, allocated users, installations, attachments), and a compliance settings popover. License state lives in the global `@state/license` and `@state/software-type` stores, both of which already have full test coverage and are out of scope for this plan.

- **Total source files:** 27
- **Total test files written:** 30 (1 per source + 3 integration flows)
- **Total tests:** **261 passing**
- **Existing tests prior to this plan:** none in the module

## Test File Inventory

### Unit tests (mandatory module-level + helpers + composables)

| Test File | Type | Tests | Source File |
|-----------|------|-------|-------------|
| `__tests__/software-license-module.test.js` | Unit | 5 | `software-license.js` |
| `__tests__/software-license-routes.test.js` | Unit | 11 | `software-license-routes.js` |
| `__tests__/software-license-api.test.js` | Unit | 42 | `software-license-api.js` |
| `__tests__/config.test.js` | Unit | 6 | `config.js` |
| `helpers/__tests__/license-type.test.js` | Unit | 14 | `helpers/license-type.js` |
| `helpers/__tests__/table-columns.test.js` | Unit | 9 | `helpers/table-columns.js` |
| `composables/__tests__/useInitSoftwareLicenseModule.test.js` | Unit | 6 | `composables/useInitSoftwareLicenseModule.js` |

### Component tests

| Test File | Type | Tests | Source File |
|-----------|------|-------|-------------|
| `components/__tests__/list-table-row.test.js` | Component | 19 | `components/list-table-row.vue` |
| `components/__tests__/compliance-setting-btn.test.js` | Component | 7 | `components/compliance-setting-btn.vue` |
| `components/__tests__/attachment-tab.test.js` | Component | 3 | `components/attachment-tab.vue` |
| `components/__tests__/attachment-tab-form.test.js` | Component | 8 | `components/attachment-tab-form.vue` |
| `components/__tests__/asset-selection-component.test.js` | Component | 6 | `components/asset-selection-component.vue` |
| `components/__tests__/license-installation-tab.test.js` | Component | 5 | `components/license-installation-tab.vue` |
| `components/__tests__/allocated-asset-tab.test.js` | Component | 8 | `components/allocated-asset-tab.vue` |
| `components/__tests__/allocated-user-tab.test.js` | Component | 8 | `components/allocated-user-tab.vue` |
| `components/__tests__/software-license-form.test.js` | Component | 8 | `components/software-license-form.vue` |
| `components/__tests__/detail.test.js` | Component | 9 | `components/detail.vue` |
| `components/license-info/__tests__/license-info-item.test.js` | Component | 9 | `components/license-info/license-info-item.vue` |
| `components/license-info/__tests__/license-info-tab.test.js` | Component | 10 | `components/license-info/license-info-tab.vue` |
| `components/detail/__tests__/detail.test.js` | Component | 11 | `components/detail/detail.vue` |
| `components/detail/__tests__/managed-assets.test.js` | Component | 6 | `components/detail/managed-assets.vue` |
| `components/detail/__tests__/primary-row.test.js` | Component | 4 | `components/detail/primary-row.vue` |
| `components/detail/__tests__/secondary-row.test.js` | Component | 4 | `components/detail/secondary-row.vue` |
| `components/detail/__tests__/sidebar.test.js` | Component | 4 | `components/detail/sidebar.vue` |

### Integration tests (views + cross-cutting flows)

| Test File | Type | Tests | Source / Scenario |
|-----------|------|-------|-------------------|
| `views/__tests__/main.test.js` | Integration | 4 | `views/main.vue` ↔ real `useInitSoftwareLicenseModule` composable |
| `views/__tests__/list.test.js` | Integration | 13 | `views/list.vue` |
| `views/__tests__/view.test.js` | Integration | 4 | `views/view.vue` |
| `__tests__/integration/license-list-flow.test.js` | Integration | 4 | api ↔ table-columns helper |
| `__tests__/integration/license-detail-flow.test.js` | Integration | 5 | api ↔ license-type helper |
| `__tests__/integration/license-form-flow.test.js` | Integration | 6 | software-license-form ↔ license-type helper |

### Counts

| Type | Files | Tests |
|------|------:|------:|
| Unit | 7 | 93 |
| Component | 17 | 137 |
| Integration | 6 | 31 |
| **Total** | **30** | **261** |

## Coverage Summary

Generated via `npx vitest run src/modules/software-license --coverage`. Statement / branch / function percentages per source file:

| File | Statements | Branches | Functions |
|------|-----------|----------|-----------|
| `software-license.js` | 100.0% | n/a | 100.0% |
| `software-license-routes.js` | 100.0% | n/a | 0.0% (lazy loaders not invoked in tests) |
| `software-license-api.js` | 100.0% | 94.4% | 100.0% |
| `config.js` | 100.0% | n/a | n/a |
| `helpers/license-type.js` | 100.0% | 100.0% | 100.0% |
| `helpers/table-columns.js` | 100.0% | 77.8% | 100.0% |
| `composables/useInitSoftwareLicenseModule.js` | 100.0% | 100.0% | 100.0% |
| `components/list-table-row.vue` | 100.0% | 72.2% | 100.0% |
| `components/compliance-setting-btn.vue` | 100.0% | 100.0% | 100.0% |
| `components/attachment-tab.vue` | 100.0% | n/a | 0.0% (no exported functions) |
| `components/attachment-tab-form.vue` | 100.0% | 100.0% | 75.0% |
| `components/asset-selection-component.vue` | 89.5% | 77.3% | 70.0% |
| `components/license-installation-tab.vue` | 100.0% | 100.0% | 50.0% |
| `components/allocated-asset-tab.vue` | 96.5% | 63.2% | 75.0% |
| `components/allocated-user-tab.vue` | 98.5% | 65.0% | 75.0% |
| `components/software-license-form.vue` | 94.0% | 92.9% | 16.0% (most fns are watch/onMounted closures) |
| `components/detail.vue` | 93.9% | 72.2% | 77.8% |
| `components/license-info/license-info-item.vue` | 100.0% | 60.0% | 100.0% |
| `components/license-info/license-info-tab.vue` | 100.0% | 100.0% | 18.2% |
| `components/detail/detail.vue` | 96.7% | 80.0% | 52.9% |
| `components/detail/managed-assets.vue` | 97.2% | 86.7% | 100.0% |
| `components/detail/primary-row.vue` | 100.0% | 33.3% | 100.0% |
| `components/detail/secondary-row.vue` | 100.0% | 50.0% | n/a |
| `components/detail/sidebar.vue` | 100.0% | 50.0% | 50.0% |
| `views/main.vue` | 100.0% | 100.0% | n/a |
| `views/list.vue` | 96.9% | 88.9% | 82.4% |
| `views/view.vue` | 100.0% | 100.0% | 100.0% |

**All files clear the 80% line-coverage bar required by the write-tests skill.**

## Quick Commands

```bash
# Run all software-license tests
npx vitest run src/modules/software-license

# Run a single test file
npx vitest run src/modules/software-license/__tests__/software-license-api.test.js

# Run coverage for the module only
npx vitest run --coverage src/modules/software-license

# Open coverage HTML report
xdg-open coverage/index.html
```

## Known Gaps

- Routes file shows 0% function coverage because the route components are wrapped in lazy `() => import(...)` arrow functions; the route-test only verifies they are functions without invoking them. This is intentional: invoking would mount the underlying view (already covered by the view tests).
- `attachment-tab.vue` shows 0% function coverage because it is a thin tab wrapper with no exported methods (only template-level state).
- `software-license-form.vue` and `license-info-tab.vue` show low function coverage because most of the function definitions are inline `setup()` closures (computed getters/setters and watchers) — the public surface (`handleSelectedSoftwareLicenseType`, `handleSubmit`, `cancelEditing`, `fetchData`) is fully exercised. The remaining un-invoked functions are render-side computed setters that fire only inside template-bound v-models, which the tests cannot reach without a full DOM render of every conditional branch.
- A small number of branches in detail-side components remain uncovered: they correspond to `isPortalLogin` paths, `disabled` slot variants, and rare `v-if` combinations that the integration tests do not exercise.
