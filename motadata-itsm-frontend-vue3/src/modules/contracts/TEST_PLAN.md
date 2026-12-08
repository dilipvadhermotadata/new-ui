# Contracts Module — Test Plan

## Module Summary
- **31 source files** (5 JS, 4 views, 22 components)
- **0 existing test files**
- **Estimated tests**: ~180+
- **Execution order**: Config → API → Helpers → Composable → Components → Views → Routes → Integration

---

## Coverage Summary

| File | Type | Current | Tests To Create |
|------|------|---------|-----------------|
| `config.js` | Config | 0% | `__tests__/unit/config.test.js` |
| `contracts-api.js` | API Layer | 0% | `__tests__/unit/contracts-api.test.js` |
| `contracts.js` | Module Entry | 0% | `__tests__/unit/contracts-module.test.js` |
| `contract-routes.js` | Routes | 0% | `__tests__/unit/contract-routes.test.js` |
| `helpers/table-columns.js` | Helper | 0% | `__tests__/unit/table-columns.test.js` |
| `composables/useInitContractModule.js` | Composable | 0% | `__tests__/unit/useInitContractModule.test.js` |
| `views/main.vue` | View | 0% | `__tests__/views/main.test.js` |
| `views/list.vue` | View | 0% | `__tests__/views/list.test.js` |
| `views/create.vue` | View | 0% | `__tests__/views/create.test.js` |
| `views/view.vue` | View | 0% | `__tests__/views/view.test.js` |
| `components/contract-form.vue` | Component | 0% | `__tests__/components/contract-form.test.js` |
| `components/detail.vue` | Component | 0% | `__tests__/components/detail.test.js` |
| `components/detail/detail.vue` | Component | 0% | `__tests__/components/detail-detail.test.js` |
| `components/detail/primary-row.vue` | Component | 0% | `__tests__/components/primary-row.test.js` |
| `components/detail/sidebar.vue` | Component | 0% | `__tests__/components/sidebar.test.js` |
| `components/detail/tags-row.vue` | Component | 0% | `__tests__/components/tags-row.test.js` |
| `components/detail/system-tags-row.vue` | Component | 0% | `__tests__/components/system-tags-row.test.js` |
| `components/action-menu.vue` | Component | 0% | `__tests__/components/action-menu.test.js` |
| `components/list-table-row.vue` | Component | 0% | `__tests__/components/list-table-row.test.js` |
| `components/bulk-actions.vue` | Component | 0% | `__tests__/components/bulk-actions.test.js` |
| `components/bulk-update-error-drawer.vue` | Component | 0% | `__tests__/components/bulk-update-error-drawer.test.js` |
| `components/renew-contract-btn.vue` | Component | 0% | `__tests__/components/renew-contract-btn.test.js` |
| `components/renewal-contracts-tab.vue` | Component | 0% | `__tests__/components/renewal-contracts-tab.test.js` |
| `components/child-contracts-tab.vue` | Component | 0% | `__tests__/components/child-contracts-tab.test.js` |
| `components/expiry-reminder-tab.vue` | Component | 0% | `__tests__/components/expiry-reminder-tab.test.js` |
| `action-menu-items/archive.vue` | Component | 0% | `__tests__/components/archive.test.js` |
| `action-menu-items/print.vue` | Component | 0% | `__tests__/components/print.test.js` |
| `action-menu-items/delete.vue` | Component | 0% | `__tests__/components/delete.test.js` |
| `action-menu-items/restore.vue` | Component | 0% | `__tests__/components/restore.test.js` |
| `action-menu-items/cancel-contract-btn.vue` | Component | 0% | `__tests__/components/cancel-contract-btn.test.js` |
| `action-menu-items/cancel-contract-drawer.vue` | Component | 0% | `__tests__/components/cancel-contract-drawer.test.js` |

---

## Test Files to Create

### Unit Tests (`__tests__/unit/`)
1. **config.test.js** — Verify config object structure and values (3 tests)
2. **contracts-api.test.js** — All 12 exported API functions: searchContractsApi, getContractsApi, getApi, createApi, updateApi, getRenewalContractsApi, getChildContractsApi, renewContractApi, deleteApi, bulkDeleteApi, bulkUnarchiveApi, bulkPermanentDeleteApi + buildQualifications (35 tests)
3. **contracts-module.test.js** — Module class instantiation, routes assignment (3 tests)
4. **contract-routes.test.js** — Route paths, names, meta, lazy loading (8 tests)
5. **table-columns.test.js** — Default columns, custom field mapping, frozen output (10 tests)
6. **useInitContractModule.test.js** — All store method calls via Promise.all (5 tests)

### Component Tests (`__tests__/components/`)
7. **contract-form.test.js** — Renders, formData computed, submit, parent selection, custom fields (12 tests)
8. **detail.test.js** — Contract loading, tabs, update, refresh, archive, error handling (18 tests)
9. **detail-detail.test.js** — Layout, edit subject, sidebar toggle, update resource (15 tests)
10. **primary-row.test.js** — Renders fields, emits change (6 tests)
11. **sidebar.test.js** — Renders fields, emits change, popup container (8 tests)
12. **tags-row.test.js** — Parent contract tag, tags picker, remove parent (6 tests)
13. **system-tags-row.test.js** — Status colors, tag rendering (6 tests)
14. **action-menu.test.js** — Dropdown open/close, cancel contract drawer, archive emit (8 tests)
15. **list-table-row.test.js** — All column renderers, vendor name computed, cancelled state (15 tests)
16. **bulk-actions.test.js** — Mode-based actions, delete/restore/archive calls (8 tests)
17. **bulk-update-error-drawer.test.js** — Open/close drawer, error list rendering (5 tests)
18. **renew-contract-btn.test.js** — Trigger drawer, form data pick, submit/cancel (8 tests)
19. **renewal-contracts-tab.test.js** — Renders list, fetch function (4 tests)
20. **child-contracts-tab.test.js** — Renders list, fetch function (4 tests)
21. **expiry-reminder-tab.test.js** — Form data from resource, disabled state, submit, cancel (8 tests)
22. **archive.test.js** — Trigger modal, confirm with/without handler, shortcut binding (6 tests)
23. **print.test.js** — Print URL computed, access token dependency (4 tests)
24. **delete.test.js** — Trigger modal, confirm with/without handler (5 tests)
25. **restore.test.js** — Trigger modal, confirm with/without handler (5 tests)
26. **cancel-contract-btn.test.js** — Form submit, child cancel toggle, processing guard (6 tests)
27. **cancel-contract-drawer.test.js** — Open/close, validation rules, form reset on close (7 tests)

### View Tests (`__tests__/views/`)
28. **main.test.js** — License check, permission check, init module, route leave cleanup (6 tests)
29. **list.test.js** — Renders, fetches contracts, columns, export, download (10 tests)
30. **create.test.js** — Renders form, submit flow, navigation on success (6 tests)
31. **view.test.js** — Next/prev navigation, bus events, delete handler (8 tests)

### Integration Tests (`__tests__/integration/`)
32. **contract-crud-flow.test.js** — Full CRUD lifecycle: list → create → view → edit → archive (12 tests)
33. **contract-detail-management-flow.test.js** — Detail view: tabs, renew, cancel, expiry (10 tests)

---

## Mocks Required Per Category

| Category | Required Mocks |
|----------|---------------|
| API tests | `@/api`, `@/utils/get-module-translator`, `@/data/contract`, `@/data/qualification`, `@ui` |
| Store/Composable tests | `@/state/*` (contract-type, department, etc.), `@/constants` |
| Component tests | `vue-router`, `@/composables/useI18n`, `@/state/modulesStore`, `@/state/auth/helpers`, `@/state/preference/helpers` |
| View tests | Above + `../contracts-api`, `../composables/useInitContractModule` |
| Integration tests | Only mock API layer, use real stores |

---

## Execution Order
1. config → 2. contracts-api → 3. contracts-module → 4. contract-routes → 5. table-columns → 6. useInitContractModule → 7. Components (simple → complex) → 8. Views → 9. Integration
