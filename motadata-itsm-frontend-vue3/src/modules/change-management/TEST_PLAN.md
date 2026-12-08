# Change Management — Test Plan

Module location: `src/modules/change-management/`

Manages four parallel entity types via admin CRUD list views: **Risk Type**, **Change Type**, **Reason Type**, **Target Environment**.

## File-by-file plan

| File                                    | Layer        | Test Type | New/Update | Reason                                                                                                          |
| --------------------------------------- | ------------ | --------- | ---------- | --------------------------------------------------------------------------------------------------------------- |
| `change-management.js`                  | Module class | Unit      | New        | `BaseModule` subclass — verify constructor wires `config.name` and routes                                       |
| `change-management-routes.js`           | Routes       | Unit      | New        | Parent + 4 children paths/names, lazy components, redirect target, titleFn output                               |
| `change-management-api.js`              | API          | Unit      | New        | 16 exports (4 entities × 4 ops): URL, method, payload shape, qual structure, transform, sort, notify suppressor |
| `config.js`                             | Config       | Unit      | New        | Shape assertion — 5 keys                                                                                        |
| `views/main.vue`                        | View         | Component | New        | Permission redirect to 404, RouterView render, `onBeforeRouteLeave` invokes correct fetcher per type            |
| `views/risk-type-list.vue`              | View         | Component | New        | `FlotoCrudContainer` wired to risk-type API quartet                                                             |
| `views/change-type-list.vue`            | View         | Component | New        | Same CRUD wiring, change-type API quartet                                                                       |
| `views/reason-type-list.vue`            | View         | Component | New        | Same CRUD wiring, reason-type API quartet                                                                       |
| `views/target-environment-list.vue`     | View         | Component | New        | Same CRUD wiring, target-environment API quartet (no color)                                                     |
| `components/single-entry-form.vue`      | Component    | Component | New        | Props/emits, `defaultValue` watch resets `formData`, `isOpen` reset, RTL placement, submit emits and hides      |

## Integration scenarios

None at module level. Entity stores (`risk-type`, `reason-type`, `change-type`) already have integration coverage in their own state directories. The module only orchestrates; testing each view's CRUD wiring as a component is sufficient.

## Files NOT tested

None — every file in the module is in scope.

## Counts

| Type        | Count  |
| ----------- | ------ |
| Unit        | 4      |
| Component   | 6      |
| Integration | 0      |
| **Total**   | **10** |
