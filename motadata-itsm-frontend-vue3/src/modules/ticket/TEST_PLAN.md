# Test Plan — ticket module

## Coverage Summary

| File | Type | Status | Action | Test File |
|------|------|--------|--------|-----------|
| `config.js` | Config | Untested | Create | `__tests__/unit/config.test.js` |
| `ticket-api.js` | API | Untested | Create | `__tests__/unit/ticket-api.test.js` |
| `ticket-routes.js` | Routes | Untested | Create | `__tests__/unit/ticket-routes.test.js` |
| `ticket.js` | Module Entry | Untested | Create | `__tests__/unit/ticket-module.test.js` |
| `helpers/check-required-note-field.js` | Helper | Untested | Create | `__tests__/unit/check-required-note-field.test.js` |
| `helpers/table-columns.js` | Helper | Untested | Create | `__tests__/unit/table-columns.test.js` |
| `composables/useInitTicketModule.js` | Composable | Untested | Create | `__tests__/unit/useInitTicketModule.test.js` |
| `components/helpers/change-stage-tabs.js` | Helper | Untested | Create | `__tests__/unit/change-stage-tabs.test.js` |
| `components/detail.vue` | Component | Partial | Updated 2026-10-12: relation-removal tab fallback | `__tests__/components/detail-wrapper.test.js` |
| `components/summarise-section.vue` | Component | Tested | Updated 2026-10-12: Edit expands collapsed panel | `__tests__/components/summarise-section.test.js` |

## Estimated Tests: ~120

## Execution Order
1. config.js (no deps)
2. change-stage-tabs.js (no deps)
3. ticket-routes.js (depends on config)
4. ticket.js (depends on config, routes)
5. ticket-api.js (depends on api client, data transforms)
6. check-required-note-field.js (depends on status store)
7. table-columns.js (depends on constants, translators)
8. useInitTicketModule.js (depends on many stores)
