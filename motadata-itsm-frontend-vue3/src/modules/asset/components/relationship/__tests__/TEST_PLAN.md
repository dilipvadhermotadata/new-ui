# Relationship Graph — Test Plan

Covers the staged asset/CMDB relationship work: the Vue Flow graph and the
components around it. Scoped to `src/modules/asset/components/relationship/`
plus the relationship tests that live under `src/modules/asset/__tests__/`.

## Overview

| | |
|---|---|
| Source files under test | 12 |
| Test files | 14 |
| Tests | 480 (all passing) |
| Added in this pass | 5 files, 129 tests |
| Updated in this pass | 1 file (`relationship.test.js`) |

## Test file inventory

| Test file | Type | Tests | Source | Status |
|---|---|---|---|---|
| `vue-flow/__tests__/graph-config.test.js` | Unit | 16 | `vue-flow/graph-config.js` | **new** |
| `vue-flow/__tests__/radial-layout.test.js` | Unit | 29 | `vue-flow/radial-layout.js` | |
| `vue-flow/__tests__/real-payload.test.js` | Unit | 12 | `vue-flow/radial-layout.js` | |
| `vue-flow/__tests__/relationship-graph-v2.test.js` | Component | 8 | `vue-flow/relationship-graph-v2.vue` | |
| `vue-flow/__tests__/rg-node.test.js` | Component | 31 | `vue-flow/rg-node.vue` | **new** |
| `vue-flow/__tests__/rg-edge.test.js` | Component | 15 | `vue-flow/rg-edge.vue` | **new** |
| `vue-flow/__tests__/rg-panels.test.js` | Component | 21 | `vue-flow/rg-panels.vue` | **new** |
| `vue-flow/__tests__/rg-filter.test.js` | Component | 36 | `vue-flow/rg-filter.vue` | **new** |
| `vue-flow/__tests__/rg-settings.test.js` | Component | 31 | `vue-flow/rg-settings.vue` | **new** |
| `__tests__/relationship-graph.test.js` | Component | 5 | `relationship-graph.vue` | |
| `asset/__tests__/components/relationship.test.js` | Component | 20 | `relationship.vue` | updated |
| `asset/__tests__/components/relationship-list.test.js` | Component | 11 | `relationship-list.vue` | |
| `asset/__tests__/components/view-relationships.test.js` | Component | 8 | `view-relationships.vue` | |
| `asset/__tests__/asset-api.test.js` | Unit | 237 | `asset-api.js` (relationship endpoints included) | |

## Coverage

From `coverage/coverage-summary.json` (the text reporter silently drops rows —
read the JSON).

| File | Lines | Branches | Functions |
|---|---|---|---|
| `graph-config.js` | 100% | 100% | 100% |
| `rg-node.vue` | 100% | 100% | 100% |
| `rg-edge.vue` | 100% | 100% | 100% |
| `rg-panels.vue` | 100% | 100% | 100% |
| `radial-layout.js` | 93.4% | 80.2% | 88.9% |
| `rg-filter.vue` | 91.9% | 88.1% | 83.8% |
| `rg-settings.vue` | 89.7% | 76.5% | 72.0% |
| `relationship-graph-v2.vue` | 45.3% | 39.4% | 21.7% |

## What the tests pin down

Behaviour that was expensive to get right and is easy to regress:

- **`rg-node`** — the centre's `+` badge is an action, not a counter, and appears
  only when the host grants permission; its click must not bubble, or Vue Flow
  reads it as expand/collapse. Discs go solid below 0.45 zoom; an alerting node
  stays solid at every zoom. Both handles always render (Vue Flow needs them in
  the DOM for edges to attach).
- **`rg-filter`** — edits stay in a local draft until Done, so an abandoned
  popover changes nothing; the emitted value is a copy, not a reference.
- **`rg-panels`** — the host owns `tab` so keyboard shortcuts can drive it; the
  minimap stays mounted (`v-show`, never `v-if`) or Vue Flow loses its viewport
  registration.
- **`rg-settings`** — the number inputs are free text, so `apply()` clamps every
  field and falls back to the default on `NaN`.
- **`rg-edge`** — every edge bows the same rotational direction; the label rides
  the curve at t=0.5 rather than the straight chord.

## Known gaps

- **`relationship-graph-v2.vue` at 45%** — the untested half is Vue Flow
  viewport wiring (`fitView`, `panToNode`, `ResizeObserver`, fullscreen
  teleport), which needs real element measurement that jsdom does not provide.
  Verified in-browser instead.
- **Not covered here** (unchanged by this work, still at 0%): `graph-builder.js`,
  `graph-node.vue`, `add-relationship-form.vue`, `view-active-tickets-drawer.vue`.
- **`lazy-expand.test.js` was removed** with the per-node fetch it covered.
  Reinstate both together — see the notes in `onNodeClick` and `buildGraph`.

## Gotchas for anyone extending these

- The global `MTooltip` / `MPopover` / `MDrawer` stubs render only their default
  slot, so any control in `#trigger`, `#content` or `#footer` vanishes. Override
  those stubs locally (see the `STUBS` const in each file).
- `isVisible()` misreports on a tree that was never attached to the document.
  Assert on what `v-show` writes instead — `rg-panels.test.js` has an `isHidden`
  helper.
- Vue Flow only paints a node once it has measured it, which jsdom never does.
  Assert against the built graph (`setupState.graph.nodes`), not `wrapper.text()`.

## Commands

```bash
# every relationship test
npx vitest run src/modules/asset/components/relationship \
  src/modules/asset/__tests__/components/relationship.test.js \
  src/modules/asset/__tests__/components/relationship-list.test.js \
  src/modules/asset/__tests__/components/view-relationships.test.js

# just the Vue Flow graph
npx vitest run src/modules/asset/components/relationship/vue-flow

# one file
npx vitest run src/modules/asset/components/relationship/vue-flow/__tests__/rg-node.test.js

# coverage (read the JSON, not the truncated text table)
npx vitest run --coverage.enabled --coverage.reporter=json-summary \
  --coverage.include='src/modules/asset/components/relationship/vue-flow/**' \
  src/modules/asset/components/relationship/vue-flow
cat coverage/coverage-summary.json
```
