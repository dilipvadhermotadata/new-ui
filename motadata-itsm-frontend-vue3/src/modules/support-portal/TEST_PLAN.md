# Support Portal Module — Test Plan & Coverage Report

**Generated**: 2026-03-26
**Module Path**: `src/modules/support-portal/`
**Total Tests**: 849 (all passing)
**Test Files**: 52

---

## Coverage Summary

| Category | Statements | Branches | Functions | Lines |
|----------|-----------|----------|-----------|-------|
| **Module Total** | **99.13%** | **97.05%** | **93.75%** | **99.13%** |
| Root files (config, api, routes, module) | 100% | 99% | 100% | 100% |
| Components | 87.24% | 82.16% | 65.62% | 87.24% |
| Landing page components | 99.71% | 85.71% | 100% | 99.71% |
| Linked asset tab | 100% | 96.22% | 92.3% | 100% |
| Composables | 100% | 100% | 100% | 100% |
| Helpers | 100% | 100% | 100% | 100% |
| Views | 95.72% | 82% | 77.23% | 95.72% |

---

## Per-File Coverage

### 100% Coverage (30 files)
| File | Type |
|------|------|
| config.js | Config |
| support-portal-api.js | API |
| support-portal.js | Module Entry |
| composables/useInitSupportPortalModule.js | Composable |
| helpers/field-access.js | Helper |
| helpers/request-table-columns.js | Helper |
| helpers/task-table-columns.js | Helper |
| components/action-menu.vue | Component |
| components/request-list-table-row.vue | Component |
| components/request-list-table.vue | Component (stmts) |
| components/linked-asset-tab/relation-api.js | API |
| components/linked-asset-tab/relation-container.vue | Component (stmts) |
| components/landing-page/announcement-card.vue | Component |
| components/landing-page/contact-us-card.vue | Component |
| components/landing-page/most-read-card.vue | Component |
| components/landing-page/my-asset-item.vue | Component |
| components/landing-page/my-assets-card.vue | Component |
| components/landing-page/pending-approval-item.vue | Component |
| components/landing-page/pending-approvals.vue | Component |
| components/landing-page/request-item.vue | Component |
| views/home.vue | View |
| views/all-articles.vue | View |
| views/approval-detail.vue | View |
| views/import-csv-list.vue | View |
| views/my-team-list.vue | View |
| views/read-article.vue | View |
| views/request-detail.vue | View |
| views/request-view.vue | View |
| views/service-list.vue | View |
| views/task-create.vue | View |
| views/task-edit.vue | View |
| views/task-list-view.vue | View |
| views/my-approval-list.vue | View |

### Near 100% Coverage
| File | Stmts | Branches | Notes |
|------|-------|----------|-------|
| feedback-form-drawer.vue | 100% | 90% | 1 uncovered branch (error in submit path) |
| my-open-requests.vue | 97.56% | 75% | Status lookup edge case |
| my-assets.vue | 97.82% | 91.66% | Minor edge case |
| my-changes.vue | 99.23% | 85.71% | Search edge case |
| main.vue | 97.74% | 94.59% | beforeRouteLeave edge |
| landing.vue | 96.01% | 57.14% | Complex branching (14+ conditions) |
| my-chat-history.vue | 100% | 88.88% | Status branch |
| create-request.vue | 93.53% | 88% | Guest captcha path |
| my-requests.vue | 94.43% | 89.79% | Export edge cases |
| my-assets-list.vue | 93.48% | 70.45% | Column preference edge |
| change-detail.vue | 90.66% | 82.45% | Tab rendering edge |
| task-list.vue | 89.17% | 81.57% | Archive/project paths |

### Remaining Gaps (1 complex component)
| File | Stmts | Branches | Functions | Reason |
|------|-------|----------|-----------|--------|
| support-portal-ticket-form.vue | 78.09% | 79.23% | 66.66% | 652-line form with deeply nested logic, guest/captcha/manager paths, template-compiled handlers |

---

## Test File Inventory

### Unit Tests (9 files, ~160 tests)
| Test File | Source | Tests |
|-----------|--------|-------|
| `__tests__/unit/config.test.js` | config.js | 6 |
| `__tests__/unit/support-portal-api.test.js` | support-portal-api.js | 25 |
| `__tests__/unit/support-portal-routes.test.js` | support-portal-routes.js | 39 |
| `__tests__/unit/support-portal.test.js` | support-portal.js | 5 |
| `__tests__/unit/field-access.test.js` | helpers/field-access.js | 14 |
| `__tests__/unit/request-table-columns.test.js` | helpers/request-table-columns.js | 21 |
| `__tests__/unit/task-table-columns.test.js` | helpers/task-table-columns.js | 13 |
| `__tests__/unit/relation-api.test.js` | components/linked-asset-tab/relation-api.js | 9 |
| `__tests__/unit/useInitSupportPortalModule.test.js` | composables/useInitSupportPortalModule.js | 27 |

### Component Tests (8 files, ~180 tests)
| Test File | Source | Tests |
|-----------|--------|-------|
| `__tests__/components/feedback-form-drawer.test.js` | feedback-form-drawer.vue | 12 |
| `__tests__/components/request-list-table.test.js` | request-list-table.vue | 29 |
| `__tests__/components/relation-container.test.js` | relation-container.vue | 31 |
| `__tests__/components/support-portal-ticket-form.test.js` | support-portal-ticket-form.vue | 76 |
| `__tests__/components/landing-page/my-open-requests.test.js` | my-open-requests.vue | 7 |
| `__tests__/components/landing-page/pending-approvals.test.js` | pending-approvals.vue | 8 |

### View Tests (23 files, ~300 tests)
| Test File | Source | Tests |
|-----------|--------|-------|
| `__tests__/views/home.test.js` | home.vue | 10 |
| `__tests__/views/landing.test.js` | landing.vue | 25 |
| `__tests__/views/main.test.js` | main.vue | 23 |
| `__tests__/views/my-requests.test.js` | my-requests.vue | 34 |
| `__tests__/views/create-request.test.js` | create-request.vue | 19 |
| `__tests__/views/my-changes.test.js` | my-changes.vue | 12 |
| `__tests__/views/change-detail.test.js` | change-detail.vue | 32 |
| `__tests__/views/my-assets.test.js` | my-assets.vue | 13 |
| `__tests__/views/my-assets-list.test.js` | my-assets-list.vue | 23 |
| `__tests__/views/my-chat-history.test.js` | my-chat-history.vue | 17 |
| `__tests__/views/task-list.test.js` | task-list.vue | 49 |
| `__tests__/views/self-service.test.js` | self-service.vue | 8 |
| `__tests__/views/reset-password.test.js` | reset-password.vue | 9 |
| `__tests__/views/question-answer-portal.test.js` | question-answer-portal.vue | 12 |
| `__tests__/views/all-announcements.test.js` | all-announcements.vue | 2 |
| `__tests__/views/all-articles.test.js` | all-articles.vue | 2 |
| `__tests__/views/read-article.test.js` | read-article.vue | 2 |
| `__tests__/views/approval-detail.test.js` | approval-detail.vue | 2 |
| `__tests__/views/request-view.test.js` | request-view.vue | 2 |
| `__tests__/views/request-service.test.js` | request-service.vue | 2 |
| `__tests__/views/service-list.test.js` | service-list.vue | 1 |
| `__tests__/views/my-team-list.test.js` | my-team-list.vue | 2 |
| `__tests__/views/import-csv-list.test.js` | import-csv-list.vue | 2 |
| `__tests__/views/my-approval-list.test.js` | my-approval-list.vue | 2 |
| `__tests__/views/task-list-view.test.js` | task-list-view.vue | 2 |

### Integration Tests (12 files, ~226 tests)
| Test File | Flow | Tests |
|-----------|------|-------|
| `__tests__/integration/request-creation-flow.test.js` | Request creation end-to-end | 15 |
| `__tests__/integration/landing-page-flow.test.js` | Landing page data loading | 17 |
| `__tests__/integration/request-listing-flow.test.js` | Request list + pagination | 6 |
| `__tests__/integration/feedback-submission-flow.test.js` | Feedback form + submission | 8 |
| `__tests__/integration/route-access-control.test.js` | Permission-based routing | 18 |
| `__tests__/integration/self-service-flow.test.js` | Password reset: self-service → Q&A → reset | 32 |
| `__tests__/integration/change-management-flow.test.js` | Change list → detail → update → tabs | 30 |
| `__tests__/integration/task-management-flow.test.js` | Task CRUD + search + export | 34 |
| `__tests__/integration/asset-listing-flow.test.js` | Asset discovery + export + preferences | 28 |
| `__tests__/integration/approval-flow.test.js` | Approval list → detail → action | 8 |
| `__tests__/integration/relation-management-flow.test.js` | Asset/CI linking + add/remove | 11 |
| `__tests__/integration/chat-history-flow.test.js` | Chat listing + status mapping | 18 |

---

## Run Commands

```bash
# All module tests
npx vitest run src/modules/support-portal/

# With coverage
npx vitest run src/modules/support-portal/ --coverage

# Watch mode
npx vitest watch src/modules/support-portal/

# Specific test file
npx vitest run src/modules/support-portal/__tests__/views/landing.test.js

# Verbose output
npx vitest run src/modules/support-portal/ --reporter=verbose
```

---

## Key Patterns Used

1. **vue-router mocking**: All view tests mock `vue-router` with `vi.mock('vue-router', ...)` to prevent real navigation hangs
2. **Store mocking**: State helpers (auth, branding, license, etc.) are mocked at the composable level
3. **API mocking**: API functions are mocked to return controlled data; `@/api/client.js` is globally mocked in setup.js
4. **Component stubbing**: All Floto* (49) and M* (37) components are globally stubbed in setup.js
5. **Hoisted mocks**: `vi.hoisted()` is used for mutable mock values that need to change per test
