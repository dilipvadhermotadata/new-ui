# TEST_PLAN.md — business-service module

## Module Summary

Admin module for managing Business Services (CRUD list). State layer (`src/state/business-service/`) is **already fully tested**. This plan covers the module layer only.

## File-by-File Plan

| File | Layer | Test Type | Status | Reason |
|------|-------|-----------|--------|--------|
| `business-service-api.js` | API | Unit | New | 4 exports + transformer, filter/pagination branches, response transform |
| `business-service-routes.js` | Route | Unit | New | Dynamic `titleFn` meta worth asserting |
| `views/list.vue` | Component | Component | New | Props forwarded to FlotoCrudContainer, searchTerm filter wiring |
| `views/main.vue` | View | Component | New | 3-condition permission check + route leave guard |
| `business-service.js` | Module reg | Skip | — | Trivial class instantiation, zero logic |
| `config.js` | Config | Skip | — | Pure static object |

## Integration Scenarios

- `list.vue` delegates CRUD functions to the module-level API, not the state store
- `main.vue` permission logic runs synchronously during component setup (no async init)

## Test File Locations

| Test File | Source |
|-----------|--------|
| `__tests__/business-service-api.test.js` | `business-service-api.js` |
| `__tests__/business-service-routes.test.js` | `business-service-routes.js` |
| `__tests__/views/list.test.js` | `views/list.vue` |
| `__tests__/views/main.test.js` | `views/main.vue` |

## Count Summary

| Type | Count |
|------|-------|
| Unit | 2 files |
| Component | 2 files |
| **Total** | **4 files, ~45 tests** |
