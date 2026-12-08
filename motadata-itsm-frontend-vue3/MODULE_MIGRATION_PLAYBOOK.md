## Vue 2 → Vue 3 Module Migration Playbook (Motadata ITSM)

This playbook captures the exact steps and patterns used to migrate the Purchase module to Vue 3. Reuse these steps for other modules to keep the migration consistent.

### 1) Enable the module and routes
- Register the module in `src/modules/available-modules.js` by importing the module and instantiating it in the exported array.
- Ensure the module class extends `BaseModule` and sets `this.routes`:
  - Example: `src/modules/{module}/{module}.js` → extend `BaseModule` and attach `routes`.
- Convert routes to Vue 3 dynamic imports with `.vue` extensions and remove legacy lazy-loader:
  - Example: `src/modules/{module}/{module}-routes.js` → `component: () => import('./views/list.vue')` etc.

### 2) List page setup
- Create/convert `views/list.vue` to Composition API. Follow the Contracts/Ticket list layout with `FlotoCrudContainer`.
- Use module preferences and page helpers via Pinia helper composables:
  - `useFormComputed`, `usePageComputed/usePageMethods`, `usePreferenceComputed/usePreferenceMethods`.
- Fetch list data using the module `{module}-api.js` search function.
- Column model:
  - Build available columns with module `helpers/table-columns.js` and form fields.
  - Save column preferences via `preferenceMethods.updateModulePreference`.

### 3) List row component
- Create `components/list-table-row.vue` using Composition API.
- Update all pickers to Vue 3 v-model pattern:
  - Old: `:value` + `@change`
  - New: `:model-value` + `@update:model-value`
- Examples (used widely):
  - `FlotoStatusPicker`, `FlotoTechnicianPicker`, `CostCenterPicker`, `GlCodePicker`, `FlotoApprovalStatusPicker`.
- Keep read-only fields and date formatting with shared `filters/datetime` and currency formatting via `useCurrencyFormatter`.
- Optional: conditionally fetch vendor names when `vendorId` column is visible.

### 4) Module initialization composable
- Create `src/modules/{module}/composables/useInit{Module}Module.js`.
- Initialize essentials used by list and detail pages:
  - `pageMethods.fetchPage(Constants.{MODULE})`
  - `preferenceMethods.initPreference()`
  - `statusMethods.fetch(Constants.{MODULE})`
  - Any required entities (e.g., technicians, companies) and fetch the module form.
- Call this composable in `views/main.vue` on mounted.

### 5) Detail page shell
- Build `views/view.vue` to mirror Ticket navigation controls:
  - Use `FlotoFixedView` and module `DetailView` component.
  - Hook prev/next navigation via Page store computed helpers and Bus events.
  - Provide a back-link using `modulesStore.getModuleRoute('{module}', undefined)`.

### 6) Detail container component
- Create `components/detail.vue` (module-level container using the generic `DetailView` from the module):
  - Header with resource name, back button, requester/time row, and system tags.
  - Primary row, tags row, additional information panel with expand/collapse.
  - Sidebar with toggle and dynamic width.
  - Expose `@expansion-change` upwards.
- Keep the API contract the same:
  - `getApi`, `updateApi`, `deleteApi` from `{module}-api.js`.
  - `updateApi` is injected into the internal layout to update partial changes.

### 7) Internal detail components (detail folder)
- `components/detail/detail.vue`
  - Composes header + main detail + sidebar; forwards update calls.
  - Loads tabs via lazy components; first tab is `{module}-detail-tab.vue`.
- `components/detail/primary-row.vue`
  - Read-only and editable fields: status, order number, cost (with currency), cost center, required/order dates.
  - Uses Composition API and v-model (`modelValue`) emitting merged changes.
- `components/detail/tags-row.vue`
  - Read-only approval status and tags display.
- `components/detail/system-tags-row.vue`
  - Shows approval status chip and approval requester tag (when in approval context).
- `components/detail/sidebar.vue`
  - Owner, vendor, GL code, print template, invoice/payment status, totals, timestamps, created/updated by.
  - Enforce pickers’ Vue 3 v-model and disable invoice/payment based on purchase status (or module rules).

### 8) Detail main tab
- `components/{module}-detail-tab.vue` (e.g., `purchase-detail-tab.vue`):
  - Render item summary/line-items (e.g., `OrderItemSection`) with calculated totals.
  - Show shipping/billing addresses, terms, and signing authorities (read-only here).
  - Compute totals with module helper (e.g., `helpers/utils.calculateTotal`).
  - Filter custom price fields using `resource.fieldValueDetails` + `priceCustomFields`.

### 9) Picker migration rules
- Switch all pickers to Vue 3 syntax:
  - `:model-value="value"` and `@update:model-value="(v) => ..."`.
- Keep read-only pickers with `disabled` and pass `as-input` when inline rendering is needed.
- Confirm component names and prop casing match existing project pickers.

### 10) i18n and utilities
- Use `useI18n` composable (`t`, `tc`) instead of `$t` in script.
- Use shared date/currency utilities:
  - `filters/datetime`, `filters/timeago`, `useCurrencyFormatter`.

### 11) Navigation and page state
- For view pages, derive `previousId`/`nextId` from Page store helpers.
- Listen and respond to `Bus` events for next/previous navigation.
- On destroy, unbind Bus listeners.

### 12) APIs and transforms
- Keep module `{module}-api.js` functions:
  - `search{Modules}Api`, `getApi`, `updateApi`, `deleteApi`, and any bulk helpers.
  - Apply transforms (`transform{Entity}ForList/Detail/Server`) consistently.

### 13) Common pitfalls checklist
- Ensure `.vue` extensions are present in all imports.
- Replace all `:value/@change` with `:model-value/@update:model-value`.
- Keep routes using `component: () => import('./views/... .vue')`.
- Confirm `BaseModule` inheritance and `routes` wiring.
- Run lints after edits to catch missed imports or prop mismatches.

### 14) Suggested next steps per module
- Implement action menu and action items (archive/cancel/close/etc.).
- Implement settlements tab (invoices/payments) if applicable.
- Wire approval, relation, audit, email tabs similarly to Ticket.

### 15) File map (reference from Purchase migration)
- Enable module: `src/modules/available-modules.js`, `src/modules/purchase/purchase.js`
- Routes: `src/modules/purchase/purchase-routes.js`
- Listing: `src/modules/purchase/views/list.vue`, `components/list-table-row.vue`
- Init composable: `src/modules/purchase/composables/useInitPurchaseModule.js`
- View shell: `src/modules/purchase/views/view.vue`
- Detail container: `src/modules/purchase/components/detail.vue`
- Internal detail: `src/modules/purchase/components/detail/*`
- Main tab: `src/modules/purchase/components/purchase-detail-tab.vue`

This guide is intentionally module-agnostic; replace `purchase` with your target module name and adjust fields and tabs per module domain.


