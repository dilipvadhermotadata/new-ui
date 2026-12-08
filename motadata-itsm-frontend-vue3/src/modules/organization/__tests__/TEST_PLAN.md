# TEST PLAN — SSL Certificate Management (TFS-43078)

Covers every source change on branch `task/TFS-43078`. The feature spans the `organization`
module plus three shared files (`src/data`, `src/components`, `src/modules/admin`), so tests are
colocated with each source rather than gathered under one folder.

## Inventory

| Test file | Type | Tests | Source under test |
|-----------|------|-------|-------------------|
| `src/data/__tests__/ssl-certificate.test.js` | Unit | 34 | `src/data/ssl-certificate.js` |
| `src/modules/organization/__tests__/ssl-certificate-api.test.js` | Unit | 29 | `ssl-certificate-api.js` |
| `composables/__tests__/useSslCertificateDisplay.test.js` | Unit | 19 | `useSslCertificateDisplay.js` |
| `composables/__tests__/useSslCertificateApplyStatusPoll.test.js` | Unit | 8 | `useSslCertificateApplyStatusPoll.js` (pre-existing) |
| `components/ssl-certificate/__tests__/ssl-certificate-tab.test.js` | Component | 18 | `ssl-certificate-tab.vue` |
| `components/ssl-certificate/__tests__/ssl-certificate-upload-modal.test.js` | Component | 28 | `ssl-certificate-upload-modal.vue` |
| `components/ssl-certificate/__tests__/ssl-certificate-apply-status-modal.test.js` | Component | 31 | `ssl-certificate-apply-status-modal.vue` |
| `components/ssl-certificate/__tests__/ssl-expiry-alerts-modal.test.js` | Component | 26 | `ssl-expiry-alerts-modal.vue` |
| `components/ssl-certificate/__tests__/ssl-certificate-applied-to-table.test.js` | Component | 17 | `ssl-certificate-applied-to-table.vue` |
| `components/ssl-certificate/__tests__/ssl-certificate-facts.test.js` | Component | 17 | `ssl-certificate-facts.vue` |
| `components/ssl-certificate/__tests__/ssl-certificate-detail.test.js` | Component | 6 | `ssl-certificate-detail.vue` |
| `components/ssl-certificate/__tests__/ssl-audit-log-drawer.test.js` | Component | 8 | `ssl-audit-log-drawer.vue` |
| `components/ssl-certificate/__tests__/ssl-certificate-empty-state.test.js` | Component | 4 | `ssl-certificate-empty-state.vue` |
| `views/__tests__/security.test.js` | Integration | 28 (7 new) | `security.vue` — SaaS gating |
| `src/modules/admin/admin-module-map/__tests__/meta-ssl-certificate.test.js` | Unit | 10 | `meta.js` — admin-hub entry |
| `src/components/__tests__/base-file-picker.test.js` | Component | 97 (28 new) | `_base-file-picker.vue` — dragDrop / localOnly / onReject |
| `src/assets/icons/__tests__/custom-info-circle-outline.test.js` | Unit | 10 | `custom.js` — `info-circle-outline` |

## Coverage

| File | Stmt % | Branch % | Func % |
|------|--------|----------|--------|
| `data/ssl-certificate.js` | 100 | 100 | 100 |
| `ssl-certificate-api.js` | 100 | 100 | 100 |
| `useSslCertificateDisplay.js` | 100 | 100 | 100 |
| `useSslCertificateApplyStatusPoll.js` | 100 | 100 | 100 |
| `ssl-certificate-applied-to-table.vue` | 100 | 100 | 100 |
| `ssl-certificate-facts.vue` | 100 | 100 | 100 |
| `ssl-certificate-detail.vue` | 100 | 100 | 100 |
| `ssl-certificate-empty-state.vue` | 100 | — | — |
| `ssl-certificate-apply-status-modal.vue` | 98.6 | 100 | 100 |
| `ssl-certificate-upload-modal.vue` | 90.3 | 97.0 | 77.8 |
| `ssl-expiry-alerts-modal.vue` | 86.0 | 87.5 | 76.0 |
| `ssl-certificate-tab.vue` | 83.3 | 100 | 66.7 |
| `_base-file-picker.vue` | 82.7 | 91.1 | 79.1 |
| `ssl-audit-log-drawer.vue` | 69.6 | 50.0 | 46.2 |

## Behaviours pinned deliberately

- **Expiry bands** — `> 90` green, `>= 30` amber, else red. Both boundaries (exactly 90, exactly
  30) are asserted, plus expired (negative) and sub-24h (floors to 0).
- **`partial` is not a failure** — a partial apply shows a warning, never the error banner.
- **Torn-write normalisation** — a service still `applying`/`pending` under an overall `success`
  renders as active; a `failed` service is never rewritten.
- **Silent post-apply refresh** — refreshing after an apply must not raise the skeleton, since
  that unmounts the status modal, restarts polling and loops.
- **Spent validation token** — an apply failure returns the admin to the upload step and clears
  the token.
- **SaaS gating** — the SSL tab and the admin-hub entry both disappear on SaaS; exactly one tab
  pane is removed.
- **Required thresholds** — `required|array_min_length:1` on a real `FlotoFormItem`; Save is not
  disabled and no error shows before interaction.
- **localOnly picker** — `beforeUpload` returns `false` (no request), accumulates across calls in
  multi-select, respects `maxFiles`, and still rejects disallowed extensions.
- **Drop rejection** — one notification per dropped batch, silent when nothing was rejected or no
  `accept` is set.

## Known gaps

- **`ssl-audit-log-drawer.vue` (69.6%)** — the `#list-items` timeline markup never renders because
  the global `FlotoCrudContainer` stub does not invoke its scoped slot. The fetch function,
  formatters and drawer wiring are covered; the row template is not. Closing it needs a local
  crud-container stub that calls the slot with fixture rows.
- **`ssl-certificate-tab.vue` funcs (66.7%)** — the uncovered functions are template-only inline
  handlers on the toolbar buttons (open upload modal / open audit drawer), exercised via the state
  assertions rather than by clicking.
- **Not unit-tested:** `general.less` / `modal.less` (CSS — needs visual regression), and the
  paired `motadata-ui-vue3` `Alert.vue` icon change (different repo).
- **No E2E** — the 8 Dev-owned Playwright categories are out of scope here; use `/e2e-scaffold`
  if the module needs them.

## Commands

```bash
# All SSL-related tests
npx vitest run \
  src/data/__tests__/ssl-certificate.test.js \
  src/modules/organization/__tests__/ssl-certificate-api.test.js \
  src/modules/organization/composables/__tests__/ \
  src/modules/organization/components/ssl-certificate/__tests__/ \
  src/modules/organization/views/__tests__/security.test.js \
  src/modules/admin/admin-module-map/__tests__/meta-ssl-certificate.test.js \
  src/components/__tests__/base-file-picker.test.js \
  src/assets/icons/__tests__/custom-info-circle-outline.test.js

# A single file
npx vitest run src/data/__tests__/ssl-certificate.test.js --reporter=verbose

# Watch while editing
npx vitest src/modules/organization/components/ssl-certificate/__tests__/

# Coverage, then open the HTML report
npx vitest run src/modules/organization/components/ssl-certificate/__tests__/ --coverage
xdg-open coverage/index.html
```
