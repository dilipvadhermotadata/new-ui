# Test Plan — `serviceops-setup` Module

## Module Summary

First-time tenant onboarding wizard. Five sequential steps under `LoginLayout` at `/serviceops-setup`:

1. **Welcome** — version banner + start
2. **Branding** — logo/favicon upload + theme palette
3. **Email** — outgoing email config (Outlook OAuth or "Other")
4. **Technician Invites** — invite multi-technicians (gated by completed email)
5. **Final Review** — status summary + launch ServiceOps

State is persisted via `/tenant-setup/product-wizard` after every step transition. On finish, organization is marked `productSetupDone: true` and the user is redirected to `product-setup` (or to `dashboard` on re-entry once setup is done).

**Architecture (no module-specific store):**

- **Routes**: 1 entry under `LoginLayout`
- **Views**: `index.vue` orchestrates step navigation
- **Components**: 9 components (5 step containers + 4 leaf form parts)
- **API**: `api.js` with 4 exports
- **External deps (mocked at boundary)**: `useOrganizationComputed`/`Methods`, `useBrandingStore`/`Methods`, `usePreferenceComputed`, `useLicenseComputed`, `useNotifications`, `useModulesStore`, `useI18n`, `getRolesApi`, `it-infrastructure-api` (email config CRUD + test), `tenant-prefrences-api`, `@/api`, `@/data/serviceops-setup` transformers, `localStorage`, `window.open`

---

## File-by-File Plan

| File                                       | Layer        | Test Type    | New/Update | Reason                                                                                                                                                                |
| ------------------------------------------ | ------------ | ------------ | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `config.js`                                | Module ID    | Unit (shape) | New        | Identity keys                                                                                                                                                         |
| `serviceops-setup.js`                      | Reg glue     | **Skip**     | —          | Trivial `BaseModule` glue                                                                                                                                             |
| `routes/routes.js`                         | Routes       | Unit         | New        | Single route, `LoginLayout` meta, `public: false`                                                                                                                     |
| `api.js`                                   | API          | Unit         | New        | 4 exports — `getProductWizardApi` (success + catch fallback), `updateProductWizardApi` (server transform), `sendTechnicianInviteApi`, `cancelTechnicianInviteApi`     |
| `components/WelcomeStep.vue`               | Component    | Component    | New        | Renders `appVersion` from license, emits `next` on Start Wizard click                                                                                                 |
| `components/BrandingStep.vue`              | Component    | Component    | New        | drag/drop state per type (light/dark/favicon), `triggerUpload`, `removeImage`, `findMatchingPaletteKey`, theme preview modal open + fallback, `saveBranding` exposes  |
| `components/EmailProviderPicker.vue`       | Component    | Component    | New        | active class on selection, disabled blocks click, `update:modelValue` + `change` emit                                                                                  |
| `components/EmailConfigCard.vue`           | Component    | Component    | New        | Provider-specific fields (other vs outlook), getProviderDisplayName mapping, delete emit, EmailTestConnectionButton mounting                                          |
| `components/EmailConfigForm.vue`           | Component    | Component    | New        | `isNameAndEmailValid` computed (4 branches), conditional fields per provider/auth type, redirect URL copy, expose `validate`                                          |
| `components/EmailTestConnectionButton.vue` | Component    | Component    | New        | outgoing (popover + form) vs incoming (button) branches, processing state, calls test API                                                                              |
| `components/EmailSetupStep.vue`            | Component    | Component    | New        | hasExistingConfig branch (card vs form), provider 'other' shows manual save button, `handleDelete` calls API + emits, OAuth flow guards, watch+emit `email-config-status-change`, defineExpose |
| `components/TechnicianInviteStep.vue`      | Component    | Component    | New        | role load on mount, send guard (sending + role required), duplicate-email guard, send success appends + emits, removeInvite cancel API, defineExpose load/save        |
| `components/FinalReviewStep.vue`           | Component    | Component    | New        | `normalizeStatus` branches (string `completed`/`skipped`/`pending`/non-string), 3-row icon class change                                                                |
| `views/index.vue`                          | View         | Component    | New        | Wizard orchestration: init redirects when productSetupDone, syncs step from existing wizard state, `canSkipCurrentStep` (3 branches), `isNextDisabled` (3 branches), step transitions persist state, finish marks org done + navigates |

---

## Integration Scenarios

**None.** No Pinia store specific to this module. Component tests stub API/composable boundaries.

---

## Files NOT Tested

- `serviceops-setup.js` — trivial `BaseModule` registration glue

---

## Count Summary

| Type            | Count |
| --------------- | ----- |
| Unit            | 3     |
| Component       | 10    |
| Integration     | 0     |
| **Total**       | **13** |

---

## Test Locations

```
src/modules/serviceops-setup/__tests__/
  ├── config.test.js
  ├── api.test.js
  ├── routes/
  │   └── routes.test.js
  ├── components/
  │   ├── WelcomeStep.test.js
  │   ├── BrandingStep.test.js
  │   ├── EmailProviderPicker.test.js
  │   ├── EmailConfigCard.test.js
  │   ├── EmailConfigForm.test.js
  │   ├── EmailTestConnectionButton.test.js
  │   ├── EmailSetupStep.test.js
  │   ├── TechnicianInviteStep.test.js
  │   └── FinalReviewStep.test.js
  └── views/
      └── index.test.js
```
