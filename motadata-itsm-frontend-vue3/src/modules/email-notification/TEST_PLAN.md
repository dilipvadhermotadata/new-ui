# Test Plan — `email-notification` Module

## Module Summary

Admin module for managing event-driven email/Teams/WhatsApp/Google Chat notifications across ITSM modules. Provides a list view (with module tabs and search/filter), an edit view, and three drawers for advanced configuration: Email header/footer settings, Hardware-change configuration, and USB-detection configuration.

**Architecture (no module-specific store):**

- **Routes**: 1 parent (`/email-notification`) + 2 children (list + edit `:moduleName/:id`)
- **Views**: `main.vue` (router shell) + `list.vue` + `edit.vue`
- **Components**: 5 — settings drawer, manage-subscriber form, USB drawer, hardware-change drawer, and a 634-line email-notification-input
- **API**: `email-notification-api.js` with 13 exports + 2 internal transformers
- **External deps (mocked at boundary)**: `useI18n`, `useModules`, `useLicenseComputed`, `getKeywordsApi`, `getConfigurableKeywordsApi`, `getServiceCatalogKeywordsApi`, `KeywordSelector`, `FlotoRichEditor`, qualification builders, recursive transformer

---

## File-by-File Plan

| File                                                          | Layer        | Test Type        | New/Update | Reason                                                                                                                                                            |
| ------------------------------------------------------------- | ------------ | ---------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `config.js`                                                   | Module ID    | Unit (shape)     | New        | Identity keys                                                                                                                                                     |
| `email-notification.js`                                       | Reg glue     | **Skip**         | —          | Trivial `BaseModule` glue                                                                                                                                         |
| `email-notification-routes.js`                                | Routes       | Unit             | New        | 1 parent + 2 children, breadcrumbKey, edit `:moduleName/:id` param                                                                                                |
| `email-notification-api.js`                                   | API          | Unit             | New        | 13 exports + `transformAvailablePermissions` — qual builder branches (name/excludedIds/filterType), ASSET_UPDATE → ASSET coercion, payload transformers, list shape |
| `views/main.vue`                                              | View shell   | Component        | New        | Trivial — renders FlotoModule + RouterView                                                                                                                        |
| `views/list.vue`                                              | View         | Component        | New        | Module tabs change, search, filter type, fetch payload (ASSET_UPDATE → workflowCategory:MAKER_CHECKER), toggle/delete, asset-bucket coercion, refresh expose      |
| `views/edit.vue`                                              | View         | Component        | New        | Fetch by route params (success populates, error replaces to 404), `backRoute` 4 branches, available keywords source switch, save flow, `daysInputEnable` logic  |
| `components/email-settings-drawer.vue`                        | Component    | Component        | New        | Trigger opens drawer (delayed), fetches settings, save flow, cancel flow                                                                                          |
| `components/manage-subscriber-form.vue`                       | Component    | Component        | New        | 8 module-specific subscriber option branches, `showSubscriberForm` matrix (15 modules), `showNoficationSchedule`, formData v-model bridge                          |
| `components/usb-detection-configuration-drawer.vue`           | Component    | Component        | New        | Trigger fetches both APIs (delayed), checkbox toggles supportedDeviceTypes (uniq), submit calls update API + emits refresh                                        |
| `components/hardware-change-configuration-drawer.vue`         | Component    | Component        | New        | Tabs from supportedData keys, configurationTypeMap mapping, excludedTypes guard, permission toggle (add/remove), submit                                           |
| `components/email-notification-input.vue`                     | Component    | Component (shallow) | New     | v-model bridges (subject/content/teamsContent/whatsAppContent/googleChatContent + their *Enable flags + configurableKeyword*), `hasChatModule`, `showGoogleChatEmailIdInput`, `showPlaceholderConfigure` (skip rich editor + DOM focus tests) |

---

## Integration Scenarios

**None.** No Pinia store specific to this module — API layer is mocked at the boundary.

---

## Files NOT Tested

- `email-notification.js` — trivial `BaseModule` registration glue

---

## Count Summary

| Type            | Count |
| --------------- | ----- |
| Unit            | 3     |
| Component       | 8     |
| Integration     | 0     |
| **Total**       | **11** |

---

## Test Locations

```
src/modules/email-notification/__tests__/
  ├── config.test.js
  ├── email-notification-routes.test.js
  ├── email-notification-api.test.js
  ├── components/
  │   ├── email-settings-drawer.test.js
  │   ├── manage-subscriber-form.test.js
  │   ├── usb-detection-configuration-drawer.test.js
  │   ├── hardware-change-configuration-drawer.test.js
  │   └── email-notification-input.test.js
  └── views/
      ├── main.test.js
      ├── list.test.js
      └── edit.test.js
```

---

## Test Type Decision Matrix (aligned with `write-tests` skill)

> **Unit** = one module + mocked collaborators. **Component** = one SFC mounted, children stubbed.
> **Integration** = ≥2 real units, only the outermost boundary (HTTP) mocked. **E2E** = real browser.

| Layer | Test Type | Required? | Reasoning |
|-------|-----------|-----------|-----------|
| API wrapper (`email-notification-api.js`) | Unit | ✅ Yes | One module + mocked HTTP client — **not** Integration |
| Pinia stores | Unit | ❌ N/A | Module has no `src/state/email-notification/`; views call the API directly |
| Vue components (`components/*.vue`) | Component | ✅ Yes | Mount with stubs; assert props, emits, `update:*`, conditional rendering |
| Page views (`views/*.vue`) | Integration | ✅ Yes | Real in-module children + real router; mock only `email-notification-api` |
| Routes (`email-notification-routes.js`) | Unit | ✅ Yes | Child-route shape and meta |
| Config (`config.js`) | Unit | ⚠️ Optional | Static object — shape assertion only |
| Module class (`email-notification.js`) | Unit | ⚠️ Optional | Registration glue — getter assertions only |
| Critical user flows | E2E | ✅ Yes (top 5–10) | Covered by `e2e/*.spec.js` |

---

## Coverage Run — 2026-09-01

**Suite:** 12 test files, 246 tests, all passing (`npx vitest run src/modules/email-notification/`)

**Coverage** (module sources only; `e2e/**` and `__tests__/**` excluded):
Statements 91.6% | Branches 84.1% | Functions 89.8% | Lines 91.8%

### Gaps to Cover

| File | Stmts % | Branches % | Funcs % | Uncovered Lines | Priority | Suggested Action |
|------|---------|-----------|---------|-----------------|----------|------------------|
| `views/list.vue` | 81.3% | 78.3% | 64.3% | 22, 52, 67, 71, 86, 90, 110–114, 212 | 🟡 Med | Uncovered lines are `FlotoCrudContainer` per-column slots and `MTooltip #trigger` bodies — the global stubs render no named slots. Override `FlotoCrudContainer` locally with a stub that yields each column slot |
| `components/email-notification-input.vue` | 88.0% | 79.7% | 90.9% | 78, 139, 454, 482–485, 513–531 | 🟡 Med | The `KeywordSelector` `#before-input` slot bodies and the keyword-popup insert handlers are unexercised |
| `email-notification-api.js` | 91.4% | 83.5% | 86.1% | 63, 71, 80, 127, 136 | 🟡 Med | A few payload-transform branches on the settings/config endpoints |
| `views/edit.vue` | 94.8% | 92.3% | 89.2% | 56, 66, 67, 214 | 🟡 Med | Header action-slot bodies plus `triggerSubmit`'s null-ref arm |
| `components/email-settings-drawer.vue` | 92.3% | 100% | 89.5% | 7, 8 | 🟢 Low | `MTooltip #trigger` fallback markup |
| `components/usb-detection-configuration-drawer.vue` | 97.7% | 75.0% | 96.2% | 6 | 🟢 Low | `MTooltip #trigger` fallback markup |
| `components/hardware-change-configuration-drawer.vue` | 96.4% | 72.2% | 96.5% | 6, 161 | 🟢 Low | `MTooltip #trigger` fallback plus one guard arm |
| `components/manage-subscriber-form.vue` | 100% | 97.8% | 100% | — | 🟢 Low | Statement-complete; one default-argument arm unhit |
| `config.js`, `email-notification.js`, `email-notification-routes.js`, `views/main.vue` | 100% | 100% | 100% | — | ⚪ Skip | Fully covered |

### v-model → `update:*` audit

All 22 `v-model` bindings in the module now have a matching `update:*` assertion:

| Component | v-model bindings | Covered by |
|-----------|------------------|------------|
| `components/email-notification-input.vue` | 12 — `subject`, `content` ×2, `configurableKeywordListEmail`, `teamsContent` ×2, `configurableKeywordListTeams`, `whatsAppTemplateName`, `whatsAppContent`, `googleChatContent`, `googleChatEmailId` (+ the `configurableKeywordListGoogleChat` bridge) | `__tests__/components/email-notification-input.test.js` → `describe('remaining computed setter bridges')` and `describe('v-model bridges')` |
| `components/manage-subscriber-form.vue` | 5 — `recepientEmails`, `technicianIds`, `emails`, `notifyDays`, `notifyReminderDays` | `__tests__/components/manage-subscriber-form.test.js` → `describe('v-model bindings')` |
| `components/email-settings-drawer.vue` | 2 — `formData.header`, `formData.footer` | `__tests__/components/email-settings-drawer.test.js` → `describe('v-model bindings')` |
| `components/hardware-change-configuration-drawer.vue` | 1 — `MTab v-model:activeKey="activeTab"` | `__tests__/components/hardware-change-configuration-drawer.test.js` → `describe('v-model bindings')` |
| `views/edit.vue` | 2 — `ManageSubscriberForm` and `EmailNotificationActionInput`, both onto `notification` | `__tests__/views/edit.test.js` → `describe('v-model bindings')` |
| `views/list.vue` | 1 — `MInput v-model="searchTerm"` | `__tests__/views/list.test.js` — pre-existing fetch-payload test |

**Recurring cause behind the remaining gaps:** the global `FlotoCrudContainer` and `MTooltip` stubs in `src/tests/setup.js` render only the default slot (or none), so every `#trigger` / per-column slot body stays unexecuted. Same pattern already logged for `business-hours` and `computer`.

