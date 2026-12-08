# Digital Signature — Test Plan

Module: `src/modules/digital-signature/` + `src/state/digital-signature/`
Owner: Aditya
Status: Implemented — 274 tests passing.

## Module Summary
Configure DocuSign providers and signature templates for 5 modules (request / service_catalog / change / purchase / contract). Wizard-driven document builder with signer fields, drag-drop placement, A4 PDF preview, and PDF export.

- Module class extends `BaseModule`; `routes = []` because routes are registered as admin children — no `digital-signature-routes.js` file exists, so the canonical `<module>-routes.test.js` is intentionally skipped per the test matrix.
- 14 API endpoints (providers CRUD + test-connection; templates CRUD + preview/by-id; signature requests: send/search/remove/remind/download).
- Pinia store: `providers` state; getters `providerMap`, `providerOptions`; actions `init`, `fetchProviders`, `getProviderName`, `destroy`.
- 3 utility modules + 1 composable for PDF export.
- 4 views, 7 components, 2-step wizard.

## File-by-file Plan

| File | Layer | Test Type | New/Update |
|---|---|---|---|
| `digital-signature.js` | module | Unit (MANDATORY) | New |
| `config.js` | config | Unit (MANDATORY) | New |
| `digital-signature-api.js` | api | Unit (MANDATORY) | New |
| `utils/document-content-utils.js` | utility | Unit | New |
| `utils/pdf-export-utils.js` | utility | Unit | New |
| `utils/pdf-styles.js` | constants | Unit | New |
| `composables/usePdfExport.js` | composable | Unit | New |
| `state/digital-signature/digitalSignatureStore.js` | store | Unit | New |
| `state/digital-signature/helpers.js` | helpers | Integration | New |
| `components/digital-signature-provider-drawer.vue` | component | Component | New |
| `components/digital-signature-template-drawer.vue` | component | Component | New |
| `components/set-signer-modal.vue` | component | Component | New |
| `components/document-signers-list.vue` | component | Component | New |
| `components/provider-list-table-row.vue` | component | Component | New |
| `components/template-list-table-row.vue` | component | Component | New |
| `components/pdf-preview.vue` | component | Component | New |
| `components/wizard/digital-signature-wizard.vue` | component | Component | New |
| `components/wizard/steps/template-details-step.vue` | component | Component | New |
| `components/wizard/steps/document-setup-step.vue` | component | Component | New |
| `views/digital-signature-layout.vue` | view | Integration | New |
| `views/provider-list.vue` | view | Integration | New |
| `views/template-list.vue` | view | Integration | New |
| `views/template-builder.vue` | view | Integration | New |

## Cross-cutting Integration Scenarios

- `__tests__/integration/provider-crud-flow.test.js` — provider-list view + drawer + api: open → fill → save → list refresh.
- `__tests__/integration/template-wizard-flow.test.js` — wizard steps 1 → 2 → save with `signerTabConfigs` derived from fields.

## Files Not Tested

- `pdf-styled-content.css` — pure CSS, not testable.
- `DOCUSIGN_INTEGRATION.md`, `PREVIEW_SAVE_STRUCTURE.md`, `WORKFLOW_OVERVIEW.md`, `DESIGN_SIGNATURE_IN_HTML.md` — documentation only.
- No `*-routes.js` file in module — admin-child registration; routes test skipped per matrix.

## Counts

| Type | Count |
|---|---|
| Unit | 8 |
| Component | 10 |
| Integration | 6 (1 helpers + 4 views + 2 cross-cutting) |
| **Total** | **24** |

## Coverage (statement, last run)

| File | Pct |
|---|---:|
| `digital-signature.js` | 100% |
| `config.js` | 100% |
| `digital-signature-api.js` | 100% |
| `utils/document-content-utils.js` | 100% |
| `utils/pdf-export-utils.js` | 100% |
| `utils/pdf-styles.js` | 100% |
| `composables/usePdfExport.js` | 100% |
| `state/digital-signature/digitalSignatureStore.js` | 100% |
| `state/digital-signature/helpers.js` | 100% |
| `state/digital-signature/index.js` | 100% |
| `components/digital-signature-provider-drawer.vue` | 100% |
| `components/digital-signature-template-drawer.vue` | 91.8% |
| `components/set-signer-modal.vue` | 96.2% |
| `components/document-signers-list.vue` | 79% |
| `components/provider-list-table-row.vue` | 100% |
| `components/template-list-table-row.vue` | 100% |
| `components/pdf-preview.vue` | 89% |
| `components/wizard/digital-signature-wizard.vue` | 97.3% |
| `components/wizard/steps/template-details-step.vue` | 100% |
| `components/wizard/steps/document-setup-step.vue` | 68.4% |
| `views/digital-signature-layout.vue` | 97.4% |
| `views/provider-list.vue` | 100% |
| `views/template-list.vue` | 100% |
| `views/template-builder.vue` | 96.8% |

### Known gaps

- `document-setup-step.vue` (68%) — DOCX upload (`mammoth.convertToHtml`) and several drag-image / page-resize branches are exercised through the live editor at runtime; not unit-tested.
- `document-signers-list.vue` (79%) — deep watcher on `signerTabConfigs` payload accumulator (no-emit branch) and a few orphan-cleanup edge cases.
- `pdf-preview.vue` (89%) — DOM-measurement heuristics in `splitContentIntoPages` (jsdom returns zero heights, so multi-page splits cannot be exercised without integration with a real layout engine).
- `set-signer-modal.vue` (96%) — one branch where `formUserOptionsFromApi` returns a non-array; covered indirectly.

## Quick Commands

```bash
# Run all digital-signature tests
npx vitest run src/modules/digital-signature src/state/digital-signature

# Run a single file
npx vitest run src/modules/digital-signature/__tests__/digital-signature-module.test.js --reporter=verbose

# Coverage for digital-signature module only
npx vitest run --coverage \
  src/modules/digital-signature src/state/digital-signature

# Open coverage report
xdg-open coverage/index.html
```
