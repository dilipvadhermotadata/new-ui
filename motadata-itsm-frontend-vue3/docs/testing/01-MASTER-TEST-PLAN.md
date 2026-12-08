# Master Test Plan — Motadata ITSM Frontend (Vue 3)

## Current Coverage Snapshot

**Total: 210 test files | 2572 tests | 0 failures**

| Category | Total Files | Test Files | Tests | Coverage |
|---|---|---|---|---|
| **Filters** | 10 | 10 | 73 | 100% |
| **Utilities** | 44 | 44 | 449 | 100% |
| **Pinia Stores** | 51 modules | 138 | 1868 | ~98% |
| **Composables** | 15 | 15 | 154 | 100% |
| **Data (src/data)** | 157 | 0 | 0 | 0% |
| **Components** | 536 | 1 | 2 | 0.2% |
| **Module Components** | 909 | 0 | 0 | 0% |
| **Plugins/Mixins** | 3 | 0 | 0 | 0% |
| **TOTAL** | **~1724** | **210** | **2572** | **~13%** |

---

## What Are Test Cases and Why We Write Them

### What Is a Test Case?
A test case is an automated piece of code that:
1. **Arranges** — sets up the inputs, mocks, and environment
2. **Acts** — calls the function or triggers the behavior being tested
3. **Asserts** — checks that the output matches expectations

```javascript
it('returns "today" for current timestamp', () => {
  // Arrange: current timestamp
  const now = Date.now()
  // Act: call the function
  const result = formatRelativeDate(now)
  // Assert: verify output
  expect(result).toBe('today')
})
```

### Why Write Tests?

| Reason | Without Tests | With Tests |
|--------|-------------|-----------|
| **Bug prevention** | Bugs found in production by users | Bugs caught immediately during development |
| **Refactoring safety** | Afraid to change code, it might break | Change confidently, tests verify behavior |
| **Documentation** | Read source code to understand behavior | Read tests to see expected inputs/outputs |
| **Regression detection** | "It was working before..." | Automated check on every commit |
| **Collaboration** | Only the author knows how it works | Any developer can understand via tests |
| **Speed** | Manual testing: minutes per function | Automated: 2420 tests in ~90 seconds |

---

## Test Types Used in This Project

### 1. Unit Tests (Filters, Utils, Store State/Getters)
**What:** Test a single function in isolation
**Speed:** Milliseconds per test
**Mocking:** All external dependencies mocked
**Example:** Testing `formatDateTime(null)` returns `''`

```javascript
it('returns empty string for null', () => {
  expect(formatDateTime(null)).toBe('')
})
```

**When to use:** Pure functions, data transformations, simple getters, validators

### 2. Integration Tests (Store Actions, API Calls, Helpers)
**What:** Test how multiple parts work together
**Speed:** Tens of milliseconds per test
**Mocking:** External APIs mocked, internal stores are real
**Example:** Testing that `store.fetch()` calls the API, transforms the data, and updates state

```javascript
it('fetches and stores items', async () => {
  Api.post.mockResolvedValueOnce({ objectList: [{ id: 1, name: 'Test' }] })
  await store.fetch('request')
  expect(Api.post).toHaveBeenCalledWith('/request/category/search/byqual', ...)
  expect(store.categories['request']).toHaveLength(1)
})
```

**When to use:** Store actions, API layer functions, composables that use stores

### 3. Component Tests (Future — Base Components)
**What:** Mount a Vue component and test its rendering/behavior
**Speed:** Hundreds of milliseconds per test
**Mocking:** Stores, APIs, router, child components
**Example:** Testing that `FlotoButton` emits `click` event

```javascript
it('emits click event', async () => {
  const wrapper = mountWithPlugins(FlotoButton, { props: { label: 'Save' } })
  await wrapper.trigger('click')
  expect(wrapper.emitted('click')).toHaveLength(1)
})
```

**When to use:** Shared components, form components, complex interactive components

### 4. E2E Tests (Future — Full Workflows)
**What:** Test complete user workflows in a real browser
**Speed:** Seconds per test
**Mocking:** None (hits real or staging server)
**Example:** Login → Create ticket → Assign → Close → Verify in list

**When to use:** Critical user journeys, checkout flows, authentication

---

## How to Run Tests

```bash
# Run ALL tests
npm run test
# or
npx vitest run

# Run specific category
npx vitest run src/filters/         # 73 tests, ~3s
npx vitest run src/utils/           # 449 tests, ~25s
npx vitest run src/state/           # 1868 tests, ~40s

# Run single file
npx vitest run src/utils/__tests__/date.test.js

# Run with pattern matching
npx vitest run --grep "formatDateTime"

# Watch mode (re-runs on file change — best for development)
npx vitest --watch src/utils/

# Coverage report
npx vitest run --coverage

# Run tests related to changed files only
npx vitest run --changed
```

---

## How to Write a New Test — Step-by-Step

### Step 1: Create the test file
```
src/<category>/<module>/__tests__/<name>.test.js
```
Examples:
- `src/utils/__tests__/date.test.js`
- `src/state/category/__tests__/categoryStore.test.js`
- `src/filters/__tests__/bytes.test.js`

### Step 2: Import Vitest utilities
```javascript
import { describe, it, expect, vi, beforeEach } from 'vitest'
```

### Step 3: Set up mocks BEFORE imports
```javascript
// Mocks MUST come before importing the module under test
vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))

vi.mock('@utils/get-module-translator', () => ({
  getModuleTranslator: vi.fn(() => (key) => key),
  getRootTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

// NOW import the module
import { myFunction } from '../my-module.js'
```

### Step 4: Structure with describe/it blocks
```javascript
describe('myFunction', () => {
  beforeEach(() => {
    vi.clearAllMocks()  // Reset call history between tests
  })

  describe('valid inputs', () => {
    it('returns X for input Y', () => { ... })
  })

  describe('edge cases', () => {
    it('handles null', () => { ... })
    it('handles empty string', () => { ... })
  })
})
```

### Step 5: Run and verify
```bash
npx vitest run src/<path>/__tests__/<name>.test.js
```

---

## Test Infrastructure

### Configuration
| File | Purpose |
|------|---------|
| `vitest.config.js` | Path aliases (`@api`, `@utils`, `@state`, etc.), jsdom environment, setup file |
| `src/tests/setup.js` | Global mocks for API, components, Pinia, `matchMedia`, `IntersectionObserver` |

### Test Helpers
| Helper | Location | Purpose |
|--------|----------|---------|
| `mountWithPlugins()` | `src/tests/helpers/mount-helper.js` | Mount Vue component with Pinia, router, i18n |
| `shallowMountWithPlugins()` | `src/tests/helpers/mount-helper.js` | Shallow mount (stub child components) |
| `createTestPinia()` | `src/tests/helpers/store-helper.js` | Create pre-configured Pinia instance |
| `createMockAuthState()` | `src/tests/helpers/store-helper.js` | Provide mock auth state |
| `createMockApiClient()` | `src/tests/helpers/api-helper.js` | Create mock API with preset responses |
| `createPaginatedResponse()` | `src/tests/helpers/api-helper.js` | Generate paginated API response |

### Global Mocks (provided by setup.js)

| Mock | What It Provides |
|------|-----------------|
| `@api` | `{ get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() }` |
| `@/api/client.js` | Same shape as `@api` — but a **separate mock instance** |
| `@utils/auth` | `{ isLoggedIn: vi.fn(() => true) }` |
| Floto/M components | Auto-stubbed as `<div class="stub-Name"><slot/></div>` |
| `window.matchMedia` | Returns mock MediaQueryList |
| `IntersectionObserver` | Returns mock observer |

---

## Common Gotchas — MUST READ

### 1. API Mock Alias Mismatch
Source files use `import api from '@api'` (resolves to `src/api/index.js`). Tests must import from the **same alias**:
```javascript
// ✅ CORRECT — matches source
import Api from '@api'

// ❌ WRONG — different mock in setup.js
import Api from '@/api/client.js'
```

### 2. storeToRefs Requires Real Pinia
`storeToRefs()` checks `isRef()` / `isReactive()` on each property. Plain mock objects fail:
```javascript
// ❌ WRONG — .value becomes undefined
vi.mock('@state/license/licenseStore', () => ({
  useLicenseStore: vi.fn(() => ({ availableModules: [] })),
}))

// ✅ CORRECT — real reactive store
const pinia = createPinia()
setActivePinia(pinia)
useLicenseStore().$patch({ license: { availableModules: ['request'] } })
```

### 3. Translator Mock — All 4 Exports Required
Missing ANY export causes `No "X" export is defined on the mock` errors:
```javascript
vi.mock('@utils/get-module-translator', () => ({
  getModuleTranslator: vi.fn(() => (key) => key),
  getRootTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))
```

### 4. sessionStorage / localStorage Leak
Stores like `pageStore` persist data in sessionStorage. Without clearing, one test's data leaks into another:
```javascript
beforeEach(() => {
  sessionStorage.clear()
})
```

### 5. Array.map Passes 3 Arguments
`users.map(transformFn)` calls `transformFn(item, index, array)`:
```javascript
expect(transformFn).toHaveBeenCalledWith(
  { id: 1, name: 'Alice' },
  0,                    // index
  expect.any(Array)     // the full array
)
```

### 6. vi.clearAllMocks vs vi.resetAllMocks
- `clearAllMocks()` — Clears call history, **keeps** mock implementations
- `resetAllMocks()` — Clears history AND resets implementations to `undefined`
- **Always use `clearAllMocks()` in `beforeEach`** to keep mock return values working

### 7. Fake Timers + Async Code
When source code uses `setTimeout` inside async flows:
```javascript
vi.useFakeTimers()

const promise = someAsyncFn()
await Promise.resolve()    // flush microtasks first
vi.runAllTimers()           // THEN advance timers
const result = await promise

vi.useRealTimers()          // restore in afterEach
```

---

## Priority Phases for Remaining Coverage

### Phase 1: Composables (15 files, 1 tested) — HIGH ROI
Composables bridge stores and components. Testing them validates store integration without needing DOM rendering.
**Guide:** `03-COMPOSABLES-TEST-GUIDE.md`

### Phase 2: Data Transformers (157 files, 0 tested) — Bulk Pure Functions
Pure `transform*` functions are ideal for unit tests. Can be batch-generated.
**Guide:** `05-DATA-TRANSFORMERS-TEST-GUIDE.md`

### Phase 3: Base Components (top 10 critical) — Most Impactful
Start with most-used shared components like FlotoForm, FlotoModal, FlotoSearchBar.
**Guide:** `06-COMPONENTS-TEST-GUIDE.md`

### Phase 4: Module Components (909 files) — Feature-Level
Feature-level component tests for major modules (ticket, asset, CMDB).
**Guide:** `06-COMPONENTS-TEST-GUIDE.md`

---

## File Naming Convention

```
src/<category>/<module>/__tests__/
├── <module>Store.test.js    # Store tests (state, getters, actions)
├── api.test.js              # API function tests (endpoints, transforms)
└── helpers.test.js          # Helper/composable tests (storeToRefs, methods)
```

For utilities and filters:
```
src/utils/__tests__/<util-name>.test.js
src/filters/__tests__/<filter-name>.test.js
```

---

## Related Knowledge Files

| File | Content |
|------|---------|
| `01-MASTER-TEST-PLAN.md` | This file — overview, infrastructure, how-to, gotchas |
| `02-UTILS-TEST-GUIDE.md` | Utility function tests — 44 files, 449 tests, 5 test categories |
| `03-COMPOSABLES-TEST-GUIDE.md` | Composable tests — priorities, patterns |
| `04-PINIA-STORES-TEST-GUIDE.md` | Pinia store tests — 5 architecture patterns, 138 files, 1868 tests |
| `05-DATA-TRANSFORMERS-TEST-GUIDE.md` | Data transformer tests — 157 files, priorities |
| `06-COMPONENTS-TEST-GUIDE.md` | Vue component tests — mount patterns, top 10 |
| `07-FILTERS-TEST-GUIDE.md` | Filter function tests — 10 files, 73 tests, 100% coverage |
