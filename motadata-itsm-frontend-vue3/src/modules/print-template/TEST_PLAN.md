# TEST_PLAN.md — print-template module

## Module Summary
Admin module for managing print templates across multiple sub-modules (request, change, purchase,
asset with 4 sub-types, asset_movement with 3 sub-types). Supports create/edit/clone/delete/toggle-enable.

## File-by-File Plan

| File | Layer | Test Type | New/Update | Reason |
|------|-------|-----------|------------|--------|
| `config.js` | Config | Unit | New | Shape assertions on all keys |
| `helper.js` | Helper | Unit | New | `moduleTabsConfig()` factory, per-module predicates, sub-tab counts |
| `print-template-api.js` | API | Unit | New | 7 exports — URL, method, payload, query params, transform |
| `print-template.js` | Module | Skip | — | Trivial `BaseModule` subclass, no logic |
| `print-template-routes.js` | Routes | Unit | New | `titleFn` branches (default, asset_movement→asset, no-type), `breadcrumbKey` |
| `views/main.vue` | View | Component | New | Renders `FlotoModule` + `RouterView` |
| `views/print-template-list.vue` | View | Component | New | Tab visibility, `tableColumns` conditional, `currentModule` seeding, `isValidRoute` redirect |
| `views/create.vue` | View | Component | New | `cloningId` fetch branch, `backRoute` logic, `handleSaveTemplate` |
| `views/edit.vue` | View | Component | New | Load by `route.params.id`, `backRoute`, `handleSavePrintTemplate` |
| `components/print-template-form.vue` | Component | Component | New | `isAsset` computed, `fetchKeywords` branches, `handleSubmit` emits `save`, `defineExpose` |

## Asset/CI type field (`assetCiTypeId`)

The server stores one `assetCiTypeId` per template: a CI type on CMDB templates, an asset type
elsewhere. The UI keeps separate `assetTypeId` / `ciTypeId` pickers and maps at the API boundary.

| Test file | Covers |
|-----------|--------|
| `src/data/__tests__/print-template.test.js` | Read: `assetCiTypeId` → `ciTypeId` (cmdb) / `assetTypeId` (asset, asset_movement); legacy fields ignored. Write: sends `assetCiTypeId`, CI type wins when both set, omitted when 0/unset, never sends legacy fields |
| `__tests__/print-template-api.test.js` (`type filter`) | List filter builds one `assetCiTypeId` qual for either type; CI type wins; none when absent |
| `src/components/data-picker/__tests__/print-template-picker.test.js` (`context filter`) | Print popup sends `assetCiTypeId` param; asset type wins over CI type; service catalog wins over both |
| `components/__tests__/print-template-form.test.js` (`CMDB / CI type`) | Editing keeps saved content when the CI picker defaults Base CI; a new template still clears on type change |

## Quick Commands

```bash
# Print-template tests incl. data transform and picker
npx vitest run src/modules/print-template src/data/__tests__/print-template.test.js src/components/data-picker/__tests__/print-template-picker.test.js

# Coverage for the files above
npx vitest run src/modules/print-template src/data/__tests__/print-template.test.js src/components/data-picker/__tests__/print-template-picker.test.js --coverage --coverage.include='src/modules/print-template/**' --coverage.include=src/data/print-template.js --coverage.include=src/components/data-picker/print-template-picker.vue
```

## Integration Scenarios
- List → tab switch → URL update (`handleTabChange` calls `router.replace`)
- Create → cloningId → prefill from API → submit → `createPrintTemplateApi` → navigate back
- Edit → load from API → submit → `updatePrintTemplateApi` → navigate back

## Count Summary
| Type | Count |
|------|-------|
| Unit | 3 files |
| Component | 5 files |
| Skip | 1 file |
| **Total test files** | **8** |
