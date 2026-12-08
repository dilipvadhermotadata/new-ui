# Custom Rules — Test Plan

Module location: `src/modules/custom-rules/`

Per-module **custom rules** management: closure rules, required-note rules, dialog rules, worklog rules, and asset-specific custom rules. Heavy permission gating against license + `myAllowedModules`. State store (`src/state/custom-rules/`) already has its own coverage.

## File-by-file plan

| File                                | Layer        | Test Type | New/Update | Reason                                                                                                                                                                                                                                                                          |
| ----------------------------------- | ------------ | --------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `custom-rules.js`                   | Module class | Unit      | New        | `BaseModule` subclass — verify constructor wires `config.name` and routes                                                                                                                                                                                                       |
| `custom-rules-routes.js`            | Routes       | Unit      | New        | Parent + one default child; meta `titleFn` interpolates `route.query.type` + `'management'`                                                                                                                                                                                     |
| `config.js`                         | Config       | Unit      | New        | Shape — 5 keys; note `routeNamePrefix === 'custom-rules'` (NOT admin-prefixed)                                                                                                                                                                                                  |
| `custom-rules-api.js`               | API          | Unit      | New        | 11 exports + `transformAssetCustomRules`. Verify: URL/method/payload; numeric-id → customfield bucket; string → propKey bucket; ruleInfo emitted as `[{ propKey, refIds }]`; GroupBy/UniqBy/SortBy ordering of support data; CMDB module pass-through                            |
| `views/main.vue`                    | View         | Component | New        | `setCurrentModule('custom-rules')` on mount; `route.query.type` must be in allowedForms ∩ computedAvailableModules else `router.replace({name:'404'})`; `onBeforeRouteLeave` invokes `fetchCustomRules(from.query.type)` and `next()`                                           |
| `views/list.vue`                    | View         | Component | New        | `computedClosureRules` per module (CHANGE/RELEASE/KNOWLEDGE/PURCHASE/PROJECT/default); tab visibility: notes/dialog hidden for ASSET+KNOWLEDGE, worklog hidden for ASSET+KNOWLEDGE+PURCHASE; per-module 404 redirects; `availableModules` built from `myAllowedModules`         |
| `components/asset-custom-rule.vue`  | Component    | Component | New        | Mount calls `assetCustomRulesApi`, populates formData; submit → `updateAssetCustomRulesApi`; conditional approval checkboxes only when license has ASSET and `admin.asset_management` allowed                                                                                   |
| `components/closure-rule.vue`       | Component    | Component | New        | Type-based API selection (`closure`/`notes`/`dialog`) for both load + update; `toggle()` adds/removes paramName from items                                                                                                                                                      |
| `components/dialog-rule.vue`        | Component    | Component | New        | Type-based load (`closure`/`notes`); update via `updateClosureRulesApi` or `updateNoteRulesApi`; `toggle()` add/remove                                                                                                                                                          |
| `components/worklog-rule.vue`       | Component    | Component | New        | `getWorklogRuleSupportedDataApi('worklog')`, `getWorklogRuleApi`, `updateWorklogRulesApi`; `toggle()` sets single `data.item` (radio-style)                                                                                                                                     |

## Integration scenarios

None. State store already has integration coverage in `src/state/custom-rules/__tests__/`. Each view/component calls multiple APIs; testing them as units with mocked APIs gives clearer assertions per branch.

## Files NOT tested

None — every file in the module is in scope.

## Counts

| Type        | Count  |
| ----------- | ------ |
| Unit        | 4      |
| Component   | 6      |
| Integration | 0      |
| **Total**   | **10** |
