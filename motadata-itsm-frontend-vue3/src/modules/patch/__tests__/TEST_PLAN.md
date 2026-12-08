# Patch Module — Test Plan

> **Last Updated:** 2026-04-02
> **Test Files:** 47 | **Total Tests:** 422 | **Status:** All passing

---

## Quick Commands

```bash
# Run all patch module tests
npx vitest run src/modules/patch/

# Run a single test file
npx vitest run src/modules/patch/components/__tests__/bulk-actions.test.js

# Run tests in watch mode (re-runs on file changes)
npx vitest watch src/modules/patch/

# Run coverage for patch module only
npx vitest run src/modules/patch/ --coverage --coverage.include='src/modules/patch/**'

# Open coverage report in browser (after running coverage)
xdg-open coverage/index.html
# or
google-chrome coverage/index.html
# or
firefox coverage/index.html
```

---

## Coverage Summary

| Directory | Stmts | Branch | Funcs | Lines |
|-----------|-------|--------|-------|-------|
| **All patch files** | **70.93%** | **61.03%** | **55.55%** | **70.57%** |
| patch/ (root: api, config, routes) | 76% | 68% | 83% | 76% |
| patch/api/ | 100% | 82% | 100% | 100% |
| patch/composables/ | 100% | 100% | 100% | 100% |
| patch/helpers/ | 100% | 100% | 100% | 100% |
| patch/components/ | 69% | 54% | 50% | 69% |
| patch/components/detail/ | 79% | 76% | 67% | 79% |
| patch/components/superseded/ | 95% | 65% | 83% | 95% |
| patch/components/action-menu-items/ | 77% | 67% | 52% | 79% |
| patch/components/auto-patch-test/ | 70% | 71% | 58% | 69% |
| patch/components/auto-patch-deployment/ | 78% | 75% | 70% | 76% |
| patch/views/ | 55% | 17% | 29% | 56% |

---

## Test File Inventory

### Existing Tests (API + Helpers + Config)

| Test File | Type | Tests | Source File |
|-----------|------|-------|-------------|
| `__tests__/patch-module.test.js` | Unit | 154 | patch-api.js, auto-test-patch-api.js, automatic-patch-deployment-api.js, superseded-api.js, config.js, patch.js, options-map.js, table-columns.js, patch-routes.js |

### Composable (1 file, 5 tests)

| Test File | Type | Tests | Source File |
|-----------|------|-------|-------------|
| `composables/__tests__/useInitPatchModule.test.js` | Unit | 5 | composables/useInitPatchModule.js |

### Views (7 files, 49 tests)

| Test File | Type | Tests | Source File |
|-----------|------|-------|-------------|
| `views/__tests__/main.test.js` | Integration | 4 | views/main.vue |
| `views/__tests__/list.test.js` | Integration | 8 | views/list.vue |
| `views/__tests__/create.test.js` | Integration | 7 | views/create.vue |
| `views/__tests__/view.test.js` | Integration | 5 | views/view.vue |
| `views/__tests__/auto-patch-test.test.js` | Integration | 9 | views/auto-patch-test.vue |
| `views/__tests__/automatic-patch-deployment-list.test.js` | Integration | 9 | views/automatic-patch-deployment/list.vue |
| `views/__tests__/automatic-patch-deployment-form.test.js` | Unit | 7 | views/automatic-patch-deployment/automatic-patch-deployment-form.vue |

### Detail Components (6 files, 47 tests)

| Test File | Type | Tests | Source File |
|-----------|------|-------|-------------|
| `components/__tests__/detail.test.js` | Integration | 12 | components/detail.vue |
| `components/detail/__tests__/detail.test.js` | Unit | 10 | components/detail/detail.vue |
| `components/detail/__tests__/sidebar.test.js` | Unit | 9 | components/detail/sidebar.vue |
| `components/detail/__tests__/primary-row.test.js` | Unit | 5 | components/detail/primary-row.vue |
| `components/detail/__tests__/secondary-row.test.js` | Unit | 8 | components/detail/secondary-row.vue |
| `components/detail/__tests__/tags-row.test.js` | Unit | 3 | components/detail/tags-row.vue |

### Action Components (9 files, 52 tests)

| Test File | Type | Tests | Source File |
|-----------|------|-------|-------------|
| `components/__tests__/action-menu.test.js` | Unit | 4 | components/action-menu.vue |
| `components/__tests__/bulk-actions.test.js` | Unit | 12 | components/bulk-actions.vue |
| `components/action-menu-items/__tests__/deploy-action.test.js` | Unit | 6 | action-menu-items/deploy-action.vue |
| `components/action-menu-items/__tests__/download.test.js` | Unit | 5 | action-menu-items/download.vue |
| `components/action-menu-items/__tests__/archive.test.js` | Unit | 5 | action-menu-items/archive.vue |
| `components/action-menu-items/__tests__/remove.test.js` | Unit | 3 | action-menu-items/remove.vue |
| `components/action-menu-items/__tests__/patch-approve-btn.test.js` | Unit | 6 | action-menu-items/patch-approve-btn.vue |
| `components/action-menu-items/__tests__/patch-decline-btn.test.js` | Unit | 6 | action-menu-items/patch-decline-btn.vue |
| `components/action-menu-items/__tests__/manual-patch-action.test.js` | Unit | 5 | action-menu-items/manual-patch-action.vue |

### Tab Components (8 files, 33 tests)

| Test File | Type | Tests | Source File |
|-----------|------|-------|-------------|
| `components/__tests__/computer-tab.test.js` | Unit | 7 | components/computer-tab.vue |
| `components/__tests__/patch-installation-tab.test.js` | Unit | 2 | components/patch-installation-tab.vue |
| `components/__tests__/patch-affected-products-tab.test.js` | Unit | 4 | components/patch-affected-products-tab.vue |
| `components/__tests__/superseded-tab.test.js` | Unit | 3 | components/superseded-tab.vue |
| `components/superseded/__tests__/superseded.test.js` | Unit | 4 | superseded/superseded.vue |
| `components/superseded/__tests__/superseded-list.test.js` | Unit | 3 | superseded/superseded-list.vue |
| `components/superseded/__tests__/superseded-list-item.test.js` | Unit | 5 | superseded/superseded-list-item.vue |
| `components/__tests__/download-url-tab.test.js` | Unit | 5 | components/download-url-tab.vue |

### Form Components (4 files, 15 tests)

| Test File | Type | Tests | Source File |
|-----------|------|-------|-------------|
| `components/__tests__/manual-patch-form.test.js` | Unit | 5 | components/manual-patch-form.vue |
| `components/auto-patch-test/__tests__/auto-patch-test-form.test.js` | Unit | 4 | auto-patch-test/auto-patch-test-form.vue |
| `components/__tests__/confirm-publish-patch-modal.test.js` | Unit | 3 | components/confirm-publish-patch-modal.vue |
| `components/__tests__/patch-file-upload-btn.test.js` | Unit | 3 | components/patch-file-upload-btn.vue |

### Table Component (1 file, 11 tests)

| Test File | Type | Tests | Source File |
|-----------|------|-------|-------------|
| `components/__tests__/list-table-row.test.js` | Unit | 11 | components/list-table-row.vue |

### Analytics Components (10 files, 56 tests)

| Test File | Type | Tests | Source File |
|-----------|------|-------|-------------|
| `components/auto-patch-test/__tests__/analytics-tab.test.js` | Unit | 8 | auto-patch-test/analytics-tab.vue |
| `components/auto-patch-test/__tests__/automatic-patch-test-status.test.js` | Unit | 4 | auto-patch-test/automatic-patch-test-status.vue |
| `components/auto-patch-test/__tests__/patch-test-severity-distribution.test.js` | Unit | 3 | auto-patch-test/patch-test-severity-distribution.vue |
| `components/auto-patch-test/__tests__/patch-test-results-over-time.test.js` | Unit | 4 | auto-patch-test/patch-test-results-over-time.vue |
| `components/auto-patch-test/__tests__/auto-patch-test-deployments-drawer.test.js` | Unit | 10 | auto-patch-test/auto-patch-test-deployments-drawer.vue |
| `components/auto-patch-deployment/__tests__/analytics-tab.test.js` | Unit | 8 | auto-patch-deployment/analytics-tab.vue |
| `components/auto-patch-deployment/__tests__/overall-deployment-status.test.js` | Unit | 4 | auto-patch-deployment/overall-deployment-status.vue |
| `components/auto-patch-deployment/__tests__/patches-by-severity.test.js` | Unit | 3 | auto-patch-deployment/patches-by-severity.vue |
| `components/auto-patch-deployment/__tests__/patch-status-by-remote-office.test.js` | Unit | 4 | auto-patch-deployment/patch-status-by-remote-office.vue |
| `components/auto-patch-deployment/__tests__/auto-patch-deployment-drawer.test.js` | Unit | 7 | auto-patch-deployment/auto-patch-deployment-drawer.vue |

---

## Totals

| Category | Files Tested | Total Tests |
|----------|-------------|-------------|
| API + Config + Helpers (existing) | 1 | 154 |
| Composable | 1 | 5 |
| Views | 7 | 49 |
| Detail components | 6 | 47 |
| Action components | 9 | 52 |
| Tab components | 8 | 33 |
| Form components | 4 | 15 |
| Table component | 1 | 11 |
| Analytics components | 10 | 56 |
| **Grand Total** | **47** | **422** |

---

## Known Gaps

| Area | Why | Impact |
|------|-----|--------|
| Views template coverage (~55%) | Template slots, conditional UI rendering in `list.vue` and `auto-patch-test.vue` require deep mount with real FlotoCrudContainer | Low — logic is tested via method/computed tests |
| Highcharts chart rendering | Charts use DOM manipulation — jsdom can't render canvas | Low — `hasData` computed and data mapping are tested |
| FlotoCrudContainer integration | Globally stubbed — slot interactions not fully exercised | Medium — CRUD delegation tested via wrapper method calls |
| Bus event shortcuts (bindShortcut) | Requires simulating keyboard events through Bus emitter | Low — event registration/unregistration is tested |
