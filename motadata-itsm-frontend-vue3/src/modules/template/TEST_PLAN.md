# TEST_PLAN.md — template module

## Module Summary
Multi-module template management for request/problem/change/release templates. Includes per-module permission gates on the list view, a `beforeEnter` route guard, a complex form component with tab-based fields/tasks, and a task-list sub-component.

## File-by-File Plan

| File | Layer | Test Type | New/Update | Reason |
|------|-------|-----------|------------|--------|
| `config.js` | Config | Unit | New | Shape assertions |
| `template.js` | Module | Skip | — | Trivial BaseModule subclass |
| `template-routes.js` | Routes | Unit | New | `beforeEnter` guard (404 on invalid type), `titleFn` with `query.type`, 3 children |
| `templates-api.js` | API | Unit | New | 6 exports, `@api` alias, `isPortalLogin` branch, `buildQualifications` name/enabled filters |
| `views/main.vue` | View | Component | New | Trivial wrapper, just renders RouterView — sanity mount |
| `views/list.vue` | View | Component | New | Permission gates per module, `availableModules` build, `handleModuleChange`, CRUD fns |
| `views/create.vue` | View | Component | New | `cloningId` branch (loads + copies template), `createTemplate` navigate-back |
| `views/edit.vue` | View | Component | New | Loads template on mount → 404 on error, `updateTemplate` navigate-back |
| `components/template-form.vue` | Component | Component | New | `customFields` computed, `handleSubmit` Pick logic, `currentLoading`, tab switching |
| `components/task-list.vue` | Component | Component | New | `templateModuleName` computed, `handlecreateTask`, `editTask`, `bulkUpdateTask` payload |

## Count Summary
| Type | Count |
|------|-------|
| Unit | 3 files |
| Component | 7 files |
| Skip | 1 file |
| **Total test files** | **10** |
