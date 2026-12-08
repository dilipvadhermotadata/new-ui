# TEST_PLAN.md — response-template module

## Module Summary
Thin admin CRUD module with no Pinia store. All state is local `ref()` in views.
The container view delegates CRUD to `FlotoCrudContainer`. The form component is a
pure display component with no computed logic.

## File-by-File Plan

| File | Layer | Test Type | Action | Reason |
|------|-------|-----------|--------|--------|
| `config.js` | Config | Unit | New | Shape assertions on exported object |
| `response-template-routes.js` | Routes | Unit | New | Route structure + `titleFn` branch |
| `response-template-api.js` | API | Unit | New | 5 exports, transforms, qualifications, query params |
| `response-template.js` | Glue | Skip | — | Trivial `extends BaseModule` registration |
| `components/response-template-form.vue` | Component | Component | New | Props, `insertKeywordForContent`, `contentKeywordSelectorHide` |
| `views/main.vue` | View | Component | New | Permission gate → 404 redirect; `$route.fullPath` via `global.mocks` |
| `views/response-template-container.vue` | View | Component | New | Table columns, CRUD handlers, `addResponseTemplate` adds `enabled: true` |
| `views/create.vue` | View | Component | New | `handleSave` calls API + navigates; `processing` clears via `.finally()` |
| `views/edit.vue` | View | Component | New | `getResponseTemplateApi` on mount, 404 on reject, `handleSave`, `processing` |

## Test Files to Create

```
src/modules/response-template/__tests__/config.test.js
src/modules/response-template/__tests__/response-template-routes.test.js
src/modules/response-template/__tests__/response-template-api.test.js
src/modules/response-template/components/__tests__/response-template-form.test.js
src/modules/response-template/views/__tests__/main.test.js
src/modules/response-template/views/__tests__/response-template-container.test.js
src/modules/response-template/views/__tests__/create.test.js
src/modules/response-template/views/__tests__/edit.test.js
```

## Count Summary

| Type | Count | Est. Tests |
|------|-------|-----------|
| Unit | 3 | ~34 |
| Component | 5 | ~38 |
| **Total** | **8** | **~72** |
