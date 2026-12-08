# TEST_PLAN.md — user-sessions

## Module Summary

The `user-sessions` module spans two locations:
- `src/modules/user-sessions/` — standalone views: a container that checks the license and redirects, and a list view that fetches shortcut-preview data.
- `src/modules/organization/` — admin-facing component for active technician sessions + terminate API.

---

## File-by-File Plan

| File | Layer | Test Type | Status | Reason |
|------|-------|-----------|--------|--------|
| `modules/user-sessions/config.js` | Config | Skip | — | Trivial shape-only export; no logic |
| `modules/user-sessions/user-sessions.js` | Glue | Skip | — | Trivial BaseModule registration |
| `modules/user-sessions/user-sessions-routes.js` | Routes | Unit | New | Has `meta: { moduleName }`, lazy-loaded child |
| `modules/user-sessions/views/main.vue` | Container | Component | New | License-check redirect: `availableModules` must include `customDashboard` |
| `modules/user-sessions/views/list.vue` | View | Integration | New | Calls `getUsersApi` + `getShortcutPreviewApi`, transforms data, injects `generateId()` when no `id` |
| `organization/user-sessions-api.js` | API | Unit | New | `terminateSessionApi` — correct URL, method, query params |
| `organization/components/user-sessions.vue` | Component | Integration | New | `getActiveTechniciansApi` + `GroupBy/SortBy` dedup, `terminateSessionApi`, download handler |

---

## Integration Scenarios

### `views/list.vue`
1. `onMounted` triggers `getUsers()` → `getUsersApi` called with `onlyCxoUser: true`
2. After users load → `list.refresh()` called
3. `getUserSessions(limit, offset)` → `getShortcutPreviewApi` called with `window.history.state.id`
4. Response items without `id` field → `generateId()` injected per item
5. `shortcutDetails` and `shortcutColumns` populated from response

### `organization/components/user-sessions.vue`
1. On mount → `getUsers()` → `getUsersApi` resolves → `cxoUsers` populated, `refresh()` called
2. `getUserSessions()` → `getActiveTechniciansApi` resolves with multi-session data → deduplicated by `sessionId` via `GroupBy/SortBy`, `hasActiveSessions` set to `true`
3. Empty response → `hasActiveSessions` remains `false`, export button hidden
4. `terminateSession(item)` → `terminateSessionApi(userId, ipAddress, sessionId)` → `refresh()` called
5. `handleDownload({ exportFormat: 'pdf' })` → `downloadAuditApi` called with `Constants.USER_SESSION` model

---

## Test Files

| Test File | Type | Source File |
|-----------|------|-------------|
| `src/modules/user-sessions/__tests__/user-sessions-routes.test.js` | Unit | `user-sessions-routes.js` |
| `src/modules/user-sessions/views/__tests__/main.test.js` | Component | `views/main.vue` |
| `src/modules/user-sessions/views/__tests__/list.test.js` | Integration | `views/list.vue` |
| `src/modules/organization/__tests__/user-sessions-api.test.js` | Unit | `user-sessions-api.js` |
| `src/modules/organization/components/__tests__/user-sessions.test.js` | Integration | `components/user-sessions.vue` |

---

## Count Summary

| Type | Count |
|------|-------|
| Unit | 2 |
| Component | 1 |
| Integration | 2 |
| **Total** | **5** |
