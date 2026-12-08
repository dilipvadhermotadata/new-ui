# TEST_PLAN.md — plugin-server module

## Module Summary

Admin module for registering, configuring, and testing plugin servers. No separate state directory — API calls go directly through the module-level API. No existing tests anywhere.

## File-by-File Plan

| File | Layer | Test Type | Status | Reason |
|------|-------|-----------|--------|--------|
| `plugin-server-api.js` | API | Unit | New | 6 exports — notable: `testPluginConfigurationApi` branches on `response.success` to call different notifications |
| `views/list.vue` | Component | Component | New | CRUD props, `enabled:true` added by `addPluginRegister`, 4 columns |
| `components/plugin-picker.vue` | Component | Component | New | `registeredPluginsOnly` flag branches in `onMounted` (two different API paths) |
| `components/plugin-register-form.vue` | Component | Component | New | `identifier` watcher (immediate) calls API, `handleSelectedItem` calls `resetForm` |
| `components/plugin-configuration.vue` | Component | Component | New | `fields` computed filter, writable `configuration` computed with UniqBy merge, watch initialises defaults |
| `components/configuration-control.vue` | Component | Component | New | `getValue` computed, `handleChange` emit, 5 `fieldType` template branches |

## Integration Scenarios

- `plugin-register-form.vue` uses `PluginPicker` and `PluginConfiguration` as child components with live API watcher
- `configuration-control.vue` has 5 mutually exclusive render paths based on `field.fieldType`

## Test File Locations

| Test File | Source |
|-----------|--------|
| `__tests__/plugin-server-api.test.js` | `plugin-server-api.js` |
| `__tests__/views/list.test.js` | `views/list.vue` |
| `__tests__/components/plugin-picker.test.js` | `components/plugin-picker.vue` |
| `__tests__/components/plugin-register-form.test.js` | `components/plugin-register-form.vue` |
| `__tests__/components/plugin-configuration.test.js` | `components/plugin-configuration.vue` |
| `__tests__/components/configuration-control.test.js` | `components/configuration-control.vue` |

## Count Summary

| Type | Count |
|------|-------|
| Unit | 1 file |
| Component | 5 files |
| **Total** | **6 files, ~95 tests** |
