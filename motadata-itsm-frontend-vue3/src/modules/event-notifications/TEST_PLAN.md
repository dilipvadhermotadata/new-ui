# Test Plan — `event-notifications` Module

## Module Summary

Admin module that hosts event-driven notifications under three tabs: app/email, SMS, and SMS Gateway configuration. Reuses the email-notification list view inside a tab; provides SMS-specific list, edit, and gateway-config UIs. Permission-gated by `admin.automation` (or `admin.service_catalog` when nested under service-catalog).

**Architecture (no module-specific store):**

- **Routes**: 1 parent (`/event-notifications`) + 3 children (list + email-edit + sms-edit)
- **Views**: `main.vue` (permission gate) + `list.vue` (tabs)
- **Components**: 5 — `additional-parameters`, `sms-config-form`, `sms-gatway-config-tab`, `sms-notification-edit`, `sms-notification-list`
- **API**: `event-notifications-api.js` with 6 exports + 4 internal transformers (sms-config + notification)
- **Helpers**: `helpers/utils.js` exports `availableModules` array
- **External deps (mocked at boundary)**: `useI18n`, `useModules`, `useLicenseComputed`, `usePreferenceComputed`, qualification builders, `TransformKeyword`, lodash GroupBy, `KeywordSelector`, `MultipleFormItems`, `PasswordInput`, `SmsActionInput`, `EmailNotificationList`, `AutomationFilterPicker`

---

## File-by-File Plan

| File                                                | Layer        | Test Type    | New/Update | Reason                                                                                                                                               |
| --------------------------------------------------- | ------------ | ------------ | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `config.js`                                         | Module ID    | Unit (shape) | New        | Identity keys                                                                                                                                        |
| `event-notifications.js`                            | Reg glue     | **Skip**     | —          | Trivial `BaseModule` glue                                                                                                                            |
| `event-notifications-routes.js`                     | Routes       | Unit         | New        | 1 parent + 3 children, breadcrumbKey `automation`, edit `:moduleName/:id` + sms-edit                                                                  |
| `event-notifications-api.js`                        | API          | Unit         | New        | All 6 exports + transformers — disabled-only fast-path in `transformSmsConfigForServer`, qual builder branches, GroupBy of supportedData             |
| `helpers/utils.js`                                  | Pure data    | Unit         | New        | `availableModules` array contents                                                                                                                    |
| `views/main.vue`                                    | View shell   | Component    | New        | Permission gate: SERVICE_CATALOG → admin.service_catalog, else admin.automation; renders RouterView only on permission pass                          |
| `views/list.vue`                                    | View         | Component    | New        | initial currentTab from `route.query.type`, hasRequestModule controls SMS tab visibility, renders embedded EmailNotificationList / SmsNotificationList / SMSGatwayConfigTab |
| `components/additional-parameters.vue`              | Component    | Component    | New        | label switches by `supportedData` (parameters vs headers), v-model bridge falls back to []                                                            |
| `components/sms-config-form.vue`                    | Component    | Component    | New        | Conditional fields by `enable` / `httpMethod==='post'` / `secureApi`, requestBody computed bridge                                                     |
| `components/sms-gatway-config-tab.vue`              | Component    | Component    | New        | Fetch on setup, processing flag, update flow                                                                                                         |
| `components/sms-notification-edit.vue`              | Component    | Component    | New        | Fetch by route params (success populates, failure replaces to 404), `daysInputEnable` from notifyDays, save flow + back-route navigation             |
| `components/sms-notification-list.vue`              | Component    | Component    | New        | Module tab change (initial guard), search + filter type, fetch payload composition, toggleEnableApi wiring                                            |

---

## Integration Scenarios

**None.** No Pinia store specific to this module.

---

## Files NOT Tested

- `event-notifications.js` — trivial `BaseModule` registration glue

---

## Count Summary

| Type            | Count |
| --------------- | ----- |
| Unit            | 4     |
| Component       | 7     |
| Integration     | 0     |
| **Total**       | **11** |

---

## Test Locations

```
src/modules/event-notifications/__tests__/
  ├── config.test.js
  ├── event-notifications-routes.test.js
  ├── event-notifications-api.test.js
  ├── helpers/
  │   └── utils.test.js
  ├── components/
  │   ├── additional-parameters.test.js
  │   ├── sms-config-form.test.js
  │   ├── sms-gatway-config-tab.test.js
  │   ├── sms-notification-edit.test.js
  │   └── sms-notification-list.test.js
  └── views/
      ├── main.test.js
      └── list.test.js
```
