# Purchase Module — Test Plan

**Generated**: 2026-03-26
**Target**: 100% code coverage
**Module Path**: src/modules/purchase/

## Coverage Summary

| File | Type | Existing Tests | Status |
|------|------|----------------|--------|
| config.js | Config | None | No tests |
| purchase-api.js | API | None | No tests |
| invoice-api.js | API | None | No tests |
| payment-api.js | API | None | No tests |
| helpers/status.js | Utility | None | No tests |
| helpers/utils.js | Utility | None | No tests |
| helpers/table-columns.js | Utility | None | No tests |
| purchase.js | Module Entry | None | No tests |
| purchase-routes.js | Routes | None | No tests |
| composables/useInitPurchaseModule.js | Composable | None | No tests |
| views/main.vue | View | None | No tests |
| views/list.vue | View | None | No tests |
| views/create.vue | View | None | No tests |
| views/edit.vue | View | None | No tests |
| views/view.vue | View | None | No tests |
| components/purchase-form.vue | Component | None | No tests |
| components/detail.vue | Component | None | No tests |
| components/list-table-row.vue | Component | None | No tests |
| components/action-menu.vue | Component | None | No tests |
| components/cancel-purchase-btn.vue | Component | None | No tests |
| components/close-purchase-btn.vue | Component | None | No tests |
| components/address-drawer.vue | Component | None | No tests |
| components/order-po-drawer.vue | Component | None | No tests |
| components/product-catalog-list-drawer.vue | Component | None | No tests |
| components/purchase-detail-tab.vue | Component | None | No tests |
| components/receive-item-drawer.vue | Component | None | No tests |
| components/signing-authority-mapping.vue | Component | None | No tests |
| components/detail/detail.vue | Component | None | No tests |
| components/detail/primary-row.vue | Component | None | No tests |
| components/detail/tags-row.vue | Component | None | No tests |
| components/detail/sidebar.vue | Component | None | No tests |
| components/detail/system-tags-row.vue | Component | None | No tests |
| components/form-components/order-item-section.vue | Component | None | No tests |
| components/form-components/purchase-item-drawer.vue | Component | None | No tests |
| components/form-components/purchase-item-row.vue | Component | None | No tests |
| components/form-components/purchase-item-list.vue | Component | None | No tests |
| components/settlement-tab/settlements-tab.vue | Component | None | No tests |
| components/settlement-tab/invoice-container.vue | Component | None | No tests |
| components/settlement-tab/invoice-form.vue | Component | None | No tests |
| components/settlement-tab/payment-container.vue | Component | None | No tests |
| components/settlement-tab/payment-form.vue | Component | None | No tests |
| components/action-menu-items/archive.vue | Component | None | No tests |
| components/action-menu-items/cancel-purchase-btn.vue | Component | None | No tests |
| components/action-menu-items/print.vue | Component | None | No tests |

## Test Files to Create

### 1. `__tests__/unit/config.test.js` (Unit)
**Source**: `config.js`
- [ ] Exports required keys (name, translationKey, routePrefix, routeNamePrefix)
- [ ] Has correct module name 'purchase'
- [ ] directRoutesAvailable is true
**Estimated tests**: 3

### 2. `__tests__/unit/purchase-api.test.js` (Unit)
**Source**: `purchase-api.js`
- [ ] `searchPurchasesApi()` — POST /purchase/search/byqual with qualifications
- [ ] `searchPurchasesApi()` — passes limit/offset/sort params
- [ ] `searchPurchasesApi()` — transforms response via transformPurchaseForList
- [ ] `getApi()` — GET /{moduleName}/{id}, transforms via transformPurchaseForDetail
- [ ] `updateApi()` — PATCH /purchase/{id} with transformPurchaseForServer
- [ ] `createApi()` — POST /purchase with transformPurchaseForServer
- [ ] `createOrderPOApi()` — POST /purchase/order/{id}
- [ ] `bulkUpdateApi()` — PATCH purchase/bulk/update, handles success/failure IDs
- [ ] `bulkUpdateApi()` — shows success toast for multiple items
- [ ] `deleteApi()` — DELETE /purchase/{id}
- [ ] `bulkDeleteApi()` — DELETE /purchase/bulk/delete with objectIds
- [ ] `bulkUnarchiveApi()` — POST /purchase/bulk/restore
- [ ] `updateReceivedItemApi()` — PATCH /purchase/item/{id}
**Mocks needed**: `@/api`, `@/data/purchase`, `@ui`, `@utils/get-module-translator`
**Estimated tests**: 13

### 3. `__tests__/unit/invoice-api.test.js` (Unit)
**Source**: `invoice-api.js`
- [ ] `getInvoicesApi()` — POST /purchase/{poId}/invoice/search/byqual
- [ ] `getInvoicesApi()` — builds qualifications from filter (name, enabled)
- [ ] `getInvoicesApi()` — no qualifications when filter empty
- [ ] `createInvoiceApi()` — POST /purchase/{poId}/invoice
- [ ] `updateInvoiceApi()` — PATCH /purchase/invoice/{id}
- [ ] `deleteInvoiceApi()` — DELETE /purchase/invoice/{id}
**Mocks needed**: `@api`, `@utils/get-module-translator`, `@data/qualification`, `@data/invoice`
**Estimated tests**: 6

### 4. `__tests__/unit/payment-api.test.js` (Unit)
**Source**: `payment-api.js`
- [ ] `getPaymentApi()` — POST /purchase/{poId}/payment/search/byqual
- [ ] `getPaymentApi()` — builds qualifications from filter
- [ ] `getPaymentApi()` — no qualifications when filter empty
- [ ] `createPaymentApi()` — POST /purchase/{poId}/payment
- [ ] `updatePaymentApi()` — PATCH /purchase/payment/{id}
- [ ] `deletePaymentApi()` — DELETE /purchase/payment/{id}
**Mocks needed**: `@api`, `@utils/get-module-translator`, `@data/qualification`, `@data/payment`
**Estimated tests**: 6

### 5. `__tests__/unit/helpers-status.test.js` (Unit)
**Source**: `helpers/status.js`
- [ ] Exports all 9 purchase statuses
- [ ] Each status has correct system name
**Estimated tests**: 2

### 6. `__tests__/unit/helpers-utils.test.js` (Unit)
**Source**: `helpers/utils.js`
- [ ] `calculateTax()` — correct percentage calculation
- [ ] `isValidNumberForInput()` — valid numbers, negatives, decimals
- [ ] `isValidNumberForInput()` — rejects invalid inputs
- [ ] `getValidNumber()` — valid returns value, invalid returns 0
- [ ] `isValidPercentage()` — valid range 0-100
- [ ] `getValidPercentage()` — valid returns value, invalid returns 0
- [ ] `calculateTotal()` — subTotal, discount, totalNet, totalCost
- [ ] `calculateTotal()` — with custom fields (add/subtract operations)
- [ ] `calculateTotal()` — percentage vs fixed custom fields
- [ ] `valueFormatter()` — leading zeros, all zeros, normal values
- [ ] `priceChecker()` — valid and invalid prices
- [ ] `percentageChecker()` — valid, empty, invalid percentages
- [ ] `qtyChecker()` — normal, zero (not allowed), zero (allowed), NaN, empty
- [ ] `getVendorFromId()` — finds vendor, returns undefined when not found
- [ ] `getTotalAmount()` — price * qty + tax
**Estimated tests**: 15

### 7. `__tests__/unit/helpers-table-columns.test.js` (Unit)
**Source**: `helpers/table-columns.js`
- [ ] Returns 25 default columns with correct keys
- [ ] Default columns have required fields (name, key, order)
- [ ] Appends custom fields after defaults
- [ ] Custom datetime fields get wider width
- [ ] Custom dependent fields include tree
- [ ] Returns frozen array
**Mocks needed**: `@utils/get-module-translator`, `lodash/maxBy`
**Estimated tests**: 6

### 8. `__tests__/unit/purchase-module.test.js` (Unit)
**Source**: `purchase.js`
- [ ] Extends BaseModule
- [ ] Has correct name 'purchase'
- [ ] Has routes from purchase-routes
**Estimated tests**: 3

### 9. `__tests__/unit/purchase-routes.test.js` (Unit)
**Source**: `purchase-routes.js`
- [ ] Has correct root path /purchase
- [ ] Has 4 child routes (list, create, edit, view)
- [ ] Route names follow convention (purchase, purchase.create, purchase.edit, purchase.view)
- [ ] All components are lazy-loaded
- [ ] Edit route has :id param
- [ ] View route has :id param
**Estimated tests**: 6

### 10. `__tests__/unit/useInitPurchaseModule.test.js` (Unit)
**Source**: `composables/useInitPurchaseModule.js`
- [ ] Returns async function
- [ ] Calls all required init functions in parallel
- [ ] Sets current module when setCurrentModule=true
- [ ] Does nothing when moduleName is falsy
**Mocks needed**: All state helpers, Constants, modulesStore
**Estimated tests**: 4

### 11. `__tests__/views/main.test.js` (View)
**Source**: `views/main.vue`
- [ ] Renders FlotoModule wrapper
- [ ] Calls initPurchaseModule on mount
- [ ] Cleans up page store on route leave
**Estimated tests**: 3

### 12. `__tests__/views/list.test.js` (View)
**Source**: `views/list.vue`
- [ ] Renders FlotoCrudContainer
- [ ] getPurchases calls searchPurchasesApi with transformed qualifications
- [ ] Columns computed from form and preferences
- [ ] handleExportSubmit builds correct payload
- [ ] updatePurchase with note-required fields opens drawer
- [ ] updatePurchase without note fields calls updateApi
- [ ] handleNoteAdded triggers update with pending changes
- [ ] handleConfirmDialogRule triggers update
**Estimated tests**: 8

### 13. `__tests__/views/create.test.js` (View)
**Source**: `views/create.vue`
- [ ] Renders with default purchase values
- [ ] submitForm delegates to form ref
- [ ] handleFormSubmitted calls createApi and navigates to view
- [ ] Processing state during submission
**Estimated tests**: 4

### 14. `__tests__/views/edit.test.js` (View)
**Source**: `views/edit.vue`
- [ ] Shows loading state initially
- [ ] Loads purchase data on mount
- [ ] Handles missing signing authorities
- [ ] Navigates to 404 on API error
- [ ] handleFormSubmitted calls updateApi and navigates
**Estimated tests**: 5

### 15. `__tests__/views/view.test.js` (View)
**Source**: `views/view.vue`
- [ ] Renders DetailView with correct props
- [ ] Shows prev/next navigation when IDs exist
- [ ] handleDeleted navigates to purchase list
- [ ] Registers Bus events on mount, cleans up on unmount
**Estimated tests**: 4

### 16-25. `__tests__/components/*.test.js` (Component tests)
One test file per component covering: smoke test, props, emits, methods, conditional rendering.

**Estimated tests per component**: 3-8

| Component File | Est. Tests |
|---------------|------------|
| purchase-form.vue | 8 |
| detail.vue (main) | 8 |
| list-table-row.vue | 6 |
| action-menu.vue | 6 |
| cancel-purchase-btn.vue | 4 |
| close-purchase-btn.vue | 4 |
| address-drawer.vue | 4 |
| order-po-drawer.vue | 5 |
| purchase-detail-tab.vue | 4 |
| receive-item-drawer.vue | 4 |
| signing-authority-mapping.vue | 4 |
| detail/detail.vue | 5 |
| detail/primary-row.vue | 4 |
| detail/tags-row.vue | 3 |
| detail/sidebar.vue | 5 |
| detail/system-tags-row.vue | 3 |
| form-components/order-item-section.vue | 6 |
| form-components/purchase-item-drawer.vue | 4 |
| form-components/purchase-item-row.vue | 6 |
| form-components/purchase-item-list.vue | 4 |
| settlement-tab/settlements-tab.vue | 3 |
| settlement-tab/invoice-container.vue | 5 |
| settlement-tab/invoice-form.vue | 3 |
| settlement-tab/payment-container.vue | 5 |
| settlement-tab/payment-form.vue | 3 |
| action-menu-items/archive.vue | 3 |
| action-menu-items/cancel-purchase-btn.vue | 4 |
| action-menu-items/print.vue | 3 |
| product-catalog-list-drawer.vue | 3 |

## Execution Order
1. Config (no dependencies)
2. Helpers: status.js, utils.js, table-columns.js (pure functions)
3. API layer: purchase-api, invoice-api, payment-api (mock Api client)
4. Module entry: purchase.js (mock routes/config)
5. Routes: purchase-routes.js
6. Composable: useInitPurchaseModule.js (mock all store helpers)
7. Views: main, list, create, edit, view
8. Components: all components

## Total Estimated Tests: ~210
## Target Coverage: 100% statements, 100% branches, 100% functions
