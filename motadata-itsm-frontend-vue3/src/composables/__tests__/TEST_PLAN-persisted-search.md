# Test Plan — Persisted search bar (TFS-49320)

Keeps a list's search when its page redirects in the same tab (row click, Edit, Create, Import
CSV, back link) and the user comes back. Core: `src/composables/usePersistedSearch.js` (lifetime +
restore), `pageStore.fetchOnce`, `search.vue` `persist-key`. Pages whose links all open a new tab,
or that never leave the page, are intentionally left alone.

## Where it applies

- FlotoSearchBar pages (17): Users (+ status filter), User Survey, Asset Movement, Manage Baseline,
  IP Range Location, SNMP Custom Properties, Print Template (per `?type` tab), Packages,
  OS Deployment (deployments + images), My Approval, Software License, Report History,
  Support Portal Tasks / My Requests, Project requester list, Project Planning search.
- Tasks tab inside every detail page (`components/task/task-container.vue`, MInput keyword + sort),
  per record.
- My Tasks: its saved-search selector handler no longer re-selects on remount (that wiped chips).

## Test inventory

| Test file                                                                             | Type                     | Covers                                                                                                                                  |
| ------------------------------------------------------------------------------------- | ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| `src/composables/__tests__/usePersistedSearch.test.js`                                | Unit                     | restore shape (empty when none kept), `key`, `savedSearches`, lifetime (list pages, same/other-module redirect, sibling paths, remount) |
| `src/state/page/__tests__/pageStore.test.js`                                          | Unit                     | `fetchOnce`                                                                                                                             |
| `src/state/page/__tests__/helpers.test.js`                                            | Integration (real store) | `ListFilters` getter / setters                                                                                                          |
| `src/components/search/__tests__/search.test.js`                                      | Component                | `persist-key` read / write / dirty / reset; saved searches stay per module                                                              |
| `src/components/task/__tests__/task-container.test.js`                                | Component                | per-record key, restore, save                                                                                                           |
| `src/components/task/__tests__/task-search-box.test.js`                               | Component                | box starts from restored keyword                                                                                                        |
| `src/modules/project/components/planning/__tests__/task-filter-qualification.test.js` | Unit                     | `useKeptPlanningSearch`: own key per project, request-ready search                                                                      |
| `src/modules/project/components/planning/__tests__/planning-task-search.test.js`      | Component                | no re-emit on mount (one fetch), quick-filter label from the kept search                                                                |
| `planning-tab.test.js`, `src/modules/project/views/__tests__/edit-planning.test.js`   | Component                | task list starts from the kept search; kept through Update                                                                              |
| `src/modules/my-tasks/views/__tests__/list.test.js`                                   | Component                | selector change does not re-select                                                                                                      |
| `src/modules/users/...` (list, edit, init)                                            | Component / Unit         | status filter round trip, back link, no saved-search reload                                                                             |
| 15 page test files (`describe('search persistence')`)                                 | Component                | key, restored search reaches the API, bar attrs                                                                                         |

## Manual check (localhost, 2026-11-03)

Search kept after redirect -> back, list still filtered: My Tasks (Edit / Cancel, browser Back,
Create), Change Tasks tab (Edit, Create, other record empty), Project Planning (Edit Planning),
Users (+ Verified filter), User Survey, Asset Movement, Manage Baseline, IP Range Location, SNMP,
Print Template, Software License, Report History, Support Portal My Requests, and the lists that
already persisted (Request, Problem, Change, Release, CMDB, Asset, Contracts, Purchase, Project).
Cleared after leaving to other pages. Not testable on that instance: Packages, OS Deployment (not
licensed), My Approval, Portal Tasks / Projects (no data).

## Quick commands

```bash
npx vitest run src/composables/__tests__/usePersistedSearch.test.js src/state/page src/components/search/__tests__/search.test.js src/components/task
npx vitest run -t "search persistence"
npx vitest run src/composables/__tests__/usePersistedSearch.test.js --coverage --coverage.include=src/composables/usePersistedSearch.js
```

## Known gaps

- No E2E for the chip round trip; verified manually (above).
- Lifetime: a page opened from the list keeps the search for one hop even when reached through
  the sidebar, since it cannot be told apart from a link on the page.
