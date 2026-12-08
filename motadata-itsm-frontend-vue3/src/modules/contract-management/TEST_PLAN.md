# TEST_PLAN.md — contract-management module

## Module Summary

Admin module for managing Contract Types (CRUD list). No separate state directory — all API calls go through the module-level API directly. No existing tests anywhere.

## File-by-File Plan

| File | Layer | Test Type | Status | Reason |
|------|-------|-----------|--------|--------|
| `contract-management-api.js` | API | Unit | New | 4 exports, `filter.name`/`filter.ids` branches, sort param, `@data/contract` transformer wiring |
| `contract-management-routes.js` | Route | Unit | New | Parent `titleFn` AND child `breadcrumbKey` are both functions (both dynamic) |
| `views/contract-type-list.vue` | Component | Component | New | CRUD prop wiring, sort arg passing, 3-column table |
| `views/main.vue` | Component | Component | New | 2 permission conditions — module check (→ 404) + license check (→ upgrade-plan) |
| `contract-management.js` | Module reg | Skip | — | Trivial BaseModule subclass, zero logic |
| `config.js` | Config | Skip | — | Pure static object |

## Integration Scenarios

- `contract-type-list.vue` wires CRUD directly to module-level API (no store)
- `main.vue` has two sequential permission gates with different redirect targets

## Test File Locations

| Test File | Source |
|-----------|--------|
| `__tests__/contract-management-api.test.js` | `contract-management-api.js` |
| `__tests__/contract-management-routes.test.js` | `contract-management-routes.js` |
| `__tests__/views/contract-type-list.test.js` | `views/contract-type-list.vue` |
| `__tests__/views/main.test.js` | `views/main.vue` |

## Count Summary

| Type | Count |
|------|-------|
| Unit | 2 files |
| Component | 2 files |
| **Total** | **4 files, ~55 tests** |
