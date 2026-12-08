# Test Plan — `product-setup` Module

## Module Summary

The `product-setup` module is a guided onboarding wizard for new admins. It walks users through three guides — **Basic**, **SLA**, and **Automation** — each composed of sections and steps that link to the actual configuration pages elsewhere in the app.

**Architecture (no store, no API):**

- **Routes**: 1 parent (`/setup`) + 4 children (`''`, `basic`, `sla`, `automation`)
- **Views**: `main.vue` (router shell), `setup.vue` (landing page), `basic.vue`, `sla.vue`, `automation.vue` (one per guide)
- **Components**: `guide-header.vue`, `guide-sections.vue`, `guide-section-step.vue`
- **Helpers**: `basic-guide.js`, `sla-guide.js`, `automation-guide.js` (pure data exporters)
- **External deps (mocked at boundary)**: `licenseStore`, `guidedTourStore`, `preferenceStore`, `brandingStore`, `modulesStore`, injected `setupGuideContext` provider

There is **no Pinia store or API layer specific to product-setup**, so this module has no integration scope of its own.

---

## File-by-File Plan

| File                                  | Layer        | Test Type        | New/Update | Reason                                                                                                                                  |
| ------------------------------------- | ------------ | ---------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `config.js`                           | Module ID    | Unit (shape)     | New        | Single object — verify identity keys                                                                                                    |
| `product-setup-routes.js`             | Routes       | Unit             | New        | 1 parent + 4 children, names/paths/lazy components                                                                                      |
| `product-setup.js`                    | Reg glue     | **Skip**         | —          | Trivial `BaseModule` registration                                                                                                       |
| `helper/basic-guide.js`               | Pure data    | Unit             | New        | `pageText` keys + `availableSections()` returns 4 sections / 9 steps with valid `_setup` query payloads                                 |
| `helper/sla-guide.js`                 | Pure data    | Unit             | New        | `pageText` + `availableSections()` returns 2 sections / 2 steps                                                                         |
| `helper/automation-guide.js`          | Pure data    | Unit             | New        | `pageText` + `availableSections()`; branches on `availableModules.includes(REQUEST)` to set `currentModule = 'request' \| 'asset'`      |
| `components/guide-header.vue`         | Component    | Component        | New        | Props, `stepsArr` computed (range vs empty), progress fill class based on `currentSection`                                              |
| `components/guide-section-step.vue`   | Component    | Component        | New        | License-gated `handleLinkClicked`: 3 branches (request-locked steps, sla module, default-allow), emits `link`, computes `navigationRoute`|
| `components/guide-sections.vue`       | Component    | Component        | New        | Section click only when completed, skip section/step buttons, `continueGuide` finds first incomplete, `backToGuide` navigation, slot pass-through |
| `views/main.vue`                      | View shell   | Component        | New        | Loading→ready transition, renders `<RouterView>` once ready                                                                              |
| `views/setup.vue`                     | View         | Component        | New        | `navigateToSetup('basic'\|'sla'\|'automation')` — license gating + router push, `handleSkip` (skip vs permanent skip)                    |
| `views/basic.vue`                     | View         | Component        | New        | `onMounted` calls `setupGuideContext.init('basic', sections)` only when empty; computed forwarding                                       |
| `views/sla.vue`                       | View         | Component        | New        | Same pattern with `'sla'`                                                                                                                |
| `views/automation.vue`                | View         | Component        | New        | Same pattern with `'automation'`                                                                                                         |

---

## Integration Scenarios

**None.** This module has no Pinia store and no API layer of its own. Views consume external stores (license, guidedTour, preference, branding, modules) which are stubbed at their import boundaries. No two-real-units-with-only-HTTP-mocked target exists inside `product-setup`.

---

## Files NOT Tested

- `product-setup.js` — trivial `BaseModule` extension (per matrix)
- `*.svg` — static assets

---

## Count Summary

| Type            | Count |
| --------------- | ----- |
| Unit            | 5     |
| Component       | 8     |
| Integration     | 0     |
| **Total**       | **13** |

---

## Test Locations

```
src/modules/product-setup/__tests__/
  ├── config.test.js
  ├── product-setup-routes.test.js
  ├── helper/
  │   ├── basic-guide.test.js
  │   ├── sla-guide.test.js
  │   └── automation-guide.test.js
  ├── components/
  │   ├── guide-header.test.js
  │   ├── guide-section-step.test.js
  │   └── guide-sections.test.js
  └── views/
      ├── main.test.js
      ├── setup.test.js
      ├── basic.test.js
      ├── sla.test.js
      └── automation.test.js
```
