# Access Scope (access-scope) — Test Plan

Module location: `src/modules/access-scope/` (routes under `/admin/access-scope`).

One access scope covers many modules. Each module entry has View Access (All / Condition Based)
and optional Update Access, each chosen freely (the server applies the view condition before the
update one). Scopes are handed to technicians and technician groups on the Assign Scope tab.
Add and Remove there change the list only; Create and Update save the scope and its holders in
one request (`userIds`, `technicianGroupIds`), and Update leaves the holders out when unchanged.

**14 test files, 332 tests, all passing.**

## Test file inventory

| Test file                                                      | Type      | Tests | Source                                           |
| -------------------------------------------------------------- | --------- | ----- | ------------------------------------------------ |
| `__tests__/access-scope.test.js`                               | Unit      | 10    | `access-scope.js` (module class)                 |
| `__tests__/access-scope-routes.test.js`                        | Unit      | 17    | `access-scope-routes.js`                         |
| `__tests__/access-scope-api.test.js`                           | Unit      | 39    | `access-scope-api.js`                            |
| `__tests__/config.test.js`                                     | Unit      | 6     | `config.js`                                      |
| `helper/__tests__/access-scope-available-modules.test.js`      | Unit      | 15    | `helper/access-scope-available-modules.js`       |
| `components/__tests__/access-scope-configuration-form.test.js` | Component | 45    | `components/access-scope-configuration-form.vue` |
| `components/__tests__/access-scope-module-entry.test.js`       | Component | 45    | `components/access-scope-module-entry.vue`       |
| `components/__tests__/access-scope-assign-form.test.js`        | Component | 37    | `components/access-scope-assign-form.vue`        |
| `components/__tests__/access-scope-add-holder.test.js`         | Component | 18    | `components/access-scope-add-holder.vue`         |
| `components/__tests__/access-scope-bulk-actions.test.js`       | Component | 7     | `components/access-scope-bulk-actions.vue`       |
| `views/__tests__/main.test.js`                                 | Component | 7     | `views/main.vue`                                 |
| `views/__tests__/list.test.js`                                 | Component | 29    | `views/list.vue`                                 |
| `views/__tests__/create.test.js`                               | Component | 28    | `views/create.vue`                               |
| `views/__tests__/edit.test.js`                                 | Component | 29    | `views/edit.vue`                                 |

Shared components this module depends on, tested next to their source:

| Test file                                                              | Tests | What it guards for this module                                              |
| ---------------------------------------------------------------------- | ----- | --------------------------------------------------------------------------- |
| `src/components/item-selection-list/__tests__/user-list.test.js`       | 23    | `hiddenColumns` incl. login name, `extraColumns` slots, `bulk-actions` slot |
| `src/components/item-selection-list/__tests__/user-group-list.test.js` | 21    | `bulk-actions` slot forwarding, `selectable`, opt-in Technicians column     |
| `src/modules/user-groups/components/__tests__/user-group-form.test.js` | 17    | Access Scope field: info-icon tooltip carries the group hint                |
| `src/data/__tests__/access-scope.test.js`                              | 9     | Holder ids read from `userIds` (counts if absent); sent only when given     |

### What each component suite covers

- **configuration form** — seeding, read-only mode, covered/closed modules, add/remove entries,
  jump rail (labels, icons, click-jump, scroll-spy, end-of-page, rail reveal up/down/none),
  grid layout (`has-rail`, heading outside the cards), Task parents, module options,
  held-by text, v-model bindings (name, description, entry replace), submit/validation.
- **module entry** — view and update chosen independently (All always selectable), header (icon, name, access pill colours/text,
  delete), Task parents, module picker in the title row, v-model emits, per-module store init
  (ticket/asset/cmdb/task/purchase, none for project), stale field-list guard, `collect()`
  (All, view/update conditions, empty or unreadable conditions → `null`).
- **assign form** — tabs, Role/Access Scope columns (names loaded once, `---` fallbacks),
  add/remove/bulk-remove only update the `v-model` (no API call), new holder objects each time.
- **bulk actions** — single Remove action, menu-then-confirm timing, confirm removes a copy of
  the ticked ids and clears ticks, failure keeps the confirm open, cancel removes nothing.
- **edit view** — one read (holder ids come with the scope), tab handling incl.
  `update:activeKey`, Update/Cancel on both tabs, Add/Remove unsaved until Update, Update sends
  one PATCH with holders only when changed (same ids in another order = unchanged), a failed
  save stays with the change kept, an invalid configuration jumps to its tab.
- **create view** — blank and cloned defaults, one POST carrying the picked holders, nothing
  saved on Add, header Create/Cancel buttons.

## Coverage (last run)

| Scope                         | Stmts  | Branch | Funcs  | Lines  |
| ----------------------------- | ------ | ------ | ------ | ------ |
| `src/modules/access-scope/**` | 96.06% | 94.83% | 91.25% | 95.53% |

Every file is at 100% lines except:

| File                                       | Lines  | Why                                                                     |
| ------------------------------------------ | ------ | ----------------------------------------------------------------------- |
| `access-scope-routes.js`                   | 20%    | Lazy `() => import()` view loaders are mocked to avoid teardown races   |
| `views/list.vue`                           | 68.33% | Pre-existing list-page branches; not changed by the access-scope rework |
| `access-scope-api.js`                      | 100%   | 3 defensive `\|\|` fallbacks (branches only)                            |
| `components/access-scope-module-entry.vue` | 100%   | 1 branch: Asset sub-type → shared Asset qualification inputs            |

## Quick commands

```bash
# All module tests
npx vitest run src/modules/access-scope

# One file
npx vitest run src/modules/access-scope/components/__tests__/access-scope-module-entry.test.js --reporter=verbose

# Module + the shared components it relies on
npx vitest run src/modules/access-scope src/components/item-selection-list src/modules/user-groups

# Coverage for the module only
npx vitest run src/modules/access-scope --coverage --coverage.include="src/modules/access-scope/**"

# Open the HTML coverage report
xdg-open coverage/index.html
```

## Known gaps

- **`views/list.vue`** — older list-page branches (default/enable toggles, filters) are only
  partly covered; untouched by this rework.
- **Condition builder** — `QualificationList` is stubbed everywhere here; its own suite covers it.
  The entry tests only check what `collect()` does with its answer.
- **Real layout** — jsdom does no layout, so rail stickiness and the heading/rail/card
  alignment are checked in the browser, not here. The tests pin the classes that drive them.
- **Backend copy** — `module_access_hint`, `access_scope_visible_modules` and
  `add_update_access` text lives in the backend `en.json`; tests assert keys, not wording.
