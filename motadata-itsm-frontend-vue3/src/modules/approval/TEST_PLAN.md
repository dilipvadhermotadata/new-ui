# Approval Module — Test Plan

## Module Summary

The approval module is an admin-side feature for managing approval workflows across ITSM modules
(Request, Problem, Change, Release, Asset, CMDB, Asset Update, Asset Movement, Purchase, Knowledge)
plus global approval settings. It has **no Pinia state directory** — views call the API layer
directly. All HTTP traffic flows through [approval-api.js](approval-api.js).

**Public surface:**

- 1 module class registration
- 1 route file with `titleFn` and 3 child routes (list, create, edit)
- 1 helper exporting a static array of supported modules
- 1 API layer with 10 exported functions
- 2 components (form, settings form)
- 4 views (main, list, create, edit)

## File-by-File Coverage

| # | File | Layer | Test Type | New/Update | Reason |
|---|------|-------|-----------|------------|--------|
| 1 | `approval-api.js` | API | Unit | New | 10 exported API fns — HTTP method/URL/payload + transforms |
| 2 | `helper/approval-available-modules.js` | Util | Unit | New | Static array — shape assertion |
| 3 | `approval-routes.js` | Route | Unit | New | Has `titleFn` + 3 child routes (dynamic meta) |
| 4 | `config.js` | Config | Unit (optional) | New | Plain object — shape assertion |
| 5 | `approval.js` | Glue | Unit | Done | Trivial `BaseModule` extension — covered by `__tests__/approval-module.test.js` |
| 6 | `components/approval-form.vue` | Component | Component | New | Props, emits (save, module-change, asset-type-module-change), conditional rendering, computed |
| 7 | `components/approval-settings-form.vue` | Component | Component | New | Props, computed license flags, onMounted status fetch, switches |
| 8 | `views/main.vue` | View | Integration | New | Permission/license guards, route redirect logic |
| 9 | `views/list.vue` | View | Integration | New | List + settings; filter/search; `_setup` query auto-open |
| 10 | `views/create.vue` | View | Integration | New | Cloning, asset-type module switch, support data fetch |
| 11 | `views/edit.vue` | View | Integration | New | Fetch by route params, save → push backRoute, 404 on fail |

## Integration Scenarios

### views/main.vue
- License missing all of REQUEST/ASSET/CMDB → redirect to `upgrade-plan`
- Missing `admin.automation` permission (no parentId) → redirect to 404
- Missing `admin.service_catalog` permission (with parentId) → redirect to 404
- All checks pass → renders `<RouterView>` and sets current module to `'approval'`

### views/list.vue
- Calls `getApprovalSettingApi` on mount
- `_setup` query base64 JSON: when `defaultData.approvalSettings.open` is truthy, opens create form
- `getApprovals` passes `searchTerm`, `filterType`, `currentModule` to API
- `currentModule === ASSET_UPDATE` adds `workflowCategory: MAKER_CHECKER` query param
- Delete, toggleEnable, bulkUpdate calls are wired to correct APIs
- Hides `parentModule` controls when used as embedded list

### views/create.vue
- Default approval initialized from props/query/Constants
- `cloningId` query → fetches workflow → resets id, prepends "Copy of"
- Module change to ASSET / ASSET_UPDATE → triggers asset-type module change with HARDWARE
- `_setup` query base64 JSON sets `currentModule`
- Save success → router.push(backRoute); error → processing reset

### views/edit.vue
- Fetches workflow via route params
- Fetch failure → router replace 404
- Save success → router push backRoute
- backRoute conditionally targets service-catalog when moduleName is SERVICE_CATALOG

## Files NOT Tested

- `e2e/approval.fixture.js` — Playwright fixture, exercised only by the `e2e/*.spec.js` suite (excluded from Vitest coverage)

## Count Summary

| Type | Count |
|------|-------|
| Unit | 4 |
| Component | 2 |
| Integration | 4 |
| Skip | 1 |
| **Total to write** | **10** |

## Notes

- All Floto/M components are pre-stubbed in `src/tests/setup.js` — never imported in tests.
- API client (`@/api`) is pre-mocked in `setup.js` — control responses with `Api.get.mockResolvedValueOnce(...)`.
- Translators, auth, password helpers must be `vi.mock`-ed at test top.
- Integration views mock only the API + composables that hit external systems; child components are real where stubbed globally.

---

## Test Type Decision Matrix (aligned with `write-tests` skill)

> **Unit** = one module + mocked collaborators. **Component** = one SFC mounted, children stubbed.
> **Integration** = ≥2 real units, only the outermost boundary (HTTP) mocked. **E2E** = real browser.

| Layer | Test Type | Required? | Reasoning |
|-------|-----------|-----------|-----------|
| Helper utilities (`helper/*.js`) | Unit | ✅ Yes | Pure, fast, cheap |
| API wrapper (`approval-api.js`) | Unit | ✅ Yes | One module + mocked HTTP client — **not** Integration |
| API wrapper (`approval-api.js`) | Integration | ❌ No | A wrapper alone is not ≥2 real units sharing a contract |
| Pinia stores | Unit | ❌ N/A | Module has no `src/state/approval/` — views call the API directly |
| Vue components (`components/*.vue`) | Component | ✅ Yes | Mount with stubs; assert props, emits, `update:*`, conditional rendering |
| Vue components (`components/*.vue`) | Unit | ❌ No | Method-level tests are brittle — assert behaviour via mount |
| Page views (`views/*.vue`) | Integration | ✅ Yes | Real in-module children + helpers; mock only `approval-api` |
| Routes (`approval-routes.js`) | Unit | ✅ Yes | Has a dynamic `titleFn` and 3 child routes |
| Config (`config.js`) | Unit | ⚠️ Optional | Static object — shape assertion only |
| Module class (`approval.js`) | Unit | ⚠️ Optional | Registration glue — getter assertions only |
| Critical user flows | E2E | ✅ Yes (top 5–10) | Create / edit / list / access-control / i18n |
| Every screen | E2E | ❌ No | Slow and expensive — critical paths only |

---

## Critical E2E Flows for This Module

Already covered by `e2e/*.spec.js` (Playwright, run outside Vitest):

| Flow | Spec |
|------|------|
| List renders, search, module tabs | `approval-list.spec.js` |
| Create an approval workflow | `approval-create.spec.js` |
| Edit an existing workflow | `approval-edit.spec.js` |
| License / permission redirects | `approval-access-control.spec.js` |
| Smoke — page loads without console errors | `approval-smoke.spec.js` |
| Translation keys render (no raw keys) | `approval-i18n.spec.js` |

---

## Coverage Run — 2026-09-01

**Suite:** 63 test files, 194 tests, all passing (`npx vitest run src/modules/approval/`)

**Coverage (Vitest sources only, `e2e/**` excluded):**
Statements 98.3% | Branches 96.3% | Functions 98.0% | Lines 98.3%

### Gaps to Cover

| File | Stmts % | Uncovered Lines | Partial Branches | Priority | Suggested Action |
|------|---------|-----------------|------------------|----------|------------------|
| `views/list.vue` | 94.3% | 20, 21, 35, 192 | 134, 243 | 🟡 Med | Cover the `@drag-start` / `@drag-end` sort handlers (20–21), the `@enterKey` refresh binding (35), and the `_setup` base64 parse failure path (192) |
| `approval-api.js` | 93.1% | 30, 33 | 29, 32 | 🟡 Med | Cover the two remaining payload-transform branches (lines 29–33) |
| `components/approval-form.vue` | 100% | — | 161 | 🟢 Low | One unhit ternary arm in `availableAssetType`; behaviour already asserted both ways |
| `views/create.vue` | 100% | — | 99 | 🟢 Low | One unhit default-argument arm |
| all other files | 100% | — | — | ⚪ Skip | Fully covered |

### v-model → `update:*` audit

All 25 `v-model` bindings in the module now have a matching `update:modelValue` assertion:

| Component | v-model bindings | Covered by |
|-----------|------------------|------------|
| `components/approval-form.vue` | 4 (name, moduleName, assetTypeModuleName, actions) | `__tests__/components/approval-form.test.js` → `describe('v-model bindings')` |
| `components/approval-settings-form.vue` | 19 (approvalType, decisionTypes ×2, 16 status pickers) | `__tests__/components/approval-settings-form.test.js` → `describe('v-model bindings')` |
| `views/list.vue` | 2 (searchTerm, currentModule) | `__tests__/views/list.test.js` → `describe('v-model bindings')` |
