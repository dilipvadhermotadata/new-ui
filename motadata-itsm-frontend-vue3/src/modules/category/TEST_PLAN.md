# Test Plan — `category` Module

## Module Summary

Admin module for managing hierarchical categories scoped to a specific ITSM module (Request, Problem, Change, Release, Asset). The list view tabs between modules, presents an infinite tree of categories, supports inline rename, drag/drop sort, color picker, MSP company-wise prefix mapping, and bulk import.

**Architecture:**

- **Routes**: 1 parent (`/category`) + 1 child (`admin.category`); `beforeEnter` guard whitelists `?type=` query
- **Views**: `main.vue` (router shell) + `category-list.vue` (the list)
- **Components**: 6 components — drawer for create/edit, sort drawer, tree-item, category-item, company-wise mapping (parent + item)
- **API**: `category-api.js` with 7 exports + `transformKeyword` helper
- **External deps (mocked at boundary)**: `useCategoryMethods`/`useCategoryConfigMethods`, `usePreferenceComputed`, `useMspConfigComputed`, `getCompaniesApi`, `getCategoryKeywordsApi`, `useModules`, transformer + qualification builders

**Existing tests:** `src/state/category/__tests__/` already covers `categoryStore`, `helpers`, `api`, and `index`. No state work needed.

---

## File-by-File Plan

| File                                            | Layer        | Test Type    | New/Update | Reason                                                                                                                               |
| ----------------------------------------------- | ------------ | ------------ | ---------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `config.js`                                     | Module ID    | Unit (shape) | New        | Identity keys                                                                                                                        |
| `category.js`                                   | Reg glue     | **Skip**     | —          | Trivial `BaseModule` glue                                                                                                            |
| `category-routes.js`                            | Routes       | Unit         | New        | `beforeEnter` redirects unknown `?type` to 404, dynamic `titleFn(route, translator)` meta, lazy-loaded children                      |
| `category-api.js`                               | API          | Unit         | New        | 7 exports + `transformKeyword` — qual builder branches (name/selectedName/quals), `isPublic` path, sort-by-objOrder, payload shape  |
| `components/tree-item.vue`                      | Component    | Component    | New        | FlotoDot color binding, item title, slot pass-through, remove emit                                                                   |
| `components/category-item.vue`                  | Component    | Component    | New        | hasClickListener, InlineEdit change → update emit, FlotoDeleteBtn shows when canDelete, switch toggles disabled, slot guard          |
| `components/sort-drawer.vue`                    | Component    | Component    | New        | watch initializes sortedChildren from prop, root vs children submit branches, calls updateCategoriesApi, hide flow on success        |
| `components/category-drawer.vue`                | Component    | Component    | New        | Header branch (add/edit/sub-category), validationRules computed, submit picks create/update API, MSP-only company-wise field, prefix `resolveKeywords` regex |
| `components/company-wise-category-item.vue`    | Component    | Component    | New        | prefixValueComputed bridges to update fn, companyCategoryPrefixValidationRules, resolvePrefixKeywords + correction map               |
| `components/company-wise-category-mapping.vue` | Component    | Component    | New        | companyWisePrefixMapping bridges to emit, getUpdatedCompanyOptions REQUEST + SERVICE_CATALOG branches, companies fetched on setup    |
| `views/main.vue`                                | View         | Component    | New        | onMounted fetches config, onBeforeRouteLeave fetches categories+config (with REQUEST default)                                        |
| `views/category-list.vue`                       | View         | Component    | New        | created()-block license gate (5 modules → 404 redirects), search, module change, getCategories flow, sort drawer wiring, archive    |

---

## Integration Scenarios

**None at the module level.** Store + helpers integration is covered by `src/state/category/__tests__/`.

---

## Files NOT Tested

- `category.js` — trivial `BaseModule` registration glue

---

## Count Summary

| Type            | Count |
| --------------- | ----- |
| Unit            | 3     |
| Component       | 8     |
| Integration     | 0     |
| **Total**       | **11** |

---

## Test Locations

```
src/modules/category/__tests__/
  ├── config.test.js
  ├── category-routes.test.js
  ├── category-api.test.js
  ├── components/
  │   ├── tree-item.test.js
  │   ├── category-item.test.js
  │   ├── sort-drawer.test.js
  │   ├── category-drawer.test.js
  │   ├── company-wise-category-item.test.js
  │   └── company-wise-category-mapping.test.js
  └── views/
      ├── main.test.js
      └── category-list.test.js
```
