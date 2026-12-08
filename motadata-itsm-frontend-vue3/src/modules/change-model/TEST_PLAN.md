# TEST_PLAN.md — change-model module

## Module Summary
Admin module for managing state transition models across ITSM modules (request, problem, change, release, service-catalog). Key complexity: per-module permission gates in list.vue and change-model-form.vue, support data fetching, cloning support in create view (via `route.query.cloningId`), license check in edit view (upgrade-plan redirect), and a form with multi-state-transition builder plus qualification lists.

## File-by-File Plan

| File | Layer | Test Type | New/Update | Reason |
|------|-------|-----------|------------|--------|
| `config.js` | Config | Unit | New | Shape assertions on 5 properties |
| `change-model.js` | Module | Skip | — | Trivial BaseModule subclass |
| `change-model-routes.js` | Routes | Unit | New | 3 children with breadcrumbKey in each |
| `change-model-api.js` | API | Unit | New | 7 exports: getSupportDataApi, createChangeModelApi, getChangeModelApi, getChangeModelsApi, updateChangeModelApi, toggleEnableApi, deleteChangeModelApi — with internal transforms, qual building, and toggle pattern |
| `views/main.vue` | View | Component | New | Minimal: setCurrentModule call on modulesStore |
| `views/list.vue` | View | Component | New | Per-module permission gates, currentModule init, canCreate computed, getAll/deleteItem/updateItem functions |
| `views/create.vue` | View | Component | New | Cloning branch (route.query.cloningId fetches then prefills), handleModuleChange, handleSave navigates |
| `views/edit.vue` | View | Component | New | getSla on mount, license check → upgrade-plan redirect, 404 on error, handleSave |
| `components/change-model-form.vue` | Component | Component | New | Permission checks per module, showModuleSelection computed, qualificationOptions, resetFormData, triggerSubmit → handleSubmit emits save |

## Integration Scenarios
- `list.vue` permission gate: request/problem/change/release module redirects to 404 if matching allowed-module missing
- `create.vue` cloningId: if query.cloningId present, getChangeModelApi is called first, then getSupportDataApi
- `edit.vue` license path: if customSLA not in license AND canEdit AND no parentId → redirect to upgrade-plan

## Files NOT Tested
- `change-model.js` — trivial registration glue (BaseModule subclass)

## Count Summary
| Type | Count |
|------|-------|
| Unit | 4 files |
| Component | 5 files |
| Skip | 1 file |
| **Total test files** | **9** |
