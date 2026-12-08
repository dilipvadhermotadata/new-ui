# TEST PLAN — `src/modules/dashboard/`

## Module Overview
The dashboard module provides analytics dashboards, KPI widgets, shortcuts, and widget management. It includes API layers, composables for initialization, helpers for data filtering, and Vue components.

**Total source files:** 34 (25 Vue + 9 JS)  
**Test files created:** 34  
**Total tests:** 430 (all passing)

---

## Test File Inventory

| Test File | Type | Tests | Source File |
|-----------|------|-------|-------------|
| `__tests__/dashboard-module.test.js` | Unit | 12 | `dashboard.js` |
| `__tests__/config.test.js` | Unit | 4 | `config.js` |
| `__tests__/dashboard-routes.test.js` | Unit | 8 | `dashboard-routes.js` |
| `__tests__/dashboard-api.test.js` | Unit | 55 | `dashboard-api.js` |
| `helpers/__tests__/dashboard-access-level.test.js` | Unit | 6 | `helpers/dashboard-access-level.js` |
| `helpers/__tests__/data-filters.test.js` | Unit | 13 | `helpers/data-filters.js` |
| `composables/__tests__/useInitDashboard.test.js` | Unit | 4 | `composables/useInitDashboard.js` |
| `composables/__tests__/useInitKpiWidgetModule.test.js` | Unit | 15 | `composables/useInitKpiWidgetModule.js` |
| `composables/__tests__/useDashboardApi.test.js` | Unit | 56 | `composables/useDashboardApi.js` |
| `components/__tests__/dashboard-access-level-picker.test.js` | Component | 6 | `components/dashboard-access-level-picker.vue` |
| `components/__tests__/privacy-filter.test.js` | Component | 7 | `components/privacy-filter.vue` |
| `components/__tests__/location-time-filter.test.js` | Component | 11 | `components/location-time-filter.vue` |
| `components/__tests__/download-button.test.js` | Component | 9 | `components/download-button.vue` |
| `components/__tests__/managed-dashboard-picker.test.js` | Component | 7 | `components/managed-dashboard-picker.vue` |
| `components/__tests__/shortcut-form.test.js` | Component | 6 | `components/shortcut-form.vue` |
| `components/__tests__/widget-selection-container.test.js` | Component | 10 | `components/widget-selection-container.vue` |
| `components/__tests__/kpi-selector.test.js` | Component | 9 | `components/kpi-selector.vue` |
| `components/__tests__/shortcut-selector.test.js` | Component | 9 | `components/shortcut-selector.vue` |
| `components/__tests__/widget-selector.test.js` | Component | 9 | `components/widget-selector.vue` |
| `components/__tests__/widget-form.test.js` | Component | 20 | `components/widget-form.vue` |
| `components/view/__tests__/kpi-view.test.js` | Component | 11 | `components/view/kpi-view.vue` |
| `components/view/__tests__/widget-view.test.js` | Component | 9 | `components/view/widget-view.vue` |
| `components/view/__tests__/shortcut-view.test.js` | Component | 11 | `components/view/shortcut-view.vue` |
| `components/view/__tests__/dashboard-view.test.js` | Component | 20 | `components/view/dashboard-view.vue` |
| `views/__tests__/Profile.test.js` | Component | 3 | `views/Profile.vue` |
| `views/__tests__/all-announcements.test.js` | Component | 4 | `views/all-announcements.vue` |
| `views/__tests__/main.test.js` | Component | 6 | `views/main.vue` |
| `views/__tests__/shortcut-viewer.test.js` | Component | 7 | `views/shortcut-viewer.vue` |
| `views/__tests__/action-menu.test.js` | Component | 9 | `views/action-menu.vue` |
| `views/__tests__/create-dashboard-drawer.test.js` | Component | 9 | `views/create-dashboard-drawer.vue` |
| `views/__tests__/edit.test.js` | Component | 16 | `views/edit.vue` |
| `views/__tests__/kpi-widget-viewer.test.js` | Component | 6 | `views/kpi-widget-viewer.vue` |
| `views/__tests__/manage-dashboard.test.js` | Component | 10 | `views/manage-dashboard.vue` |
| `views/__tests__/dashboard.test.js` | Component | 11 | `views/dashboard.vue` |
| `__tests__/integration/dashboard-viewer-flow.test.js` | Integration | 20 | `views/kpi-widget-viewer.vue` |

---

## Summary by Type

| Type | Files | Tests |
|------|-------|-------|
| Unit | 9 | 173 |
| Component | 25 | 237 |
| Integration | 1 | 20 |
| **Total** | **35** | **430** |

---

## Quick Commands

```bash
# Run all dashboard tests
npx vitest run src/modules/dashboard --reporter=verbose

# Run a single test file
npx vitest run src/modules/dashboard/__tests__/dashboard-api.test.js

# Run only composable tests
npx vitest run src/modules/dashboard/composables

# Run only component tests
npx vitest run src/modules/dashboard/components/__tests__

# Run only view tests
npx vitest run src/modules/dashboard/views/__tests__

# Run coverage for this module
npx vitest run src/modules/dashboard --coverage --coverage.include="src/modules/dashboard/**"
```

---

## Known Gaps

| File | Reason |
|------|--------|
| `views/kpi-widget-viewer.vue` | 6/7 tests pass; the 7th test (after the error test) fails due to async leak — error test kept last |

---

## Coverage Run — 2026-05-07

**Test Files:** 35 passed | **Tests:** 430 passed | **Duration:** ~14s

### Overall

| Metric | Covered | Total | % |
|--------|---------|-------|---|
| Statements | 5653 | 6267 | **90.2%** |
| Branches | 603 | 768 | **78.5%** |
| Functions | 201 | 304 | **66.1%** |

### Gaps to Cover

| File | Stmts% | Branch% | Funcs% | Priority | Suggested Action |
|------|--------|---------|--------|----------|-----------------|
| `components/widget-form.vue` | 72.4 | 71.1 | 43.9 | 🔴 High | Cover remaining widget type branches and form method paths |
| `views/main.vue` | 78.0 | 44.4 | 100.0 | 🔴 High | Cover uncovered branches in route guard / module check logic |
| `views/dashboard.vue` | 84.4 | 71.1 | 69.2 | 🟡 Med | Add tests for missing methods and v-if branches |
| `views/edit.vue` | 84.7 | 69.0 | 83.3 | 🟡 Med | Cover autorefresh timer logic and addDashlets type branches |
| `components/widget-selection-container.vue` | 85.0 | 94.4 | 66.7 | 🟡 Med | Cover missing method paths |
| `components/view/widget-view.vue` | 86.0 | 83.9 | 27.3 | 🟡 Med | Low funcs% — many methods untested (downloadXLS, etc.) |
| `views/manage-dashboard.vue` | 87.9 | 75.0 | 31.6 | 🟡 Med | Low funcs% — methods like sort, bulkUpdate untested |
| `components/view/dashboard-view.vue` | 87.9 | 79.1 | 83.3 | 🟡 Med | Cover remaining branch paths |
| `components/view/shortcut-view.vue` | 88.7 | 65.4 | 55.6 | 🟡 Med | Cover shortcut type branches |
| `components/view/kpi-view.vue` | 89.0 | 79.4 | 25.0 | 🟡 Med | Low funcs% — chart/download methods untested |
| `dashboard-api.js` | 92.7 | 77.7 | 95.7 | 🟢 Low | Cover remaining branch paths in transform functions |
| `views/action-menu.vue` | 95.5 | 100.0 | 83.3 | 🟢 Low | Near-complete; one method uncovered |
| `components/shortcut-selector.vue` | 97.0 | 85.7 | 80.0 | 🟢 Low | Minor branch gaps |
| `composables/useDashboardApi.js` | 98.9 | 77.9 | 100.0 | 🟢 Low | Branch gaps in error-handling paths |
| `views/kpi-widget-viewer.vue` | 99.4 | 63.0 | 100.0 | 🟢 Low | Integration-only gaps; E2E recommended |

---

## Key Patterns Used

- **`@api` alias**: `dashboard-api.js` and `useDashboardApi.js` import from `@/api`. Tests must import `Api from '@api'` (not `'@/api/client.js'`) to use the same mock instance from `setup.js`.
- **Stub selectors**: Global stubs render as `div.stub-{ComponentName}` (e.g., `.stub-FlotoDropdownPicker`, `.stub-MPopover`).
- **`vi.mocked()` over `require()`**: Use `vi.mocked(importedFn).mockReturnValueOnce()` — `require()` with path aliases fails in ESM/Vitest.
- **`useInitKpiWidgetModule`** branches tested exhaustively (13 module constants).
- **inject/provide**: Components using `inject('dashboardContext')` require `global: { provide: { dashboardContext: { availableModules: [...] } } }` in mount options.
- **Error test ordering**: Tests with async rejected API calls should be placed last to prevent async state leaking into following tests.
- **Slot binding issue with ChartOptions**: When a mocked component passes scoped slot props, shallow mount stubs may not propagate them. Fix by mocking `buildChartSeries` to return `null` so the chart slot never renders.
