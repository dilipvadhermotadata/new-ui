# Packages Module — Test Plan

**Module:** `src/modules/packages/`
**Pinia store:** None (state lives in component refs)
**Existing tests:** None
**Generated:** 2026-05-05

---

## Module summary

Manages deployment package definitions (MSI/EXE/Script/Application/Zip) across Windows/Mac/Linux platforms. Supports shared directory or local file upload, pre/post deployment actions, vendor association, and architecture validation.

---

## File-by-file matrix

| # | File | Layer | Test Type | New/Update | Reason |
|---|------|-------|-----------|------------|--------|
| 1 | `packages.js` | Module entry | Skip | — | Trivial registration glue |
| 2 | `packages-routes.js` | Routes | Skip | — | Static route definitions, no dynamic meta/guards |
| 3 | `config.js` | Config | Unit (optional) | New | Shape-only assertion (5 keys) |
| 4 | `packages-api.js` | API | Unit | New | 5 exports + private `buildQualifications`; mock `@/api`, `@/data/qualification`, `@/data/packages` |
| 5 | `helpers/option-map.js` | Helpers | Unit | New | 5 pure exports returning option arrays |
| 6 | `views/main.vue` | View | Component | New | License + permission gate redirect logic |
| 7 | `views/list.vue` | View | Integration | New | Mounts FlotoCrudContainer + real API calls (mocked HTTP), search, vendor lookup |
| 8 | `views/create.vue` | View | Integration | New | Mounts real PackagesForm, submits via createPackagesApi, navigation on success |
| 9 | `views/edit.vue` | View | Integration | New | Loads on mount, redirects to 404 on error, update path, `disabled` prop + query |
| 10 | `components/form-components/packages-form.vue` | Component | Component | New | 6 computed branches (file type, OS, arch validation, allowed extensions), 3 handlers, multiple v-if templates |
| 11 | `components/form-components/path-entry-form.vue` | Component | Component | New | Popover form, watch on defaultValue, focus on show, hide/submit emits |
| 12 | `components/form-components/pre-post-installation-input.vue` | Component | Component | New | v-model wrapper around MultipleFormItems, slot rendering |
| 13 | `components/form-components/pre-post-installation-item-row.vue` | Component | Component | New | Props rendering, actionType label switch, isRtl style branch |
| 14 | `components/form-components/shared-directory-paths.vue` | Component | Component | New | Add/remove paths, copy-to-clipboard, disabled guard, maxRow hides add |

---

## Test scenarios per file

### Unit — `packages-api.js`

- `packagesSearchByApi`
  - calls correct URL `/deployment/packages/search/byqual` with POST
  - omits `qualDetails` when no filter fields present
  - builds qualification when `displayName`, `selectedName`, `ids`, or `excludedIds` provided
  - default offset/size (0/1000) when not passed
  - applies `additionalParams` to query string
  - maps `objectList` through `transformPackages` and returns `{items, total}`
  - returns empty items when `objectList` is undefined
- `getPackagesApi(id)` — GET `/deployment/packages/{id}` then `transformPackages`
- `createPackagesApi(data)` — POST with transformed body and success message
- `updatePackagesApi(data)` — PATCH `/deployment/packages/{id}` with transformed body
- `deletePackagesApi(id)` — DELETE with success message

### Unit — `helpers/option-map.js`

- `packageFileTypeOptions()` returns 5 entries (msi, exe, script, application, zip) with correct text/value
- `userTypeOptions()` returns 2 entries (current_user, system_user)
- `packagesLocationTypeOptions()` returns 2 entries (shared_directory, local_computer)
- `packageOsPlatformOptions()` returns 3 entries (windows, mac, unix) with translated labels
- `deployActionOptions()` returns 2 entries (install, uninstall)

### Unit — `config.js`

- exports object with `name='packages'`, `translationKey='packages-module'`, `routePrefix='packages'`, `routeNamePrefix='admin.packages'`, `directRoutesAvailable=false`

### Component — `views/main.vue`

- redirects to `upgrade-plan` when DEPLOYMENT not in availableModules
- redirects to `404` when `admin.deployment` not in myAllowedModules
- sets hasPermission=true and renders `<RouterView>` when both pass
- handles undefined `availableModules` (defaults to empty array)

### Component — `packages-form.vue`

- Props: applies `defaultValue` and `disabled` correctly
- emits `submit` with form data when submitted
- emits `update:modelValue` on internal change
- `packageFileType` computed:
  - windows → only msi/exe/script/zip
  - mac → only script/application/zip
  - unix → only script/application/zip
  - other → all 5
- `architectureValidation` requires when fileType !== 'script'
- `commandArgumentValidation` requires when fileType !== 'script'
- `mspArgumentsValidation` requires when uploaded file extension is `.zip`
- `commandLabel` returns `command_argument` for windows/application, `command` otherwise
- `allowedExtensionsforPackage`:
  - windows + msi → ['msi', 'msp']
  - windows + exe → ['exe']
  - windows + script → ['bat', 'vbs', 'ps1']
  - mac + application → ['dmg', 'pkg']
  - unix + application → ['rpm', 'deb']
  - default → []
- `handleTypeChange('windows')` resets to msi default
- `handleTypeChange('mac')` resets to script default and preserves displayName
- `handleFileTypeChange()` clears files, sharedDriveFilePathSet, both action commands and bumps `renderCount`
- `handleFileLocationChange()` clears files and sharedDriveFilePathSet
- `submit()` exposed via defineExpose calls form.submit()

### Component — `path-entry-form.vue`

- renders trigger and heading slots
- emits `submit` with formData on form submit, then closes popover
- watch on `defaultValue` updates internal formData
- emits `hide` when popover hides and resets formData
- shows update label when `formData.id` exists, add label otherwise
- focus called on inputRef after show timeout

### Component — `pre-post-installation-input.vue`

- renders MultipleFormItems with v-model
- slot `add-item` triggers add
- emits `update:modelValue` with new array on add
- modelValue defaults to `[]` when null/undefined

### Component — `pre-post-installation-item-row.vue`

- renders deploy action radio with `deployActionOptions`
- shows `proceed_installation_if_configuration_fails` label when actionType='pre_installation'
- shows `proceed_next_task_if_configuration_fails` label when actionType='post_installation'
- isRtl=true positions error note on left, false on right
- exit code is numeric, file upload accepts vbs/ps1/bat
- delete trigger calls `remove` prop

### Component — `shared-directory-paths.vue`

- renders PatchEntryForm when maxRow=false, hides when maxRow=true
- renders rows from modelValue
- handleAddPatch emits `update:modelValue` with appended path
- handelRemove emits `update:modelValue` without target index
- handelRemove no-op when disabled
- copyAction copies item to clipboard and sets copied=true
- copyAction no-op when disabled
- columns array has path + action columns

### Integration — `views/list.vue`

- Mounts AdminPage + FlotoCrudContainer (real)
- fetch calls `packagesSearchByApi` with `displayName` from search box
- when items returned, calls `getVendorCatalogsApi` with collected vendorIds
- delete invokes `deletePackagesApi`
- inline update invokes `updatePackagesApi`
- search input change refreshes list
- table renders `---` for missing version/architecture/fileType/vendor

### Integration — `views/create.vue`

- mounts real PackagesForm with default `fileType='msi'`, `fileLocation='shared_directory'`, `osPlatform='windows'`
- submitForm triggers form.submit
- on form submit emits → calls `createPackagesApi` with packages payload
- on success, router.push to packages list
- processing flag toggles around API call

### Integration — `views/edit.vue`

- mounts and immediately calls `getPackagesApi(route.params.id)`
- success → loading=false, defaultData populated, form shown
- failure → router.replace({ name: '404' })
- submit → `updatePackagesApi` then router.push to list
- `disabled` prop or `route.query.disabled='true'` hides action buttons and back link
- title switches between `edit_package` and `package_details` based on disabled

---

## Files NOT tested

- `packages.js` — module entry, trivial `super(config.name, config)` + routes assignment
- `packages-routes.js` — static route array, no dynamic logic

---

## Count summary

| Type | Count |
|------|-------|
| Unit | 3 |
| Component | 6 |
| Integration | 3 |
| **Total test files** | **12** |

---

## Run command (after writing)

```bash
npx vitest run src/modules/packages/ --reporter=verbose
```
