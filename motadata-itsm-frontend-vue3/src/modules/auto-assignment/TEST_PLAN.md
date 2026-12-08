# Test Plan — auto-assignment

Module: `src/modules/auto-assignment/`
Date: 2026-05-05
Existing tests: none in module; data transformer at `src/data/__tests__/auto-assignment.test.js` already covered.

## Module summary

Admin-area module for configuring how tickets get auto-assigned in the Request / Problem / Change / Release modules. Three strategies:

- `manual` — no extra config
- `roundrobin` — with optional excluded technicians
- `smartbalance` — with optional excluded technicians

The module has no Pinia store of its own; it consumes `useModulesStore`, `useTechnicianMethods`, `usePreferenceComputed`, and `useModules`.

## File-by-file plan

| File | Layer | Test Type | New/Update | Reason |
|------|-------|-----------|------------|--------|
| `config.js` | config | Unit | New | Static shape, 5 fields, `directRoutesAvailable: false` |
| `auto-assignment.js` | module class | Unit | New | BaseModule extension; constructor assigns routes |
| `auto-assignment-routes.js` | routes | Unit | New | Parent + 1 child, breadcrumb meta, lazy components |
| `auto-assignment-api.js` | API | Unit | New | 2 exports — endpoint, transform in/out, success message |
| `views/main.vue` | view | Component | New | Permission gate, module/technician init |
| `views/auto-assignment.vue` | view | Component | New | Tabs, strategy toggle, submit/refetch, cancel, watch |
| `components/round-robin-form.vue` | component | Component | New | Computed get/set, null-safe, emit |
| `components/smart-balance-form.vue` | component | Component | New | Same pattern as round-robin |

## Integration scenarios (inside view component tests)

### main.vue
- `myAllowedModules` lacks `admin.automation` → `router.replace({ name: '404' })`; gate keeps `RouterView` hidden.
- `myAllowedModules` includes `admin.automation` → gate opens; on mount, `modulesStore.setCurrentModule('auto-assignment')` and `fetchTechnicians()` are called.

### auto-assignment.vue
- Immediate watch of `currentModule` calls `getAutoAssignmentApi('request')` once on mount.
- API resolves → `formData` populated, `loading` becomes false.
- `handleModuleChange(null)` and `handleModuleChange('request')` (no-op) leave `currentModule` unchanged.
- `handleModuleChange('problem')` updates `currentModule`, triggers a fresh API fetch.
- Strategy === 'roundrobin' → `RoundRobinForm` rendered; strategy === 'smartbalance' → `SmartBalanceForm` rendered; manual hides both.
- `onlyLoggedIn` switch only rendered for non-manual.
- `handleSubmit` calls `updateAutoAssignmentApi(currentModule, formData)` and replaces `formData` with the response.

### round-robin-form / smart-balance-form
- `technicians` getter returns `modelValue.excludedTechnicians`.
- `technicians` getter returns `undefined` when `modelValue` is empty (null-safe).
- Setting `technicians` emits `update:modelValue` with merged `{ ...modelValue, excludedTechnicians }`.

## Files NOT tested

- `src/data/auto-assignment.js` — already covered by existing test at `src/data/__tests__/auto-assignment.test.js`.

## Count summary

| Type | Count |
|------|-------|
| Unit | 4 |
| Component | 4 |
| **Total files** | **8** |
