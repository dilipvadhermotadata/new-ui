# auto-ticket-create — TEST_PLAN.md

## Module Summary

CRUD module for scheduled auto-incident-ticket creation (one-shot or recurring).
6 module files + 1 already-tested data transformer. No Pinia store of its own —
relies on the global `form` store helpers (`useFormComputed` + `useInitFormStores`),
`useModulesStore`, `useI18n`, and the shared API client. Closely mirrors the
`auto-task-create` module (already tested).

## File-by-File Plan

| # | File | Layer | Test Type | New/Update | Reason |
|---|------|-------|-----------|------------|--------|
| 1 | `auto-ticket-create-api.js` | API | Unit | New | 6 exports → assert HTTP method/URL/payload + response transforms |
| 2 | `auto-ticket-create-routes.js` | Routes | Unit | New | Parent + 3 child routes (`list`, `create`, `edit/:id`), lazy components, breadcrumb meta |
| 3 | `auto-ticket-create.js` | Module class | Unit | New | `BaseModule` extension — `name`, `routes`, `directRoutesAvailable: false` → `getRoutes()` returns `[]` |
| 4 | `config.js` | Config | Unit | New | Shape-only (5 keys, `directRoutesAvailable: false`) |
| 5 | `views/main.vue` | View shell | Component | New | `setCurrentModule('auto-ticket-create')` on mount, RouterView render |
| 6 | `views/list.vue` | View | Component | New | Renders `FlotoCrudContainer` with 7 columns; fetch/delete/update wire to API |
| 7 | `views/create.vue` | View | Component | New | Submit → `createAutoTicketCreateApi` → navigate back; `processing` toggles |
| 8 | `views/edit.vue` | View | Component | New | Mounted fetch by id; success populates form, failure → `404`; submit → `updateAutoTicketCreateApi` |
| 9 | `components/auto-ticket-create-form.vue` | Form | Component | New | Conditional render on loading, throws if `customFields` lookup fails, emits `submit`, `handleChange` merges, requester-id mapping |
| 10 | `components/schedule-form.vue` | Form | Component | New | Frequency conditionals (5 inputs), options for survey/patch/default, frequency `watch` resets fields |

## Files NOT Tested

| File | Reason |
|------|--------|
| `src/data/auto-ticket-create.js` | Already covered by `src/data/__tests__/auto-ticket-create.test.js` |

## Integration Scenarios

None. The module owns no Pinia store; views are sufficiently exercised at the
component layer with the API mocked. Crossing into integration would duplicate
existing form-store integration coverage.

## Count Summary

| Type | Count |
|------|-------|
| Unit | 4 |
| Component | 6 |
| Integration | 0 |
| **Total new files** | **10** |

## Locations

- Module-level tests → `src/modules/auto-ticket-create/__tests__/`
- Component tests → `src/modules/auto-ticket-create/components/__tests__/`
- View tests → `src/modules/auto-ticket-create/views/__tests__/`
