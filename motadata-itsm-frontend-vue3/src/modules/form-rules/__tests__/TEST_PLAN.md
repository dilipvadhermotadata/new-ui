# TEST PLAN — `src/modules/form-rules/`

## Module Overview
Admin module for managing form rules — automated field-change actions that trigger based on form events. Previously had **zero** test coverage.

**Total source files:** 20 (3 views + 10 components + 4 module root + 1 helper + 2 API-related)  
**Test files:** 20 (100% source file coverage)  
**Tests:** 279 (all passing)

---

## Test File Inventory

| Test File | Type | Tests | Source File |
|-----------|------|-------|-------------|
| `__tests__/form-rules-module.test.js` | Unit | 10 | `form-rules.js` |
| `__tests__/config.test.js` | Unit | 6 | `config.js` |
| `__tests__/form-rules-routes.test.js` | Unit | 13 | `form-rules-routes.js` |
| `__tests__/form-rules-api.test.js` | Unit | 19 | `form-rules-api.js` |
| `helpers/__tests__/action-field-utils.test.js` | Unit | 15 | `helpers/action-field-utils.js` |
| `views/__tests__/main.test.js` | Component | 7 | `views/main.vue` |
| `views/__tests__/list.test.js` | Component | 16 | `views/list.vue` |
| `views/__tests__/custom-script.test.js` | Component | 8 | `views/custom-script.vue` |
| `components/__tests__/form-rules-form.test.js` | Component | 10 | `components/form-rules-form.vue` |
| `components/__tests__/form-rules-action-list.test.js` | Component | 8 | `components/form-rules-action-list.vue` |
| `components/__tests__/form-rules-action-input.test.js` | Component | 28 | `components/form-rules-action-input.vue` |
| `components/__tests__/custom-script-from.test.js` | Component | 5 | `components/custom-script-from.vue` |
| `components/__tests__/action-menu-items/delete.test.js` | Component | 8 | `components/action-menu-items/delete.vue` |
| `components/__tests__/action-menu-items/disable.test.js` | Component | 6 | `components/action-menu-items/disable.vue` |
| `components/__tests__/action-menu-items/bulk-actions.test.js` | Component | 4 | `components/action-menu-items/bulk-actions.vue` |
| `components/__tests__/qualification-input-dropdown.test.js` | Component | 16 | `components/qualification-input-dropdown.vue` |
| `components/__tests__/action-field-dropdown.test.js` | Component | 41 | `components/action-field-dropdown.vue` |
| `components/__tests__/action-field-value-dropdown.test.js` | Component | 25 | `components/action-field-value-dropdown.vue` |
| `components/__tests__/action-filter-data-input.test.js` | Component | 16 | `components/action-filter-data-input.vue` |
| `components/__tests__/action-value-dropdown.test.js` | Component | 18 | `components/action-value-dropdown.vue` |

---

## Quick Commands

```bash
# Run all form-rules tests
npx vitest run src/modules/form-rules --reporter=verbose

# Run only mandatory tests
npx vitest run src/modules/form-rules/__tests__ --reporter=verbose

# Run only component tests
npx vitest run src/modules/form-rules/components/__tests__ --reporter=verbose

# Run coverage for this module
npx vitest run src/modules/form-rules --coverage --coverage.include="src/modules/form-rules/**"
```

---

## Key Patterns

- `directRoutesAvailable: false` → `getRoutes()` returns `[]`; `this.routes` holds raw array
- All imports of `FormRulesModule` use `'../form-rules.js'` (hyphenated + uppercase var requires `.js` extension per semgrep rule)
- API client mocked globally in `setup.js`; import via `'@api'`
- Transformers from `@data/form-rules` are mocked per-test
- `action-value-dropdown` created-block runs at mount and may emit `change` if `modelValue` contains stale keys not in `actionKeys` — account for this in tests
- `action-field-value-dropdown` fieldActionTypeOptions watcher fires on mount (undefined → value transition) — use `find()` on emitted events rather than positional index
- `flushPromises()` from `@vue/test-utils` needed when testing `processing` state reset in delete/disable components (`.finally()` runs after `await handleConfirmAction()`)
