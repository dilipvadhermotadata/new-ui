# Test Coverage Plan — 78% → ~89%

Full plan with the projection and per-lane numbers: https://claude.ai/artifact/HNS3e8RbAR8M2HAmirnK24

**Baseline (2026-09-23, before sprint 0):** 78.4% statements · 70.3% branches · 67.6% functions
**Target (end of sprint 4, ~8 weeks):** ~88.7% statements · ~81% branches

The May 2026 plan (54% → 80%) that used to live here is done and superseded.

## Sprint 0 — done on `test/coverage-sprint-0`

- `vitest.config.js`: excluded `src/**/e2e/**` (127 Playwright page objects counted as app code), stopped excluding `src/views`, removed `all: true` (ignored in Vitest 4), set `reportOnFailure: true`.
- Removed 207 dead `vi.mock('…/useTranslation')` blocks. The module was deleted in PR 14715; `useI18n` is already mocked globally in `src/tests/setup.js`.
- Deleted 6 placeholder-only test files (`expect(true).toBe(true)` for files that don't exist, plus a leftover `_check.test.js`).
- Added `src/tests/helpers/slot-stub.js` and piloted it on 3 asset-management list pages.

## The slot stub

The global stubs render only default slots, and `FlotoCrudContainer` / `AdminPage` / `FlotoAdminPage` render none. Column cells, `#trigger`, `#add-controls`, `#form-actions` never execute. Opt in per test:

```js
import { slotStub, crudContainerStub } from '@tests/helpers/slot-stub'

const crud = crudContainerStub({ items: [row], editingItem: row })
const wrapper = mount(ListPage, {
  global: {
    stubs: {
      AdminPage: slotStub('AdminPage'),
      FlotoCrudContainer: crud.stub,
      FlotoDrawer: slotStub('FlotoDrawer', { slotProps: { actions: { hide } } }),
      MTooltip: slotStub('MTooltip'),
    },
  },
})
expect(wrapper.find('[data-slot="name"]').text()).toBe(row.name)
await wrapper.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
expect(crud.spies.remove).toHaveBeenCalledWith(row)
```

- `crudContainerStub` passes the real slot props from `_base-crud-container.vue`. Every callback is a `vi.fn` in `crud.spies`; every `defineExpose` method is a `vi.fn` in `crud.exposed`.
- `as-table` renders one `#<column.key>` slot per row. Otherwise the default slot renders once per item.
- Each rendered slot is wrapped in `<div data-slot="<name>">`, so assert per cell.
- Mocked children declare no props, so assert with `.attributes('kebab-name')`, not `.props()`.

Pilot result (asset-group-list, vendor-catalog-list, snmp-custom-properties-list): 85.2% → 94.7% statements, 68% → 86% branches. All three already had hand-rolled slot stubs, which the helper replaces.

## Owners — one directory tree each, no shared files

| Owner                       | Tree                                                                                                                                              | Uncovered stmts |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | --------------: |
| 1 — Asset & Infrastructure  | `modules/asset-management`, `modules/asset`, `modules/it-infrastructure`                                                                          |           5,980 |
| 2 — Workflow, Form & Editor | `components/workflow`, `modules/form`, `editor`, `components/form-consumer.vue` + providers, `data/qualification-execution.js`                    |           4,080 |
| 3 — Ticket & Service Desk   | `modules/ticket`, `ai-management`, `project`, `support-console`, `dashboard`, `my-tasks`, `users`, `my-approval`                                  |           4,679 |
| 4 — Shared & Organization   | `modules/organization`, `components/` root + layout + tree-picker, `data-picker`, `ai-chatbot`, `chat`, `item-selection-list`, `search`, `action` |           4,875 |

Owner 4 runs one sprint ahead. Shared pickers that start rendering `#trigger` raise every other lane.

| Sprint     | Work                                                                                                             |    Stmt % | Branch % | Gate                                      |
| ---------- | ---------------------------------------------------------------------------------------------------------------- | --------: | -------: | ----------------------------------------- |
| 1 (wk 1–2) | Slot wave 1: every `FlotoCrudContainer` / `AdminPage` list page in your tree                                     |     ~84.5 |      ~75 | Report files converted, not only %        |
| 2 (wk 3–4) | Slot wave 2: `#trigger`, `#actions`, `#submit`, `#form-actions`; start your two worst files                      |     ~87.0 |      ~78 | Branch % must move                        |
| 3 (wk 5–6) | Finish the largest partially covered files; test untested files in your tree                                     |     ~88.7 |      ~81 | No file in your tree below 50% statements |
| 4 (wk 7–8) | Fix dead `vi.mock()` paths, merge `*.branches/.deep/.extra` files, rewrite tests that re-implement their subject | 88.0–88.7 |      ~81 | CI thresholds set at the post-dip number  |

Sprint 4 lowers the number by 0.5–1 point on purpose. Mocks that point at missing paths let real children run and get counted. Set CI thresholds after that drop.

## Rules

1. **One test file per source file.** No new `*.branches`, `*.deep`, `*.mount`, `*.final`, `*.extra` or `*.ultimate` files. Extend the existing one.
2. **Import the thing the test names.** Don't copy the subject into the test and assert against the copy.
3. **Assert on rendered output**: text, emitted event, call argument. `wrapper.exists()` and `html()).toBeTruthy()` prove nothing.
4. **Every `vi.mock()` path must resolve.** It is relative to the test file in `__tests__/`, not the component folder.
5. **Report branch % in the PR**, not statement %.
6. **No `expect(true).toBe(true)`.** If the file under test is empty, delete the test.

```bash
# per-module check while you work
npx vitest run src/modules/<module> --coverage \
  --coverage.include='src/modules/<module>/**/*.{js,vue}' \
  --coverage.exclude='src/modules/<module>/**/{__tests__,e2e}/**'
```
