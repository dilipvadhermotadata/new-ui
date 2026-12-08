# Workflow → 80-90% Coverage Plan

## Current state (after wave 1)
- **55.34%** statements (5,395 / 9,748)
- 1,436 tests passing
- 46 test files added in wave 1

## Targets
- **80%** = 7,798 covered → need **+2,403** stmts
- **90%** = 8,773 covered → need **+3,378** stmts

## Wave 2 — three parallel agents, gap-fill the remaining 4,353 uncovered stmts

### Agent W1 — `nodes/action/*` deep gap-fill (target: ~+1,000 stmts)
Action subfolder still at 47.1% with 1,772 gap. Focus on the partially-covered `*-input.vue` files (the 0%-files were done in wave 1).

**Top files:**
- `nodes/action/update-action/update-action-input.vue` (1.8%, gap 267)
- `nodes/action/action-node.vue` (28.3%, gap 71)
- `nodes/action/email-action/email-action-input.vue` (63.1%, gap 65)
- `nodes/action/api-action/api-field-details/api-field-details.vue` (54.3%, gap 64)
- `nodes/action/deploy-package-action/deploy-package-action-input.vue` (39.0%, gap 105)
- `nodes/action/app-action/google-chat-action-input.vue` (45.5%, gap 42)
- `nodes/action/app-action/whatsapp-action-input.vue` (45.5%, gap 42)
- All other `*-input.vue` at 30-50% — extend per-file

### Agent W2 — `nodes/wait_until` + `if_else` + `expression-builder` (target: ~+900 stmts)
Three deeply-uncovered subfolders, all hold conditional/expression logic.

**Top files:**
- `nodes/expression-builder/ExpressionProvider.vue` (28.9%, gap 273)
- `nodes/wait_until/wait-until-input.vue` (17.6%, gap 253)
- `nodes/wait_until/left-side-reference-selector.vue` (5.6%, gap 251)
- `nodes/if_else/condition-input.vue` (45.2%, gap 247)
- `nodes/if_else/if-else-list.vue` (17.6%, gap 103)
- `nodes/if_else/asset-qualification-dropdown.vue` (43.3%, gap 51)
- `nodes/expression-builder/ExpressionInputArea.vue` (23.0%, gap 47)
- `nodes/wait_node/*` (0%, 13 stmts)

### Agent W3 — `nodes/reference-field-selector` + `trigger` + provider/canvas gaps (target: ~+500 stmts)
The single biggest file by gap (`reference-field-selector.vue` 385 stmts) lives at the nodes/ root. Plus trigger nodes, merge, LoopNode, and root providers.

**Top files:**
- `nodes/reference-field-selector.vue` (16.1%, gap **385** — biggest single)
- `LoopNode.vue` (70.9%, gap 166)
- `nodes/trigger/trigger-input.vue` (30.2%, gap 97)
- `nodes/trigger/trigger-node.vue` (44.6%, gap 51)
- `nodes/merge/merge-input.vue` (46.9%, gap 51)
- `WorkflowProvider.vue` (93.5%, gap 79 — branches)
- `NodeEditDrawer.vue` (78.4%, gap 64)
- `NestedWorkflowProvider.vue` (82.5%, gap 55)
- `WorkflowNode.vue` (81.0%, gap 48)

## Projected outcome

| Wave | Stmts covered added | After wave | Coverage |
|---|---:|---:|---:|
| Already done | +1,101 | 5,395 | 55.34% |
| Wave 2 (this plan, 3 agents) | +2,400 | 7,795 | **~80%** |
| Wave 3 (long tail polish) | +900 | 8,695 | **~89%** |

## Dev split (if doing this with humans instead of agents)
- **3 devs in parallel** doing W1/W2/W3 = ~3-4 days each
- **1 dev solo** = ~10 days
- **3 AI agents in parallel** (this plan) = ~30-45 min wall time
