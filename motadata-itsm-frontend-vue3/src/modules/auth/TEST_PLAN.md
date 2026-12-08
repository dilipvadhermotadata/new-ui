# Auth Module — Test Plan

## Coverage Summary

| # | Source File | Type | Status | Action | Test File |
|---|-----------|------|--------|--------|-----------|
| 1 | config.js | Config | Fully tested | Skip | __tests__/config.test.js |
| 2 | auth-api.js | API | Fully tested | Skip | __tests__/auth-api.test.js |
| 3 | auth.js | Module Entry | Fully tested | Skip | __tests__/auth-module.test.js |
| 4 | helpers/index.js | Helpers | Fully tested | Skip | __tests__/helpers.test.js |
| 5 | routes/routes.js | Routes | Fully tested | Skip | __tests__/routes.test.js |
| 6 | components/TwoFactorVerification.vue | Component | Fully tested | Skip | __tests__/TwoFactorVerification.test.js |
| 7 | components/bg.vue | Component | Untested | Create | __tests__/components/bg.test.js |
| 8 | views/main.vue | View | Partially tested | Update | __tests__/views/main.test.js |
| 9 | views/Login.vue | View | Partially tested | Update | __tests__/views/Login.test.js |
| 10 | views/forgot-password.vue | View | Partially tested | Update | __tests__/views/forgot-password.test.js |
| 11 | views/reset-password.vue | View | Partially tested | Update | __tests__/views/reset-password.test.js |
| 12 | views/signup.vue | View | Partially tested | Update | __tests__/views/signup.test.js |
| 13 | views/change-password-for-requester.vue | View | Partially tested | Update | __tests__/views/change-password-for-requester.test.js |
| 14 | views/two-factor-auth-login.vue | View | Partially tested | Update | __tests__/views/two-factor-auth-login.test.js |
| 15 | views/multi-factor-auth-login.vue | View | Partially tested | Update | __tests__/views/multi-factor-auth-login.test.js |
| 16 | views/register-tenant.vue | View | Partially tested | Create | __tests__/views/register-tenant.test.js |
| 17 | views/approval-page.vue | View | Partially tested | Create | __tests__/views/approval-page.test.js |
| 18 | views/request-page.vue | View | Partially tested | Create | __tests__/views/request-page.test.js |
| 19 | views/sso-login-page.vue | View | Partially tested | Create | __tests__/views/sso-login-page.test.js |
| 20 | views/multi-factor-auth-enroll.vue | View | Partially tested | Create | __tests__/views/multi-factor-auth-enroll.test.js |
| 21 | views/multi-factor-auth-recovery.vue | View | Partially tested | Create | __tests__/views/multi-factor-auth-recovery.test.js |
| 22 | views/multi-factor-auth-reset.vue | View | Partially tested | Create | __tests__/views/multi-factor-auth-reset.test.js |
| 23 | views/user-consent.vue | View | Partially tested | Create | __tests__/views/user-consent.test.js |
| 24 | views/login/system-login.vue | View | Fully tested | Created | __tests__/views/system-login.test.js (44 tests) |
| 25 | views/login/custom-login.vue | View | Partially tested | Create | __tests__/views/custom-login.test.js |
| 26 | views/signup/system-signup.vue | View | Untested | Create | __tests__/views/system-signup.test.js |
| 27 | views/signup/custom-signup.vue | View | Untested | Create | __tests__/views/custom-signup.test.js |
| 28 | views/signup/technician-signup.vue | View | Untested | Create | __tests__/views/technician-signup.test.js |
| 29 | views/forgot-password/system-forgot-password.vue | View | Untested | Create | __tests__/views/system-forgot-password.test.js |
| 30 | views/forgot-password/custom-forgot-password.vue | View | Untested | Create | __tests__/views/custom-forgot-password.test.js |
| 31 | views/reset-password/system-reset-password.vue | View | Untested | Create | __tests__/views/system-reset-password.test.js |
| 32 | views/reset-password/custom-reset-password.vue | View | Untested | Create | __tests__/views/custom-reset-password.test.js |
| 33 | views/change-password-for-requester/system-change-password-for-requester.vue | View | Untested | Create | __tests__/views/system-change-password-for-requester.test.js |
| 34 | views/change-password-for-requester/custom-change-password-for-requester.vue | View | Untested | Create | __tests__/views/custom-change-password-for-requester.test.js |
| 35 | views/two-factor-auth-login/system-two-factor-auth-login.vue | View | Untested | Create | __tests__/views/system-two-factor-auth-login.test.js |
| 36 | views/two-factor-auth-login/custom-two-factor-auth-login.vue | View | Untested | Create | __tests__/views/custom-two-factor-auth-login.test.js |
| 37 | views/two-factor-auth-login/system-multi-factor-auth-login.vue | View | Untested | Create | __tests__/views/system-multi-factor-auth-login.test.js |
| 38 | views/two-factor-auth-login/custom-multi-factor-auth-login.vue | View | Untested | Create | __tests__/views/custom-multi-factor-auth-login.test.js |

## State Files (src/state/auth/)

| # | Source File | Status | Action |
|---|-----------|--------|--------|
| 1 | api.js | Fully tested | Skip |
| 2 | helpers.js | Fully tested | Skip |
| 3 | index.js | Fully tested | Skip |
| 4 | authStore.js | Fully tested (public API) | Skip |

## Execution Order

1. bg.vue (trivial)
2. Wrapper views (main, Login, forgot-password, reset-password, signup, change-password, two-factor, multi-factor)
3. System sub-views (system-login, system-signup, system-forgot-password, system-reset-password, system-change-password, system-two-factor, system-multi-factor)
4. Custom sub-views (custom-login, custom-signup, custom-forgot-password, custom-reset-password, custom-change-password, custom-two-factor, custom-multi-factor)
5. Standalone views (register-tenant, approval-page, request-page, sso-login-page, multi-factor-auth-enroll, multi-factor-auth-recovery, multi-factor-auth-reset, user-consent, technician-signup)
