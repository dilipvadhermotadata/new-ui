# TEST_PLAN.md — scenario module

## Module Summary
CRUD module for automation scenarios. No Pinia store — all state is local `ref()` in views.
The form component uses `useWorkflowPickerDataLoader` (loads action/qualification pickers),
`ActionList`, and `QualificationList`. The create view supports cloning and module-switching.
The main view has two permission branches (automation vs service_catalog) plus a license gate.

## File-by-File Plan

| File | Layer | Test Type | Action | Reason |
|------|-------|-----------|--------|--------|
| `config.js` | Config | Unit | New | Shape assertions on exported object |
| `scenario-routes.js` | Routes | Unit | New | Route structure (no titleFn) |
| `scenario-api.js` | API | Unit | New | 8 exports with transforms, qualifications, URL construction |
| `scenario.js` | Glue | Skip | — | Trivial `extends BaseModule` registration |
| `components/scenario-form.vue` | Component | Component | New | Props, computeds, handleSubmit, useWorkflowPickerDataLoader mock |
| `views/main.vue` | View | Component | New | License gate, two permission branches, setCurrentModule, $route.fullPath |
| `views/list.vue` | View | Component | New | currentModule derivation, tableColumns, CRUD handlers, parentModule prop |
| `views/create.vue` | View | Component | New | backRoute computed, cloning branch, handleModuleChange, handleSave |
| `views/edit.vue` | View | Component | New | getScenarioApi on mount, 404 on reject, handleSave, processing |

## Test Files to Create

```
src/modules/scenario/__tests__/config.test.js
src/modules/scenario/__tests__/scenario-routes.test.js
src/modules/scenario/__tests__/scenario-api.test.js
src/modules/scenario/components/__tests__/scenario-form.test.js
src/modules/scenario/views/__tests__/main.test.js
src/modules/scenario/views/__tests__/list.test.js
src/modules/scenario/views/__tests__/create.test.js
src/modules/scenario/views/__tests__/edit.test.js
```

## Count Summary

| Type | Count | Est. Tests |
|------|-------|-----------|
| Unit | 3 | ~43 |
| Component | 5 | ~52 |
| **Total** | **8** | **~95** |
