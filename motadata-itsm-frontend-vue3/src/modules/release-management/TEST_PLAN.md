# TEST_PLAN.md — release-management module

## Module Summary
Admin module for three CRUD lookup tables: Release Risk Types, Release Types, and Release Reason Types.
Each has a dedicated API file (SortBy + buildQualification pattern) and a list view using FlotoCrudContainer.
Main view guards by admin.release_management permission and refreshes state on route leave.

## File-by-File Plan

| File | Layer | Test Type | New/Update | Reason |
|------|-------|-----------|------------|--------|
| `config.js` | Config | Unit | New | Shape assertions |
| `release-management.js` | Module | Skip | — | Trivial BaseModule subclass |
| `release-management-routes.js` | Routes | Unit | New | redirect, breadcrumbKey, 3 children titleFn |
| `api/risk-type-api.js` | API | Unit | New | 4 exports, buildQualification branches, SortBy ordering |
| `api/release-type-api.js` | API | Unit | New | 4 exports, extra params spread |
| `api/reason-type-api.js` | API | Unit | New | 4 exports |
| `views/main.vue` | View | Component | New | hasPermission gate, 404 redirect, onBeforeRouteLeave fetch dispatch |
| `views/risk-type-list.vue` | View | Component | New | FlotoCrudContainer CRUD fn wiring |
| `views/release-type-list.vue` | View | Component | New | same pattern |
| `views/reason-type-list.vue` | View | Component | New | same pattern |

## Count Summary
| Type | Count |
|------|-------|
| Unit | 4 files |
| Component | 4 files |
| Skip | 1 file |
| **Total test files** | **8** |
