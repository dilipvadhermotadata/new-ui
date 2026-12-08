# Test Plan — `registry-template` Module

## Module Summary

Admin module for managing Windows registry templates used by the patch-deployment subsystem. A registry template carries a list of registry items (operation + key path + value), each with an associated dynamic-variable picker.

**Architecture (no store):**

- **Routes**: `admin.registry-template` (list) + `.create` + `.edit/:id` under a parent shell
- **Views**: `main.vue` (permission gate), `list.vue` (CRUD table), `create.vue`, `edit.vue`
- **Components**: `registry-template-form.vue`, `registry-item-list.vue`, `registry-item-form.vue`, `dynamic-veriable-drawer.vue`, `dynamic-variable-list.vue`
- **API**: `registry-template-api.js` with 6 exports (search/create/update/get/delete + dynamic-variable list)
- **Helpers**: `option-map.js` (3 enum-like option lists)
- **External deps (mocked at boundary)**: `@api`, `@data/registry-template`, `@data/qualification`, `usePreferenceComputed`, `useLicenseComputed`, `useModules`, `useI18n`

This module has **no Pinia store of its own** — components call API functions directly. There is no integration scope inside the module itself.

---

## File-by-File Plan

| File                                                          | Layer        | Test Type    | New/Update | Reason                                                                                                                                                                         |
| ------------------------------------------------------------- | ------------ | ------------ | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `config.js`                                                   | Module ID    | Unit (shape) | New        | Identity keys                                                                                                                                                                  |
| `registry-template-routes.js`                                 | Routes       | Unit         | New        | 1 parent + 3 children, names/paths, lazy components, breadcrumbKey meta                                                                                                        |
| `registry-template.js`                                        | Reg glue     | **Skip**     | —          | Trivial `BaseModule` glue                                                                                                                                                      |
| `registry-template-api.js`                                    | API          | Unit         | New        | All 6 exports — HTTP method/URL/payload/transform. `buildQualifications` is exercised through `registryTemplateSearchByApi` with each filter branch (name, selectedName, ids, excludedIds) |
| `helpers/option-map.js`                                       | Pure data    | Unit         | New        | 3 option arrays — text/key shape and concrete enum values                                                                                                                      |
| `components/form-components/registry-template-form.vue`       | Component    | Component    | New        | Props, `formValue` computed (`withSubmit` true vs false), `disable` computed (canEdit + props.disabled), submit emit forwarding, `defineExpose({ submit })`                    |
| `components/form-components/registry-item-list.vue`           | Component    | Component    | New        | `addRegistryItem` generates id and emits update:modelValue; `updateRegistryItem` replaces by id; `deleteRegistryItem` filters by id; cell renderers fall back to `'---'`        |
| `components/form-components/registry-item-form.vue`           | Component    | Component    | New        | `canShow*` computed for itemAction `add_key`/`delete_key` (hide all three sub-fields), watcher resets valueName/valueData when itemAction changes to add_key/delete_key, `handleDynamicVariableChange` calls resetForm |
| `components/form-components/dynamic-veriable-drawer.vue`      | Component    | Component    | New        | `trigger` no-ops when disabled (else opens drawer after timeout); `handleAddSelection` emits change with selected variableName and closes drawer                                |
| `components/form-components/dynamic-variable-list.vue`        | Component    | Component    | New        | columns shape; `getRegistryItems` delegates to `getRegistryDynamicVariableApi`; `selection-change` re-emit; `defineExpose({ refresh })`                                          |
| `views/main.vue`                                              | View shell   | Component    | New        | onMounted guards: missing PATCH+DEPLOYMENT → router.replace upgrade-plan; missing `admin.patch_management` → 404; success → renders FlotoModule + RouterView                  |
| `views/list.vue`                                              | View         | Component    | New        | tableColumns shape, search-input wires to refresh, `getRegistryTemplate` calls API with search term, `deleteRegistryTemplate` calls delete API, navigation via getModuleRoute  |
| `views/create.vue`                                            | View         | Component    | New        | Initial defaultData; `submitForm` invokes formRef.submit; `handleFormSubmitted` calls createRegistryTemplateApi + router.push; processing state cleared in finally              |
| `views/edit.vue`                                              | View         | Component    | New        | onSetup fetch by route.params.id: success populates defaultData, error replaces to 404; `isDisabled` from query OR prop; update flow + cancel link                              |

---

## Integration Scenarios

**None.** The module has no Pinia store; views consume imported API functions which are stubbed at the import boundary.

---

## Files NOT Tested

- `registry-template.js` — trivial `BaseModule` registration glue

---

## Count Summary

| Type            | Count |
| --------------- | ----- |
| Unit            | 4     |
| Component       | 9     |
| Integration     | 0     |
| **Total**       | **13** |

---

## Test Locations

```
src/modules/registry-template/__tests__/
  ├── config.test.js
  ├── registry-template-routes.test.js
  ├── registry-template-api.test.js
  ├── helpers/
  │   └── option-map.test.js
  ├── components/form-components/
  │   ├── registry-template-form.test.js
  │   ├── registry-item-list.test.js
  │   ├── registry-item-form.test.js
  │   ├── dynamic-veriable-drawer.test.js
  │   └── dynamic-variable-list.test.js
  └── views/
      ├── main.test.js
      ├── list.test.js
      ├── create.test.js
      └── edit.test.js
```
