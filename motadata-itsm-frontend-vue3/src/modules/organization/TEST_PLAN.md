# TEST PLAN — organization module

## Status
- Existing tests: 6 files (passing 51/51)
- Uncovered source files: 86
- Mode: Fresh (new test files for uncovered files)

## Coverage Map

| Source File | Status | Test File | Action |
|---|---|---|---|
| admin-audit-api.js | Untested | `__tests__/admin-audit-api.test.js` | Create |
| company-api.js | Untested | `__tests__/company-api.test.js` | Create |
| department-api.js | Untested | `__tests__/department-api.test.js` | Create |
| impact-api.js | Untested | `__tests__/impact-api.test.js` | Create |
| ip-address-restriction-api.js | Untested | `__tests__/ip-address-restriction-api.test.js` | Create |
| location-api.js | Untested | `__tests__/location-api.test.js` | Create |
| msp-api.js | Untested | `__tests__/msp-api.test.js` | Create |
| priority-api.js | Untested | `__tests__/priority-api.test.js` | Create |
| privacy-setting-api.js | Untested | `__tests__/privacy-setting-api.test.js` | Create |
| project-preferences-api.js | Untested | `__tests__/project-preferences-api.test.js` | Create |
| task-type-api.js | Untested | `__tests__/task-type-api.test.js` | Create |
| tenant-management-api.js | Untested | `__tests__/tenant-management-api.test.js` | Create |
| tenant-prefrences-api.js | Untested | `__tests__/tenant-prefrences-api.test.js` | Create |
| urgency-api.js | Untested | `__tests__/urgency-api.test.js` | Create |
| user-security-api.js | Untested | `__tests__/user-security-api.test.js` | Create |
| leave-management/leave-type-api.js | Untested | `leave-management/__tests__/leave-type-api.test.js` | Create |
| helpers/announcement-permissions.js | Untested | `helpers/__tests__/announcement-permissions.test.js` | Create |
| helpers/color-pallette.js | Untested | `helpers/__tests__/color-pallette.test.js` | Create |
| helpers/option-map.js | Untested | `helpers/__tests__/option-map.test.js` | Create |
| components/utils.js | Untested | `components/__tests__/utils.test.js` | Create |
| views/theme/utils.js | Untested | `views/theme/__tests__/utils.test.js` | Create |
| views/main.vue | Untested | `views/__tests__/main.test.js` | Create |
| views/priority-list.vue | Untested | `views/__tests__/priority-list.test.js` | Create |
| views/urgency-list.vue | Untested | `views/__tests__/urgency-list.test.js` | Create |
| views/impact-list.vue | Untested | `views/__tests__/impact-list.test.js` | Create |
| views/department-list.vue | Untested | `views/__tests__/department-list.test.js` | Create |
| views/location-list.vue | Untested | `views/__tests__/location-list.test.js` | Create |
| views/task-type-list.vue | Untested | `views/__tests__/task-type-list.test.js` | Create |
| views/security.vue | Untested | `views/__tests__/security.test.js` | Create |
| views/privacy-setting.vue | Untested | `views/__tests__/privacy-setting.test.js` | Create |
| views/msp.vue | Untested | `views/__tests__/msp.test.js` | Create |
| views/proxy-server-config-view.vue | Untested | `views/__tests__/proxy-server-config-view.test.js` | Create |
| views/leave-management/leave-management.vue | Untested | `views/leave-management/__tests__/leave-management.test.js` | Create |
| views/leave-management/leave-type-list.vue | Untested | `views/leave-management/__tests__/leave-type-list.test.js` | Create |
| announcement-api.js | Covered | — | Skip |
| config.js | Covered | — | Skip |
| organization.js | Covered | — | Skip |
| organization-routes.js | Covered | — | Skip |
| password-policy-api.js | Covered | — | Skip |
| user-sessions-api.js | Covered | — | Skip |
| components/user-sessions.vue | Covered | — | Skip |
| components/admin-audit/operation-activity.vue | Covered | — | Skip |

> Vue components (admin-audit/*, components/*, views/account, views/branding*, views/theme/static-pages, views/theme/theme*, views/msp components) are tested via their parent view tests.
