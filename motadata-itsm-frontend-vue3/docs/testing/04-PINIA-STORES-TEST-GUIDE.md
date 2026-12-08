# Pinia Stores Test Guide

## Coverage Status
**Tested: ~48/51 modules | 138 test files | 1868 tests**

Each store module has up to 3 test files:
- `<module>Store.test.js` — State initialization, getters, actions
- `api.test.js` — API endpoint calls, request building, response transformation
- `helpers.test.js` — Composable helpers (storeToRefs wrappers, method wrappers)

---

## How to Run Store Tests

```bash
# All store tests (138 files, ~40s)
npx vitest run src/state/

# Single module (all 3 test files)
npx vitest run src/state/category/

# Single test file
npx vitest run src/state/category/__tests__/categoryStore.test.js

# Watch mode (re-runs on change)
npx vitest --watch src/state/category/

# Pattern match
npx vitest run --grep "useCategoryStore"
```

---

## Benefits of Store Tests

| Benefit | Explanation |
|---------|------------|
| **Validate business logic** | Stores contain most business rules (license gating, permission checks, data transformation). Tests verify these rules work correctly |
| **Catch API contract changes** | API tests verify exact endpoints, HTTP methods, and request parameters — any backend change is caught immediately |
| **Prevent state bugs** | State initialization, mutation, and reset logic is tested. Prevents bugs like stale data after navigation |
| **Enable safe migrations** | Moving from Vuex → Pinia, or Vue 2 → Vue 3 — tests confirm behavior remains identical |
| **Document store contracts** | Tests show exactly what each getter returns, what each action does, and what API calls are made |

---

## Store Architecture Patterns

### Pattern 1: Simple CRUD Store (25 modules)

**Structure:**
```
state:    { items: [] }
getters:  options → formatted items for dropdowns
actions:  init() → fetch() → API call → store items
          destroy() → reset state
```

**Modules:** priority, impact, urgency, source, keyword, change-type, release-type,
release-reason-type, risk-type, release-risk-type, project-type, project-risk-type,
product-type, software-type, reason-type, department, company, location,
business-service, contract-type, leave-type, guided-tour, msp-config,
sso-config, support-portal-config

**How to test:**
```javascript
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

// Step 1: Mock dependencies BEFORE imports
vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))

vi.mock('@utils/get-module-translator', () => ({
  getModuleTranslator: vi.fn(() => (key) => key),
  getRootTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('../api.js', () => ({
  fetchItemsApi: vi.fn().mockResolvedValue([]),
}))

// Step 2: Import the module under test
import { useMyStore } from '../myStore.js'
import { fetchItemsApi } from '../api.js'

describe('useMyStore', () => {
  let store

  // Step 3: Fresh Pinia for every test
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useMyStore()
  })

  // Step 4: Test initial state
  describe('initial state', () => {
    it('initializes with empty items', () => {
      expect(store.items).toEqual([])
    })
  })

  // Step 5: Test getters
  describe('options getter', () => {
    it('returns empty array when no items', () => {
      expect(store.options).toEqual([])
    })

    it('returns formatted items for dropdown', () => {
      store.$patch({ items: [{ id: 1, name: 'High' }] })
      expect(store.options).toEqual([
        expect.objectContaining({ key: 1, text: 'High', value: 1 })
      ])
    })
  })

  // Step 6: Test actions
  describe('fetch action', () => {
    it('calls API and stores results', async () => {
      fetchItemsApi.mockResolvedValueOnce([{ id: 1, name: 'High' }])
      await store.fetch()
      expect(fetchItemsApi).toHaveBeenCalled()
      expect(store.items).toHaveLength(1)
    })
  })

  describe('init action', () => {
    it('calls fetch when logged in', async () => {
      fetchItemsApi.mockResolvedValueOnce([])
      await store.init()
      expect(fetchItemsApi).toHaveBeenCalled()
    })

    it('skips fetch when not logged in', async () => {
      const { isLoggedIn } = await import('@utils/auth')
      isLoggedIn.mockReturnValueOnce(false)
      await store.init()
      expect(fetchItemsApi).not.toHaveBeenCalled()
    })
  })

  describe('destroy action', () => {
    it('resets to initial state', () => {
      store.$patch({ items: [{ id: 1 }] })
      store.destroy()
      expect(store.items).toEqual([])
    })
  })
})
```

**What each test verifies:**
- **Initial state** — Store starts clean with default values
- **Options getter** — Items are transformed to `{ key, text, value }` format for UI dropdowns
- **fetch()** — Calls correct API, stores response in state
- **init()** — Only fetches when user is logged in (prevents unauthenticated API calls)
- **destroy()** — Resets state completely (prevents stale data when switching modules)

---

### Pattern 2: Module-Keyed Store (4 modules)

**Structure:**
```
state:    { data: {} }          // e.g., { request: [...], problem: [...] }
getters:  accept moduleName     // e.g., getCategoriesByModule('request')
actions:  fetch(moduleName)     // fetches for specific module
```

**Modules:** category, form, page, status

**How it differs from Pattern 1:**
```javascript
// Pattern 1: One array for all
store.items = [{ id: 1, name: 'High' }]

// Pattern 2: Separate data per module
store.categories = {
  request: [{ id: 1, name: 'Hardware' }],
  problem: [{ id: 2, name: 'Software' }],
}
```

**How to test:**
```javascript
describe('module-keyed getters', () => {
  it('returns categories for specific module', () => {
    store.$patch({
      categories: {
        request: [{ id: 1, name: 'Hardware' }],
        problem: [{ id: 2, name: 'Software' }],
      },
    })
    expect(store.getCategoriesByModule('request')).toHaveLength(1)
    expect(store.getCategoriesByModule('request')[0].name).toBe('Hardware')
  })

  it('returns empty array for unknown module', () => {
    expect(store.getCategoriesByModule('unknown')).toEqual([])
  })
})

describe('module-keyed fetch', () => {
  it('fetches for a specific module', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }] })
    await store.fetch('request')
    expect(Api.post).toHaveBeenCalledWith(
      '/request/category/search/byqual',
      expect.anything(),
      expect.anything()
    )
  })
})
```

**Key testing points:**
- Getters accept module name parameter and return module-specific data
- Fetch targets the correct API endpoint based on module name
- Unknown modules return safe defaults (empty arrays/objects)
- `destroy(moduleName)` clears only that module's data

---

### Pattern 3: License-Gated Feature Store (3 modules)

**Structure:**
```
Uses storeToRefs(useLicenseStore()) for license checks
Conditional behavior based on availableModules
```

**Modules:** ai-text-intelligence, asset-type, ci-type

**How to test — CRITICAL PATTERN:**
```javascript
import { createPinia, setActivePinia } from 'pinia'
import { useLicenseStore } from '@state/license/licenseStore'
import { useAiTextIntelligenceStore } from '../aiTextIntelligenceStore'

// Helper: create Pinia + patch license in one step
function setupWithLicense(modules = ['ai_text_intelligence', 'request']) {
  const pinia = createPinia()
  setActivePinia(pinia)
  // MUST use real store + $patch (NOT plain object mock)
  useLicenseStore().$patch({
    license: { availableModules: modules },
  })
  return useAiTextIntelligenceStore()
}

describe('license-gated behavior', () => {
  it('returns enabled when license includes module', () => {
    const store = setupWithLicense(['ai_text_intelligence'])
    expect(store.isEnabled).toBe(true)
  })

  it('returns disabled when license excludes module', () => {
    const store = setupWithLicense(['request'])  // no ai_text_intelligence
    expect(store.isEnabled).toBe(false)
  })

  it('skips fetch when module not licensed', async () => {
    const store = setupWithLicense([])  // empty license
    await store.fetch('summarize')
    expect(Api.post).not.toHaveBeenCalled()
  })
})
```

**Why `$patch` instead of mock?**

The source code uses:
```javascript
const { availableModules } = storeToRefs(useLicenseStore())
```

`storeToRefs()` checks if each property is reactive (`isRef()` or `isReactive()`). A plain mock object like `{ availableModules: [] }` is NOT reactive, so `storeToRefs()` returns `{}` — making `availableModules` become `undefined`, which causes `.value` to throw.

Using `$patch()` on a real Pinia store creates proper reactive state that `storeToRefs()` can detect.

---

### Pattern 4: Complex Configuration Store (4 modules)

**Structure:**
```
Multiple state properties, 30-50+ getters/actions
External storage (localStorage/sessionStorage)
Complex initialization logic
```

**Modules:** auth (680 lines), preference (210+ lines), custom-rules, branding

**How to test:**
```javascript
describe('page store with sessionStorage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    sessionStorage.clear()  // CRITICAL: prevent leaks between tests
    const pinia = createPinia()
    setActivePinia(pinia)
    store = usePageStore()
  })

  it('persists list IDs to sessionStorage', () => {
    store.setListIds('request', [1, 2, 3])
    const stored = JSON.parse(sessionStorage.getItem('listIds_request'))
    expect(stored).toEqual([1, 2, 3])
  })

  it('retrieves previous item ID from list', () => {
    store.setListIds('request', [10, 20, 30])
    expect(store.getPreviousItemId('request', 20)).toBe(10)
  })

  it('returns undefined for first item (no previous)', () => {
    store.setListIds('request', [10, 20, 30])
    expect(store.getPreviousItemId('request', 10)).toBeUndefined()
  })
})
```

**Key testing points:**
- Clear `sessionStorage` / `localStorage` in `beforeEach` to prevent test-to-test leakage
- Test storage persistence (write + read back)
- Test navigation helpers (next/previous item)
- Test search CRUD operations (add, update, remove, select)

---

### Pattern 5: Minimal/Utility Store (2 modules)

**Structure:**
```
Single purpose, minimal API, few state properties
```

**Modules:** deployment-policy, loading

**How to test:**
```javascript
describe('loading store', () => {
  it('starts with empty loading set', () => {
    expect(store.isLoading).toBe(false)
  })

  it('tracks loading state by key', () => {
    store.startLoading('fetchUsers')
    expect(store.isLoading).toBe(true)
    store.stopLoading('fetchUsers')
    expect(store.isLoading).toBe(false)
  })
})
```

---

## Standard Template — API Tests

API tests verify that the correct HTTP requests are made with the right parameters and that responses are properly transformed.

```javascript
import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'  // ⚠️ MUST use @api, NOT @/api/client.js

// Mock data transformer if the API uses one
vi.mock('@data/my-module', () => ({
  transformItem: vi.fn((item) => ({ ...item, _transformed: true })),
}))

import { fetchItemsApi, createItemApi, updateItemApi } from '../api.js'
import { transformItem } from '@data/my-module'

describe('My Module API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('fetchItemsApi', () => {
    it('calls correct endpoint with POST', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await fetchItemsApi()
      expect(Api.post).toHaveBeenCalledWith(
        '/my-module/search/byqual',
        {},
        expect.objectContaining({ notify: false })
      )
    })

    it('transforms each item in response', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [{ id: 1, name: 'Test' }],
      })
      const result = await fetchItemsApi()
      expect(transformItem).toHaveBeenCalledWith(
        { id: 1, name: 'Test' },
        0,                    // map index
        expect.any(Array)     // map array
      )
      expect(result).toHaveLength(1)
    })

    it('returns empty array when objectList is missing', async () => {
      Api.post.mockResolvedValueOnce({})
      const result = await fetchItemsApi()
      expect(result).toEqual([])
    })

    it('passes additional parameters', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await fetchItemsApi({ archived: true })
      expect(Api.post).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ archived: true }),
        expect.anything()
      )
    })
  })

  describe('createItemApi', () => {
    it('calls POST to create endpoint', async () => {
      Api.post.mockResolvedValueOnce({ id: 1, name: 'New' })
      await createItemApi({ name: 'New' })
      expect(Api.post).toHaveBeenCalledWith(
        '/my-module',
        { name: 'New' }
      )
    })
  })

  describe('updateItemApi', () => {
    it('calls PATCH with item ID', async () => {
      Api.patch.mockResolvedValueOnce({ id: 1, name: 'Updated' })
      await updateItemApi(1, { name: 'Updated' })
      expect(Api.patch).toHaveBeenCalledWith(
        '/my-module/1',
        { name: 'Updated' }
      )
    })
  })
})
```

**What each test verifies:**
- **Endpoint correctness** — The exact URL path called by each API function
- **HTTP method** — POST for search/create, PATCH for update, DELETE for remove
- **Request parameters** — Body, query params, config options like `{ notify: false }`
- **Response transformation** — Raw API data is transformed via data layer functions
- **Error handling** — Missing data (no `objectList`) returns safe defaults
- **Parameter forwarding** — Extra params (filters, pagination) are passed through

---

## Standard Template — Helpers Tests

Helpers are composable wrappers around stores. They use `storeToRefs()` for reactive computed properties and wrap actions for component use.

```javascript
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/get-module-translator', () => ({
  getModuleTranslator: vi.fn(() => (key) => key),
  getRootTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('../api.js', () => ({
  fetchItemsApi: vi.fn().mockResolvedValue([]),
}))

import { useMyComputed, useMyMethods } from '../helpers.js'
import { useMyStore } from '../myStore.js'

describe('helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  describe('useMyComputed', () => {
    it('returns reactive refs from store', () => {
      const computed = useMyComputed()
      // storeToRefs wraps each property in a ref
      expect(computed).toHaveProperty('items')
      expect(computed).toHaveProperty('options')
    })

    it('reflects store state changes', () => {
      const computed = useMyComputed()
      const store = useMyStore()
      store.$patch({ items: [{ id: 1, name: 'Test' }] })
      // .value because storeToRefs returns refs
      expect(computed.items.value).toHaveLength(1)
    })
  })

  describe('useMyMethods', () => {
    it('exposes fetch method', () => {
      const methods = useMyMethods()
      expect(typeof methods.fetchItems).toBe('function')
    })

    it('fetch calls underlying store action', async () => {
      const store = useMyStore()
      const spy = vi.spyOn(store, 'fetch')
      const { fetchItems } = useMyMethods()
      await fetchItems()
      expect(spy).toHaveBeenCalled()
    })

    it('destroy calls underlying store action', () => {
      const store = useMyStore()
      const spy = vi.spyOn(store, 'destroy')
      const { destroy } = useMyMethods()
      destroy()
      expect(spy).toHaveBeenCalled()
    })
  })
})
```

**What each test verifies:**
- **Computed properties exist** — `useMyComputed()` returns refs for all store state/getters
- **Reactivity works** — When store state changes, computed refs update
- **Methods delegate correctly** — `useMyMethods()` wraps are proper pass-throughs to store actions
- **Re-exports** — Some helpers re-export the store constructor for convenience

---

## Critical Gotchas for Store Tests

### 1. API Import Alias — Most Common Error
```javascript
// Source file uses:
import api from '@api'          // resolves to src/api/index.js

// Test MUST use the SAME alias:
import Api from '@api'          // ✅ CORRECT — same mock
import Api from '@/api/client.js' // ❌ WRONG — different mock in setup.js!
```
**Why:** `setup.js` creates separate mock instances for `@api` and `@/api/client.js`. Using the wrong one means your mock responses never reach the code under test.

### 2. storeToRefs on Real Stores Only
```javascript
// ❌ WRONG — plain object fails storeToRefs
vi.mock('@state/license/licenseStore', () => ({
  useLicenseStore: vi.fn(() => ({ availableModules: [] })),
}))
// Result: storeToRefs returns {}, availableModules becomes undefined

// ✅ CORRECT — real Pinia store with $patch
import { useLicenseStore } from '@state/license/licenseStore'
const pinia = createPinia()
setActivePinia(pinia)
useLicenseStore().$patch({ license: { availableModules: ['module'] } })
// Result: storeToRefs returns { availableModules: Ref<[...]> }
```

### 3. Translator Mock — All 4 Exports Required
Many stores import translators transitively (through API files, data transformers, etc.). ALL 4 exports must be present even if the store only uses 1:
```javascript
vi.mock('@utils/get-module-translator', () => ({
  getModuleTranslator: vi.fn(() => (key) => key),
  getRootTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))
```

### 4. sessionStorage Leak Between Tests
```javascript
beforeEach(() => {
  vi.clearAllMocks()
  sessionStorage.clear()  // ← CRITICAL for pageStore and any store using sessionStorage
  const pinia = createPinia()
  setActivePinia(pinia)
})
```

### 5. Array.map Passes 3 Arguments
When a store getter does `items.map(transformFn)`, the transform receives `(item, index, array)`:
```javascript
expect(transformFn).toHaveBeenCalledWith(
  { id: 1 },           // the item
  0,                    // index in array
  expect.any(Array)     // the full array
)
```

### 6. Object.freeze in Stores
Some stores freeze returned data to prevent accidental mutations. Tests should verify data is frozen AND that trying to modify doesn't cause errors:
```javascript
it('returns frozen data', () => {
  store.$patch({ categories: { request: [{ id: 1 }] } })
  const data = store.getCategoriesByModule('request')
  expect(Object.isFrozen(data[0])).toBe(true)
})
```

### 7. Dynamic Import in Store Functions
Some stores use `import()` for code splitting. In tests, the mock must cover the dynamic import path:
```javascript
vi.mock('@/state/page/pageStore', () => ({
  usePageStore: vi.fn(() => mockStore),
}))
// This works for BOTH:
//   import { usePageStore } from '@/state/page/pageStore'   (static)
//   import('@/state/page/pageStore').then(m => m.usePageStore)  (dynamic)
```

---

## Untested / Under-tested Stores

| Store | Lines | What's Missing |
|-------|-------|---------------|
| auth | 680 | Login/logout flows, token refresh, permission checks |
| preference | 210+ | 56+ getters, computed permissions |
| loading | ~50 | Set-based tracking, no tests |
| dashboard | ~40 | Minimal store, no tests |

---

## Test File Structure Per Module

```
src/state/<module>/
├── <module>Store.js        # Pinia store definition
├── api.js                  # API call functions
├── helpers.js              # Composable helpers (storeToRefs + methods)
└── __tests__/
    ├── <module>Store.test.js   # Tests: state, getters, actions
    ├── api.test.js             # Tests: endpoints, params, transforms
    └── helpers.test.js         # Tests: computed refs, method wrappers
```

**Real example — category module:**
```
src/state/category/
├── categoryStore.js           # useCategoryStore, useCategoryConfigStore
├── api.js                     # getCategoriesApi, getCategoryHierarchyApi
├── helpers.js                 # useCategoryComputed, useCategoryMethods
└── __tests__/
    ├── categoryStore.test.js  # 22 tests: state, getters, fetch, destroy
    ├── api.test.js            # 12 tests: endpoints, transforms, params
    └── helpers.test.js        # 15 tests: refs, methods, re-exports
```
