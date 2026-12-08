# Status Module — Test Plan

**Module path:** `src/modules/status/`
**State path (already covered):** `src/state/status/__tests__/` (api, helpers, statusStore, index)

The status module is an admin-child module (`directRoutesAvailable: false`). Its routes are registered as children of `/admin` via `admin-routes.js`, not as top-level routes. The module exposes one parent route (`status`) with one child (`status-list`) and three sub-component variants for different ITSM modules (request/problem/task → generic, change/release → stage-grouped, asset/cmdb → with mapping drawer).

---

## 1. Module overview

| Aspect | Value |
|---|---|
| Source files | 15 (5 module-level + 2 views + 8 components) |
| Test files to create | 17 (5 unit + 10 component + 2 integration) |
| Total tests target | ~140-180 |
| Coverage target | >=80% lines per file |

---

## 2. Test file inventory

### Module-level unit tests — `src/modules/status/__tests__/`

| Test file | Source | Type | Focus |
|---|---|---|---|
| `status-module.test.js` | `status.js` | Unit (MANDATORY) | `instanceof BaseModule`, `getName()`, `getConfig()`, `getRoutePrefix()`, `getRouteNamePrefix()`, `getTranslationKey()`. Because `directRoutesAvailable: false`, `getRoutes()` returns `[]` while `this.routes` retains the raw array. `getRoute('list')` returns `{ name: 'admin.status.list' }`. |
| `config.test.js` | `config.js` | Unit (MANDATORY) | Per-key shape: `name='status'`, `translationKey='status-module'`, `routePrefix='status'`, `routeNamePrefix='admin.status'`, `directRoutesAvailable=false`. |
| `status-routes.test.js` | `status-routes.js` | Unit (MANDATORY) | One parent route with `path='status'`, async component, meta (`moduleName`, `breadcrumbKey`, `titleFn`). One child with `name='admin.status'`. `titleFn` returns `translator(config.name)` when no `route.query.type`; returns `'X management'` formatted output when type is set. |
| `status-api.test.js` | `status-api.js` | Unit (MANDATORY) | 4 exports: `createStatusApi` (POST + transformStatusForServer + then transformStatus + message), `removeStatusApi` (DELETE with id), `updateStatusApi` (PATCH + transforms + message), `updateStatusesApi` (PATCH bulk with `{id: {name, objOrder}}` shape and pluralized message). |
| `status-mapping-api.test.js` | `status-mapping-api.js` | Unit | 4 exports + 2 internal transforms via the public API: `getAssetCiStatusMappingApi` (POST search/byqual + offset/size params + `notify:false` + map transform), `createAssetCiStatusMappingApi` (POST asset-ci/statusmapping + then transform), `removeAssetCiStatusMappingApi` (DELETE), `updateAssetCiStatusMappingApi` (PATCH + transform). Mocked `generateId`. |

### View component tests — `src/modules/status/views/__tests__/`

| Test file | Source | Type | Focus |
|---|---|---|---|
| `main.test.js` | `views/main.vue` | Component | Mounts `<FlotoModule>` + `<RouterView>` stubs. `onBeforeRouteLeave` calls dynamic `fetch{Capitalize(query.type)}Status` method on `useStatusMethods()`; no-op when `query.type` is missing or matching method does not exist. |
| `list.test.js` | `views/list.vue` | Component | Permission-driven 404: invalid type → redirect; type set but missing module permission → redirect. `availableModules` reflects allowed modules array. Conditional render: CHANGE/RELEASE → ChangeStatuses; ASSET/CMDB → AssetStatuses; otherwise → Statuses. `handleModuleChange` calls `router.replace({query:{type}})` and updates local ref. |

### Component tests — `src/modules/status/components/__tests__/`

| Test file | Source | Type | Focus |
|---|---|---|---|
| `statuses.test.js` | `statuses.vue` | Component | `getStatuses` filters out `Not Started`/`Cancelled` for TASK only. `getSortableItems` excludes closed/resolved (case-insensitive `systemName`). `getBottomDisabledItems` keeps closed/resolved. `handleBulkUpdate` posts only `updatedItems` IDs and rolls back via `replaceAllItems(event.oldData)` on failure. `updateFn` triggers refresh when API returns `{default:true}`. `creatFn`/`removeFn` proxy to api with `props.moduleName`. |
| `change-statuses.test.js` | `change-statuses.vue` | Component | `availableStages` returns `releaseStages()` for RELEASE, otherwise `changeStages()`. Partition fns by `stage.key`: top-disabled (`order===-1 && !canDelete`), sortable (`order>=0 && canDelete`, sorted), bottom-disabled (`order!==-1 && !canDelete`). `handleCreateStatus` injects stage. Bulk update rollback via `replaceItem`. |
| `asset-statuses.test.js` | `asset-statuses.vue` | Component | `hasAssetModule`/`hasCmdbModule` from `useLicenseComputed`. Mapping drawer rendered only when both flags true. Bulk update rollback. `updateFn` refresh on `default:true`. |
| `disabled-item-list.test.js` | `disabled-item-list.vue` | Component | Renders one `StatusItem` per item. Emits `update` when child emits update. `decideUseSlaFn(index)` overrides `useSla` prop when truthy. `hideDefaultAction` propagates to child. |
| `status-form.test.js` | `status-form.vue` | Component | `defaultValue` watcher resets `status` while preserving default color. For REQUEST + no id, watcher mirrors `name` to `supportPortalStatusName`; for non-REQUEST or existing id it does NOT. `handleOpenChange(true)` resets form to default. `hide` clears form, closes popover. `onSubmit` emits `submit` with current value and closes. `popoverPlacement` switches between `bottomLeft` and `bottomRight` based on `isRtl`. **v-model bindings** — confirm `update:modelValue` on MInput name field, support-portal-name field, and ColorPicker. |
| `status-item.test.js` | `status-item.vue` | Component | REQUEST + canEdit shows StatusForm-wrapped edit button; non-REQUEST + canEdit shows direct edit button. Delete button rendered only when `canDelete && !default`. SLA + UC switches disabled when `systemName` is `Open`/`Closed`/`Resolved`. Default switch disabled when already default. `update` event payload merges `status` with new field for name/color/runSla/runUc/default. |
| `status-mapping-row.test.js` | `status-mapping-row.vue` | Component | Initial `editing` state is true when no id, false otherwise. `assetStatusValidation`/`ciStatusValidation` set `required=false, nonzero=false` when the other side is filled. `handleSave` calls `submitFn`, then `update`, then sets `editing=false`. `handleCancel` calls `remove()` only when no id; always sets `editing=false`. `handleRemove` calls `deleteFn` then `remove`. ASSET vs non-ASSET column ordering. |
| `asset-ci-status-mapping-drawer.test.js` | `asset-ci-status-mapping-drawer.vue` | Component | `title` switches per moduleName. `handleShowDrawer` calls `fetchAssetStatus`, `fetchCmdbStatus`, `getAssetCiStatusMappingApi` then opens drawer. `handleSubmit` routes to update when `data.id` present; otherwise create + refetch. `handleDelete` calls remove API. |

### Integration tests — `src/modules/status/__tests__/integration/`

| Test file | Real units | Mocked boundary | Coverage |
|---|---|---|---|
| `status-list-flow.test.js` | `views/list.vue` + `statuses.vue` + `status-form.vue` + `status-item.vue` + real `status-api.js` + real `state/status/api.js` | HTTP (`@/api`) | Tab switch → fetch → submit form → create API → list refresh |
| `asset-status-mapping-flow.test.js` | `asset-statuses.vue` + `asset-ci-status-mapping-drawer.vue` + `status-mapping-row.vue` + real `status-mapping-api.js` | HTTP (`@/api`) | Open drawer → fetch mappings → save row → mapping list updates |

---

## 3. Layout

```
src/modules/status/
├── __tests__/
│   ├── status-module.test.js
│   ├── status-routes.test.js
│   ├── status-api.test.js
│   ├── status-mapping-api.test.js
│   ├── config.test.js
│   ├── TEST_PLAN.md
│   └── integration/
│       ├── status-list-flow.test.js
│       └── asset-status-mapping-flow.test.js
├── views/__tests__/
│   ├── main.test.js
│   └── list.test.js
└── components/__tests__/
    ├── statuses.test.js
    ├── change-statuses.test.js
    ├── asset-statuses.test.js
    ├── disabled-item-list.test.js
    ├── status-form.test.js
    ├── status-item.test.js
    ├── status-mapping-row.test.js
    └── asset-ci-status-mapping-drawer.test.js
```

---

## 4. Quick commands

```bash
# Run all status module tests
npx vitest run src/modules/status

# Run a single test file
npx vitest run src/modules/status/__tests__/status-api.test.js --reporter=verbose

# Coverage scoped to status module only
npx vitest run --coverage src/modules/status

# Open the HTML coverage report
xdg-open coverage/index.html
```

---

## 5. Coverage summary (last run)

170 tests across 17 files, all passing.

| File | Stmts | Branch | Funcs | Lines |
|---|---|---|---|---|
| `config.js` | 100% | 100% | 100% | 100% |
| `status.js` | 100% | 100% | 100% | 100% |
| `status-routes.js` | 100% | 100% | 33% | 100% |
| `status-api.js` | 100% | 100% | 100% | 100% |
| `status-mapping-api.js` | 100% | 100% | 100% | 100% |
| `views/main.vue` | 100% | 100% | 100% | 100% |
| `views/list.vue` | 100% | 100% | 100% | 100% |
| `components/disabled-item-list.vue` | 100% | 100% | 100% | 100% |
| `components/status-form.vue` | 91.8% | 92.0% | 69.2% | 91.8% |
| `components/status-item.vue` | 100% | 100% | 87.5% | 100% |
| `components/statuses.vue` | 97.4% | 100% | 81.8% | 97.4% |
| `components/change-statuses.vue` | 82.6% | 100% | 53.3% | 82.6% |
| `components/asset-statuses.vue` | 93.9% | 100% | 87.5% | 93.9% |
| `components/status-mapping-row.vue` | 100% | 100% | 28.6% | 100% |
| `components/asset-ci-status-mapping-drawer.vue` | 100% | 100% | 71.4% | 100% |
| **Module total** | **96.2%** | **98.9%** | **68.5%** | **96.2%** |

The function-coverage gaps are the lazy-load `() => import('./views/...')` callbacks on routes (counted as functions but not invoked outside the runtime router) and a handful of action callbacks rendered only when slot props are exercised at runtime.

---

## 6. Files NOT tested (intentional)

| File | Reason |
|---|---|
| `src/state/status/api.js` | Already covered in `src/state/status/__tests__/api.test.js` |
| `src/state/status/helpers.js` | Already covered in `src/state/status/__tests__/helpers.test.js` |
| `src/state/status/statusStore.js` | Already covered in `src/state/status/__tests__/statusStore.test.js` |
| `src/state/status/index.js` | Already covered in `src/state/status/__tests__/index.test.js` |
