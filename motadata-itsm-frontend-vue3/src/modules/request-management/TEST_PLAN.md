# TEST_PLAN.md — request-management module

## Module Summary
Admin module covering priority matrix configuration, feedback settings, email command settings, and source management (hierarchical CRUD list). Two API files; five views; no dedicated state directory (uses shared state helpers).

## File-by-File Plan

| File | Layer | Test Type | New/Update | Reason |
|------|-------|-----------|------------|--------|
| `config.js` | Config | Unit | New | Shape assertions |
| `request-management.js` | Module | Skip | — | Trivial BaseModule subclass |
| `request-management-routes.js` | Routes | Unit | New | redirect, 4 children, dynamic `titleFn` with `moduleName` param |
| `request-management-api.js` | API | Unit | New | 2 exports, `@api` alias, `getPriorityMatrixsApi` + `updatePriorityMatrixApi` |
| `source-api.js` | API | Unit | New | 5 exports, `isLoggedIn` branch, quals/params spread, SortBy ordering |
| `views/main.vue` | View | Component | New | Permission gate → 404 redirect, `setCurrentModule`, `$route.fullPath` in template |
| `views/priority-matrix-page.vue` | View | Component | New | `currentMatrixItem()`, `handleChange()`, `updatePreference()`, multi-API fetches |
| `views/feedback-setting.vue` | View | Component | New | Load on mount, `updateFeedbackSetting()`, 4 toggle switches |
| `views/email-command-settings.vue` | View | Component | New | `content` computed from `emailCommand`, `handleSubmit()` + processing state |
| `views/source-list.vue` | View | Component | New | HierarchyExplorer CRUD fns, `updateFn` default-propagation logic |

## Count Summary
| Type | Count |
|------|-------|
| Unit | 4 files |
| Component | 5 files |
| Skip | 1 file |
| **Total test files** | **9** |
