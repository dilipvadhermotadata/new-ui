# Test Plan — `src/components/signature/`

Component tests for the digital signature UI used by Task / Request / Change / Problem detail views to display signature requests and signer status.

## Module overview

The signature folder is a self-contained component group consumed by other modules (e.g. via the signature tab in approval/task detail). It has 4 SFCs and 4 corresponding test files. All collaborators (`@/modules/digital-signature/digital-signature-api`, store helpers, color utils, datetime filter) are mocked at the test boundary.

| Stat | Value |
|------|-------|
| Source files | 4 |
| Test files | 4 |
| Total tests | 57 |
| Status | All passing |

## Test file inventory

| Test file | Type | Tests | Source file |
|-----------|------|-------|-------------|
| `signature-status-icon.test.js` | Component | 13 | `signature-status-icon.vue` |
| `signature-header.test.js` | Component | 11 | `signature-header.vue` |
| `signature-signers-list.test.js` | Component | 15 | `signature-signers-list.vue` |
| `signature-container.test.js` | Component | 18 | `signature-container.vue` |

## Coverage summary

From `npx vitest run src/components/signature/ --coverage --coverage.include='src/components/signature/**'`:

| File | % Stmts | % Branch | % Funcs | % Lines |
|------|---------|----------|---------|---------|
| **All** | **100.00** | **81.81** | **94.73** | **100.00** |
| `signature-container.vue` | 100.00 | 76.66 | 85.71 | 100.00 |
| `signature-header.vue` | 100.00 | 80.00 | 100.00 | 100.00 |
| `signature-signers-list.vue` | 100.00 | 82.05 | 100.00 | 100.00 |
| `signature-status-icon.vue` | 100.00 | 92.85 | 100.00 | 100.00 |

Every line is exercised. Remaining branch gaps are defensive `?.` short-circuits (e.g. `signatureListRef.value?.refresh?.()` when ref is null) — verified by code reading, not strictly worth chasing into the test layer.

## What each suite covers

### `signature-status-icon.vue`
- Render branches: `dot` mode (`FlotoDot`) vs default (`MTag`)
- Status → color mapping for all 9 statuses (`signed`, `declined`, `failed`, `pending`, `sent`, `viewed`, `ignored`, `reassigned`, fallback)
- `prefix-text` slot renders in non-dot mode
- Prop defaults (`size = '2x'`, `dot = false`)

### `signature-header.vue`
- Renders subject, formatted createdTime (via mocked `datetime` filter), createdById on `FlotoUserDrawer`
- Forwards request status to `SignatureStatusIcon`
- Download button:
  - Enabled when `id` present and not downloading
  - Disabled when `id` is missing
  - On click: calls `downloadSignerApi(id)` and clears `downloading` flag
  - Skips API call when `id` is missing
- Prop declaration assertion (`signatureRequest` required Object)

### `signature-signers-list.vue`
- Loading skeleton vs CRUD list (mutually exclusive via `loading` prop)
- Action buttons rendered per signer; `hideAction` hides remind + delete (download stays)
- API wiring:
  - Remind → `remindSignerApi(approvalId, signerId)`
  - Download → `downloadSignerApi(approvalId)`
  - Delete confirm → `removeSignerFromEnvelopeApi` + emits `signer-removed`
- Fallback to `item.approvalId` when prop `approvalId` is null
- No-ops when both ids are missing
- `isRemindDeleteDisabled` over `digitalSignatureStatus`:
  - non-terminal value (`signed`) → disabled
  - terminal `in_progress` → enabled
  - `null` → enabled
- Prop declarations (`signers` array default, boolean defaults)

### `signature-container.vue`
- Renders `FlotoCrudContainer` wired to `searchResourceDigitalSignaturesApi(moduleName, resourceId, undefined, 25, 0)`
- One `MCollapsePanel` per signature request; `SignatureHeader` rendered for each
- Props passed to `SignatureSignersList`: `signers`, `approvalId`, `moduleName`, `hideAction = props.disabled` (when not portal login)
- `getSignatureRequest` wires the update fn to `getResourceSignatureRequestApi` and emits `refresh`
- Lazy collapse loading (`onCollapseChange`):
  - First expand → `searchApprovalSignersByQualApi(approvalId, undefined, 1000, 0)`
  - Re-emit with same key → no re-fetch
  - Item already has `signers` → no fetch
  - String panel key (`'11'`) coerced to number for the API call
  - Single (non-array) key handled
  - Empty list is a no-op
- `onSignerRemoved` calls the CRUD ref's `refresh()`
- Prop required/default declarations

## Quick commands

```bash
# Run all 4 signature tests
npx vitest run src/components/signature/

# Run a single test file
npx vitest run src/components/signature/__tests__/signature-container.test.js

# Coverage scoped to signature components only
npx vitest run src/components/signature/ \
  --coverage \
  --coverage.include='src/components/signature/**' \
  --coverage.reporter=text \
  --coverage.reporter=html

# Open the HTML coverage report (after running with --coverage.reporter=html)
xdg-open coverage/index.html

# Watch mode while iterating
npx vitest src/components/signature/
```

## Local stubs (not in global setup.js)

These stubs are defined per test file because they require behavior beyond the global render-through stubs:

- `FlotoCrudContainer` — runs `fetchFn` in `mounted` and renders the slot scope (`items`, `replaceItem`) so list-items / action / form slots get exercised.
- `MTooltip` — global stub renders only the default slot. Override locally to also render `#trigger` (where the action buttons live).
- `MButton` — global stub doesn't declare `disabled`; override to bind it as a prop and reflect on the rendered `<button>` so we can assert disabled state.
- `FlotoDeleteBtn` — emits `confirm` directly on click (skips the real confirm modal).
- `FlotoTableSkeleton` — simple render stub with explicit `name` so `findComponent({ name: 'FlotoTableSkeleton' })` resolves.

## Known gaps / not covered

- **Visual regression** — no screenshot/E2E test. CSS classes (`.signature-header`, `.signature-request-panel`, `.button-warning`) are unverified visually. If layout matters, add a Playwright spec.
- **Real `FlotoCrudContainer` behavior** — paginated fetch, refresh propagation, and slot lifecycle are stubbed. End-to-end paging is the responsibility of `FlotoCrudContainer`'s own tests.
- **Real digital-signature API** — request/response contracts are mocked. Integration with the live backend is unverified at this layer; covered by API-layer tests under `src/modules/digital-signature/` (if present) or by manual QA.
- **`isPortalLogin = true` branch on `signature-container`** — when portal login is active, `hideAction` is forced `true`. Currently we test only `isPortalLogin = false`; the alternate branch is logically clear and could be added if regressions appear.
