# Test Plan — tenant-registration

Module: `src/modules/tenant-registration/`
Date: 2026-05-05
Existing tests: none

## Module summary

Standalone module that handles tenant signup and activation outside the authenticated app:

- **Register**: collects `name`, `email`, `password`, `companyName`, `contactNo`, `timezone` and POSTs to `/public/register`.
- **Activate**: receives an activation `token` via query string, validates it on mount via `/public/checkvalidity`, then lets the user set a password and POSTs to `/public/register/activate`.

Both routes are public (`meta.public: true`) and use the `LoginLayout`. The module has no Pinia store of its own — it consumes `useTimezoneStore` for timezone options.

## File-by-file plan

| File | Layer | Test Type | New/Update | Reason |
|------|-------|-----------|------------|--------|
| `config.js` | config | Unit | New | Static shape assertion |
| `helpers/index.js` | utility | Unit | New | Pure `transformRegisterData` mapping |
| `tenant-registration-api.js` | API | Unit | New | 3 exports — verify endpoint, method, payload, transform |
| `tenant-registration-routes.js` | routes | Unit | New | Parent + 2 child routes, meta, lazy components |
| `tenant-registration.js` | module class | Unit | New | BaseModule extension constructor + `getRoutes()` |
| `views/main.vue` | view | Component | New | RouterView wrapper |
| `views/register-tenant.vue` | view | Component | New | Form render, timezone fetch on mount, submit success / error |
| `views/activate-tenant.vue` | view | Component | New | Token validation on mount, password submit, redirects |

## Integration scenarios (inside component tests)

### register-tenant.vue
- Renders form on initial mount; no error/success state visible.
- `onMounted` calls `timezoneStore.fetch()` and sets `data.timezone` from `moment.tz.guess()` if option exists, else `'UTC'`.
- Submit success → `successMessage` shown, "Click Here to start" rendered with `router.resolve('/login').href`.
- Submit failure → `registerError` set from `error.response.data.userMessage`; falls back to `error.message`.

### activate-tenant.vue
- Mount with no `route.query.token` → calls `router.replace({ name: '404' })`.
- Mount with valid token → `validateActivationTokenApi` resolves → `successNotification` called with decoded `tokenInfo` parts; `loading` becomes `false`.
- Mount with token but API returns 404 → `router.replace({ name: '404' })`.
- Mount with token but API returns non-404 error → `linkError` set, error alert shown.
- `activateTenant` submit success → `window.location.href` set to `${portalUrl}/login`.
- `activateTenant` submit failure → `error.value` set; `inProgress` resets.

## Files NOT tested

None.

## Count summary

| Type | Count |
|------|-------|
| Unit | 5 |
| Component | 3 |
| **Total files** | **8** |
