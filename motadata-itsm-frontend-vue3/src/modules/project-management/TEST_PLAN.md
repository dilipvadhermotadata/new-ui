# Test Plan — project-management

Module: `src/modules/project-management/`
Date: 2026-05-05
Existing tests: none in module. The two associated Pinia stores (`src/state/project-type/`, `src/state/project-risk-type/`) and the data transformers (`src/data/project-management.js`, `src/data/qualification.js`) are already fully tested.

## Module summary

Admin sub-module for managing two CRUD entities:
- **Project Risk Types** (POST `/project/risktype/...`)
- **Project Types** (POST `/project/projecttype/...`)

The module is configured with `directRoutesAvailable: false`, so its routes are mounted under `/admin/...` by `admin-routes.js`. The route tree redirects the parent `/project-management` to `risk-type` and exposes two child routes with dynamic `titleFn` meta.

## File-by-file plan

| File | Layer | Test Type | New/Update | Reason |
|------|-------|-----------|------------|--------|
| `config.js` | config | Unit | New | 5-field shape, `directRoutesAvailable: false` |
| `project-management.js` | module class | Unit | New | BaseModule extension; routes override |
| `project-management-routes.js` | routes | Unit | New | Parent + 2 children, redirect target, `titleFn` meta |
| `project-management-api.js` | API | Unit | New | 8 exports — endpoints, payload transform, qualification building, sort + pagination |
| `views/main.vue` | view | Component | New | Trivial RouterView wrapper |
| `views/project-type-list.vue` | view | Component | New | CrudContainer wiring; AddForm + Item slot bindings |
| `views/risk-type-list.vue` | view | Component | New | Same shape as project-type-list |

## Integration scenarios (inside view component tests)

### project-type-list.vue / risk-type-list.vue
- `fetch-fn` callback is invoked with `(pageSize, offset)` and forwards to the right API with `{}` qualification args.
- `update-fn`, `create-fn`, `delete-fn` delegate to the matching API for the entity.
- `Item` slot binds `type="project_type"` (or `"project_risk"`), `use-color="true"`, and `hide-default-action`.
- AddForm trigger renders the `add_project_type` / `add_project_risk` translation key.

### API layer
- Qualification built only when `name`, `selectedName`, or `quals` is present.
- Default page size 1000, default offset 0; both flow through `params`.
- Response sorted by `objOrder` and mapped through the matching transform.
- Returned shape: `{ items, total }`.

## Files NOT tested

- `src/data/project-management.js` — already tested at `src/data/__tests__/project-management.test.js`.
- `src/data/qualification.js` — already tested.
- `src/state/project-type/*` and `src/state/project-risk-type/*` — already fully tested.
- Reused components (`organization/components/single-item.vue`, `change-management/components/single-entry-form.vue`, `components/sortable/sortable-list-item.vue`) — owned by other modules.

## Count summary

| Type | Count |
|------|-------|
| Unit | 4 |
| Component | 3 |
| **Total files** | **7** |
