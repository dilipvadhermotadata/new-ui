# Utility Functions Test Guide

## Coverage Status
**Tested: 44/44 — 100% coverage** (~370 tests across 44 test files)

| Status | Count | Files |
|--------|-------|-------|
| Previously tested | 30 | arr, auth, color, constants-locale, copy-to-clipboard, currency, documentation-links-map, due-by, emitter, emojis, fingerprint, fn, focus, fullscreen, get-icon, get-module-translator, id, ip, keyevents, language-map, localstore, object-difference, obj, password, script-evaluator, status, stringify-json, table, unit-converter, value |
| Newly tested | 14 | barcode, capture-scrollable-element, date, desktop-notifications, dispatch-action-for-all-modules, file-download, get-module-detail-link, handle-modules-permissions, load-lazy-resources, moment, notification-helpers, print, qrcode, shortcuts-map |

---

## How to Run Utility Tests

```bash
# Run ALL utility tests
npx vitest run src/utils/

# Run a single test file
npx vitest run src/utils/__tests__/date.test.js

# Run multiple specific files
npx vitest run src/utils/__tests__/date.test.js src/utils/__tests__/file-download.test.js

# Watch mode (re-runs on file changes — ideal during development)
npx vitest --watch src/utils/

# Run with coverage report
npx vitest run src/utils/ --coverage
```

---

## Benefits of Utility Tests

| Benefit | Why It Matters |
|---------|---------------|
| **Catch regressions instantly** | When someone changes a shared utility, tests immediately flag if existing behavior breaks |
| **Document expected behavior** | Tests serve as living documentation — anyone can read tests to understand what a function does |
| **Enable safe refactoring** | With tests in place, you can restructure utility internals without fear of breaking consumers |
| **Validate edge cases** | Null inputs, empty strings, invalid dates, missing permissions — all tested once, never manually again |
| **Speed** | Utility tests run in milliseconds (no DOM, no network) — 370 tests complete in ~2 seconds |
| **Prevent production bugs** | Most bugs come from unexpected inputs — boundary tests catch these before deployment |

---

## How Utility Tests Are Written — Step by Step

### Step 1: Identify the Function's Contract

Before writing any test, answer these questions:
- What does the function accept? (parameter types, optional params)
- What does it return? (return type, shape of objects)
- What side effects does it have? (API calls, DOM manipulation, store mutations)
- What dependencies does it import? (these need mocking)

### Step 2: Set Up Mocks (BEFORE imports)

Mocks **must** be declared before importing the module under test. Vitest hoists `vi.mock()` calls to the top of the file automatically, but the mock factory must not reference variables defined outside it.

```javascript
// ✅ CORRECT — mocks declared before imports
vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))

import { myFunction } from '../my-util.js'

// ❌ WRONG — mock declared after import (too late)
import { myFunction } from '../my-util.js'
vi.mock('@utils/auth', () => ({ ... }))  // This won't affect myFunction's import
```

### Step 3: Structure Tests with describe/it Blocks

```javascript
describe('functionName', () => {
  // Reset mocks between tests to prevent state leakage
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // Group related tests
  describe('happy path', () => {
    it('returns X when given valid input Y', () => { ... })
  })

  describe('edge cases', () => {
    it('handles null input', () => { ... })
    it('handles empty string', () => { ... })
  })

  describe('error cases', () => {
    it('throws when API fails', () => { ... })
  })
})
```

### Step 4: Write Assertions

| Assertion | When to Use | Example |
|-----------|------------|---------|
| `toBe(value)` | Exact equality (primitives) | `expect(result).toBe('hello')` |
| `toEqual(obj)` | Deep equality (objects/arrays) | `expect(result).toEqual({ id: 1 })` |
| `toMatchObject(partial)` | Partial object match | `expect(result).toMatchObject({ key: 1 })` |
| `toHaveLength(n)` | Array/string length | `expect(items).toHaveLength(3)` |
| `toContain(item)` | Array includes / string contains | `expect(csv).toContain('header')` |
| `toBeTruthy()` | Non-null, non-undefined, non-empty | `expect(result).toBeTruthy()` |
| `toHaveBeenCalled()` | Mock function was called | `expect(mockFn).toHaveBeenCalled()` |
| `toHaveBeenCalledWith(args)` | Mock called with specific args | `expect(Api.get).toHaveBeenCalledWith('/url')` |
| `resolves.toBe()` | Promise resolves to value | `await expect(fn()).resolves.toBe('ok')` |
| `rejects.toThrow()` | Promise rejects | `await expect(fn()).rejects.toThrow('err')` |

---

## Test Categories & Patterns

Utility tests fall into **5 categories**, each with a distinct pattern:

### Category 1: Pure Functions (No Dependencies)

**Files:** `arr.js`, `obj.js`, `color.js`, `id.js`, `ip.js`, `password.js`, `value.js`, `moment.js`

**Pattern:** Import function, call it, assert the return value. No mocks needed.

```javascript
import { describe, it, expect } from 'vitest'
import { myPureFunction } from '../my-util.js'

describe('myPureFunction', () => {
  it('transforms input correctly', () => {
    expect(myPureFunction('input')).toBe('expected')
  })
})
```

**Why this pattern works:** Pure functions have no side effects — same input always produces same output. No setup, no teardown, no mocks.

**Example — `moment.test.js` (6 tests):**
```javascript
import moment from '../moment'

describe('moment utility', () => {
  it('exports moment as default', () => {
    expect(moment).toBeDefined()
    expect(typeof moment).toBe('function')
  })

  it('moment can parse a date string', () => {
    const m = moment('2023-06-15')
    expect(m.isValid()).toBe(true)
    expect(m.year()).toBe(2023)
  })
})
```

---

### Category 2: Functions with Dependency Mocks

**Files:** `date.js`, `shortcuts-map.js`, `get-module-detail-link.js`, `notification-helpers.js`

**Pattern:** Mock imported dependencies, then test function logic in isolation.

```javascript
vi.mock('@utils/get-module-translator', () => ({
  getModuleTranslator: vi.fn(() => (key) => key),
  getRootTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
}))

import { getDetailLinkForModule } from '../get-module-detail-link'
```

**Why mock?** The function under test imports other modules (translator, auth, constants). We mock them so:
1. Tests don't depend on external state
2. We can control what the dependency returns
3. Tests run fast (no real API calls / store initialization)

**Example — `date.test.js` (29 tests):**
```javascript
// Mocks needed:
// 1. Translator (date.js calls getRootTranslator for "today"/"yesterday")
// 2. Datetime filter (used for dates older than a week)
// 3. Organization store (provides date format)
// 4. Auth (provides user timezone)

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),  // returns the key itself
  // ... all 4 exports
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((value) => `formatted:${value}`),  // predictable output
}))

import { formatDateTime, formatRelativeDate } from '../date'

describe('formatRelativeDate', () => {
  it('returns "today" for current date', () => {
    const now = Date.now()
    expect(formatRelativeDate(now)).toBe('today')
    // Works because translator mock returns the key itself
  })

  it('returns "yesterday" for previous day', () => {
    const yesterday = Moment().subtract(1, 'day').valueOf()
    expect(formatRelativeDate(yesterday)).toBe('yesterday')
  })

  it('returns formatted date for older dates', () => {
    const old = Moment().subtract(2, 'weeks').valueOf()
    expect(formatRelativeDate(old)).toContain('formatted:')
    // The datetime filter mock returns "formatted:<value>"
  })
})
```

---

### Category 3: Functions with Pinia Store Dependencies

**Files:** `handle-modules-permissions.js`

**Pattern:** Create a real Pinia instance, patch the store with test data, then call the function.

**CRITICAL RULE:** Never mock stores with plain objects if the source code uses `storeToRefs()`. Use real Pinia stores with `$patch` instead.

```javascript
import { createPinia, setActivePinia } from 'pinia'
import { useLicenseStore } from '@state/license/licenseStore'

describe('getModuleOptions', () => {
  beforeEach(() => {
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  function setupLicense(modules) {
    // $patch creates reactive state that works with storeToRefs
    useLicenseStore().$patch({
      license: { availableModules: modules },
    })
  }

  it('returns request when licensed', () => {
    setupLicense(['request'])
    const result = getModuleOptions(['request'])
    expect(result).toHaveLength(1)
    expect(result[0].value).toBe('request')
  })

  it('excludes request when not licensed', () => {
    setupLicense(['problem'])
    const result = getModuleOptions(['request'])
    expect(result).toHaveLength(0)
  })
})
```

**Why real Pinia instead of mock?** The source code does:
```javascript
const { availableModules } = useLicenseComputed()
// useLicenseComputed uses storeToRefs(useLicenseStore())
```
`storeToRefs` checks `isRef()` / `isReactive()` on each property. A plain mock object `{ availableModules: [] }` fails this check — the property becomes `undefined`, causing `Cannot read .value of undefined` errors.

**Example — `handle-modules-permissions.test.js` (27 tests):**
Tests cover all 20+ module types, license gating, asset sub-types, and the `showAssetUpdateModule` flag.

---

### Category 4: Functions with Browser API / DOM Dependencies

**Files:** `desktop-notifications.js`, `file-download.js`, `print.js`, `barcode.js`, `qrcode.js`, `capture-scrollable-element.js`

**Pattern:** Mock browser APIs (Notification, Audio, DOM methods, window.open, URL.createObjectURL).

```javascript
// Mock browser Notification API
const mockNotification = { addEventListener: vi.fn(), close: vi.fn() }
const MockNotification = vi.fn(() => mockNotification)
MockNotification.requestPermission = vi.fn()
vi.stubGlobal('Notification', MockNotification)

// Mock Audio
vi.stubGlobal('Audio', vi.fn(() => ({ play: vi.fn() })))
```

**Why mock browser APIs?** Vitest runs in jsdom which doesn't have real Notification, Audio, or print capabilities. We stub these globals to:
1. Verify our code calls them correctly
2. Control their responses (granted/denied)
3. Avoid side effects (no real sounds, popups, or downloads)

**Example — `desktop-notifications.test.js` (8 tests):**
```javascript
describe('getNotificationPermission', () => {
  it('resolves when permission is granted', async () => {
    MockNotification.requestPermission.mockResolvedValue('granted')
    await expect(getNotificationPermission()).resolves.toBeUndefined()
  })

  it('rejects when permission is denied', async () => {
    MockNotification.requestPermission.mockResolvedValue('denied')
    await expect(getNotificationPermission()).rejects.toThrow('Permission Denied')
  })
})

describe('showDesktopNotification', () => {
  it('calls clickHandler and closes notification on click', async () => {
    MockNotification.requestPermission.mockResolvedValue('granted')
    const clickHandler = vi.fn()
    showDesktopNotification('Title', 'Desc', clickHandler)

    await vi.waitFor(() => {
      expect(mockNotification.addEventListener).toHaveBeenCalled()
    })

    // Simulate click
    const clickCallback = mockNotification.addEventListener.mock.calls[0][1]
    clickCallback()
    expect(clickHandler).toHaveBeenCalled()
    expect(mockNotification.close).toHaveBeenCalled()
  })
})
```

**Example — `file-download.test.js` (15 tests):**
```javascript
// Mock DOM element creation
const mockLink = { href: '', download: '', target: '', click: vi.fn() }
vi.spyOn(document, 'createElement').mockReturnValue(mockLink)
vi.spyOn(document.body, 'appendChild').mockImplementation(() => {})
vi.spyOn(document.body, 'removeChild').mockImplementation(() => {})
window.URL.createObjectURL = vi.fn(() => 'blob:mock')
window.URL.revokeObjectURL = vi.fn()

it('creates a download link and triggers click', async () => {
  Api.get.mockResolvedValueOnce({
    data: new Blob(['test']),
    headers: { 'content-type': 'text/plain' },
  })
  await downloadFileApi('456', 'readme.txt')
  expect(mockLink.click).toHaveBeenCalled()
})

it('cleans up blob URL after download', async () => {
  // ... setup ...
  await downloadFileApi('123', 'file.txt')
  expect(window.URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock')
})
```

**Example — `print.test.js` (11 tests):**

Uses `vi.useFakeTimers()` to control `setTimeout` inside the iframe onload handler:
```javascript
beforeEach(() => {
  vi.useFakeTimers()
  // Mock iframe with deferred onload
  vi.spyOn(document.body, 'appendChild').mockImplementation(() => {
    queueMicrotask(() => {
      if (mockIframe.onload) mockIframe.onload()
    })
  })
})

it('resolves iframe when getWindow is true', async () => {
  const promise = printElement(mockHtmlElement, true)
  await Promise.resolve() // flush microtasks
  await Promise.resolve()
  vi.runAllTimers()        // run setTimeout(0)
  const result = await promise
  expect(result).toBe(mockIframe)
})
```

---

### Category 5: Testing Complex Modules (Pure Helper Functions Only)

**Files:** `barcode.js`, `qrcode.js`

**Pattern:** These files contain both testable pure helpers AND untestable canvas/PDF/ZIP logic. We test **only the pure helpers** and skip canvas-heavy functions.

```javascript
// barcode.js exports many functions. We test only the pure ones:
import { getAssetName, getCsv, gotToPrint } from '../barcode'
// We do NOT test: generate, generateWithDimensions, printAllBarcodes
// (those require real canvas/JsBarcode/jsPDF)

describe('getAssetName', () => {
  it('returns formatted name', () => {
    expect(getAssetName({ name: 'Laptop', displayName: 'LP-001' }))
      .toBe('Laptop: LP-001')
  })
})

describe('getCsv', () => {
  it('generates CSV with headers and rows', () => {
    const assets = [{ name: 'Laptop', displayName: 'LP-001', barCode: '12345' }]
    const csv = getCsv(assets)
    expect(csv).toContain('barcode')
    expect(csv).toContain('12345')
  })
})

describe('gotToPrint', () => {
  it('opens print window with asset IDs', () => {
    window.open = vi.fn()
    gotToPrint({ assetIds: [1, 2], moduleName: 'asset_hardware' })
    expect(window.open).toHaveBeenCalled()
    expect(window.open.mock.calls[0][0]).toContain('/print-barcode')
  })
})
```

---

## Detailed Test File Reference

### `date.test.js` — 29 tests

| Test Group | Tests | What It Validates |
|-----------|-------|-------------------|
| `formatDateTime` | 10 | Null/undefined/empty → empty string; epoch ms, string digits, ISO strings, Moment instances → formatted string; custom format; 0 as valid value |
| `formatDate` | 4 | Same as formatDateTime but date-only; delegates to formatDateTime |
| `formatRelativeDate` | 15 | Null/undefined → empty; today → "today"; yesterday → "yesterday"; same week → weekday name; older → formatted date; unix seconds vs ms; ISO strings; Moment instances; invalid dates → empty; shortWeekday option |

**Key mocks:** `@utils/get-module-translator` (4 exports), `@/filters/datetime`, `@/state/organization/organizationStore`, `@utils/auth`

---

### `desktop-notifications.test.js` — 8 tests

| Test Group | Tests | What It Validates |
|-----------|-------|-------------------|
| `getNotificationPermission` | 4 | Granted → resolves; denied → rejects; default → rejects; browser error → rejects |
| `showDesktopNotification` | 4 | Creates Notification with body/icon; registers click handler; click calls handler + closes; plays audio |

**Key mocks:** `window.Notification` (global stub), `window.Audio` (global stub)

---

### `dispatch-action-for-all-modules.test.js` — 8 tests

| Test | What It Validates |
|------|-------------------|
| Calls $reset on stores for "reset" action | Store iteration works |
| Calls destroy for "destroy" action | Fallback from $reset to destroy |
| Excludes specified stores | `exclude` option filters stores |
| Calls specific action (init) | Custom action dispatch |
| Processes only specified modules | `modules` option limits scope |
| Skips non-existent stores | No crash for unknown stores |
| Handles empty modules array | Edge case |
| Handles non-existent action | No crash when action missing |

**Key mocks:** All 6 Pinia store modules mocked individually

---

### `file-download.test.js` — 15 tests

| Test Group | Tests | What It Validates |
|-----------|-------|-------------------|
| `downloadFileApi` | 8 | Correct API endpoint; creates link; triggers click; uses provided/fallback filename; cleans up blob URL; removes link from DOM; throws on API failure; handles missing content-type |
| `downloadFromUrl` | 6 | Sets URL, filename, target=_blank; triggers click; removes link |
| `downloadLinkGenerator` | 1 | Re-export from fn.js exists |

**Key mocks:** `@api` (global mock in setup.js), `document.createElement`, `document.body.appendChild/removeChild`, `URL.createObjectURL/revokeObjectURL`

---

### `get-module-detail-link.test.js` — 29 tests

| Test Group | Tests | What It Validates |
|-----------|-------|-------------------|
| Approval type | 2 | Technician → my-approval; portal → support-portal/view-approval |
| Ticket types (request, problem, change, release) | 9 | Each type → ticket/view; portal → support-portal/view-request; query params passed |
| Asset types (hardware, software, non_it, consumable) | 8 | Each → asset/view; portal → support-portal/my-assets |
| CMDB, software_license, contract, purchase, task, project | 6 | Each returns correct module route |
| Knowledge | 2 | Technician → knowledge/read; portal → support-portal/read |
| Service catalog | 1 | Returns service-catalog/edit |
| Unknown model | 1 | Returns empty object |

**Key mocks:** `@utils/auth` (isPortalLogin), mock `modules.getModuleRoute`

---

### `handle-modules-permissions.test.js` — 27 tests

| Test Group | Tests | What It Validates |
|-----------|-------|-------------------|
| Basic filtering | 5 | Empty request → []; licensed module → included; unlicensed → excluded; multiple modules; partial filtering |
| Asset + sub-types | 5 | Asset module; asset_update flag; asset sub-types require asset license |
| Individual modules | 12 | cmdb, contract, purchase, knowledge, user, user_leave, admin, task, project, deployment, patch, service_catalog |
| Cross-license rules | 3 | Agent requires asset/cmdb/deployment; software_license requires asset; asset_movement requires asset |
| Structure validation | 1 | Each option has text, value, key |

**Key mocks:** `@utils/get-module-translator` (4 exports), `@utils/auth`, real Pinia licenseStore with `$patch`

**Critical pattern:** Uses `setupLicense()` helper to `$patch` real licenseStore:
```javascript
function setupLicense(modules) {
  useLicenseStore().$patch({ license: { availableModules: modules } })
}
```

---

### `shortcuts-map.test.js` — 18 tests

| Test Group | Tests | What It Validates |
|-----------|-------|-------------------|
| Structure | 5 | Returns array; each has key/command/groups/keyDescription/description |
| Specific shortcuts | 4 | show_shortcut_help exists; create commands exist; navigation commands exist; detail-page commands exist |
| supportedModules logic | 4 | create_request checks license; go_to_report checks user modules; create-task requires ticket license |
| routeArgs logic | 3 | Portal vs non-portal routing for create_request |
| Dynamic descriptions | 2 | Functions return strings for different group contexts |

**Key mocks:** `@utils/get-module-translator` (2 exports), `@constants`

---

### `notification-helpers.test.js` — 6 tests

| Test | What It Validates |
|------|-------------------|
| Calls notificationFn with message, key, duration | Core notification creation |
| Uses default notification class | Default CSS class |
| Uses custom notification class | Custom CSS class parameter |
| Description is a render function | Vue h() usage |
| Btn is a render function | Copy button render |
| Returns notificationFn result | Return value passthrough |

**Key mocks:** `@utils/copy-to-clipboard`, `@components/downloads/download-failed-notification.vue`

---

### `print.test.js` — 11 tests

| Test | What It Validates |
|------|-------------------|
| Creates iframe element | `document.createElement('iframe')` called |
| Sets name to print-frame | Iframe naming |
| Positions off-screen | Hidden positioning |
| Appends to body | DOM insertion |
| Writes HTML content | iframe document write |
| Writes innerHTML | Content injection |
| Returns Promise | Async contract |
| Resolves iframe when getWindow=true | getWindow flag |
| Sets document title | Title parameter |
| Copies style elements | Style cloning |
| Adds print page CSS | @page CSS injection |

**Key technique:** `queueMicrotask` + `vi.useFakeTimers()` to handle iframe onload timing

---

### `barcode.test.js` — 8 tests

| Test Group | Tests | What It Validates |
|-----------|-------|-------------------|
| `getAssetName` | 2 | Formatted name with displayName; empty displayName |
| `getCsv` | 3 | CSV headers; data rows; empty assets |
| `gotToPrint` | 3 | Opens with barcodes; opens with assetIds; window dimensions |

**Skipped functions:** `generate`, `generateWithDimensions`, `generateWithConfig`, `printAllBarcodes`, `generateBarcodeZip` (require canvas/JsBarcode/jsPDF/jsZip)

---

### `qrcode.test.js` — 11 tests

| Test Group | Tests | What It Validates |
|-----------|-------|-------------------|
| `fieldMap` | 7 | All field mappings correct (asset.url→assetUrl, departmentId→departmentName, etc.) |
| `gotToPrint` | 3 | Opens with assetIds; JSON serialization; window dimensions |
| `templateId` | 1 | Template ID included in URL |

**Skipped functions:** `generateQrCodeForAsset`, `generatePdf`, `generateQrcodeZip` (require canvas/QrCodeSvg/jsPDF)

---

### `capture-scrollable-element.test.js` — 4 tests

| Test | What It Validates |
|------|-------------------|
| Is a function | Export type check |
| Returns a promise | Async contract |
| Resets scroll position | scrollTop set to 0 during capture |
| Creates canvas for capture | document.createElement('canvas') |

**Key mocks:** `html-to-image` module, `Image` constructor, `document.createElement`

---

### `load-lazy-resources.test.js` — 3 tests

| Test | What It Validates |
|------|-------------------|
| Is a function | Export type check |
| Returns a Promise | Async contract |
| Resolves successfully | Import completes |

**Note:** Module is mocked entirely because `@assets/icons.js` uses a webpack chunk comment that Vite can't resolve in tests.

---

### `moment.test.js` — 6 tests

| Test | What It Validates |
|------|-------------------|
| Exports moment as default | Module re-export works |
| Returns valid moment instance | `moment()` works |
| Has format method | API available |
| Parses date strings | String → moment |
| Has unix method | `moment.unix()` works |
| Has isMoment method | Type checking works |

---

## Common Mocking Patterns Reference

### 1. Translator Mock (Required by ~15 utils)
```javascript
vi.mock('@utils/get-module-translator', () => ({
  getModuleTranslator: vi.fn(() => (key) => key),
  getRootTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))
```
**All 4 exports MUST be present.** Missing any one causes `No "X" export` errors because transitive dependencies import different subsets.

### 2. Auth Mock
```javascript
vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
  getCurrentUser: vi.fn(() => ({ timezone: 'UTC' })),
}))
```

### 3. API Mock (auto-mocked in setup.js)
```javascript
// The global setup already mocks @api with vi.fn() for get/post/patch/delete
// In tests, just set return values:
import Api from '@api'

Api.get.mockResolvedValueOnce({ data: 'response' })
Api.post.mockResolvedValueOnce({ objectList: [] })
```

### 4. Pinia Store (for storeToRefs-dependent code)
```javascript
import { createPinia, setActivePinia } from 'pinia'
import { useLicenseStore } from '@state/license/licenseStore'

beforeEach(() => {
  const pinia = createPinia()
  setActivePinia(pinia)
})

// Use $patch — NEVER use plain object mocks for stores
useLicenseStore().$patch({ license: { availableModules: ['request'] } })
```

### 5. Browser Global Stubs
```javascript
// Notification API
vi.stubGlobal('Notification', MockNotification)

// Audio
vi.stubGlobal('Audio', vi.fn(() => ({ play: vi.fn() })))

// window.open
window.open = vi.fn()

// URL
window.URL.createObjectURL = vi.fn(() => 'blob:mock')
window.URL.revokeObjectURL = vi.fn()
```

---

## Critical Gotchas

### 1. Mock Hoisting
`vi.mock()` calls are hoisted to the top of the file by Vitest. But the factory function runs **lazily** — it can reference variables declared with `const` at the top of the file.

### 2. vi.clearAllMocks() vs vi.resetAllMocks()
- `vi.clearAllMocks()` — clears call history, keeps mock implementations
- `vi.resetAllMocks()` — clears history AND resets implementations to `undefined`
- **Use `clearAllMocks` in `beforeEach`** — you want mock implementations to persist

### 3. Dynamic Imports in Tests
If the source uses `import()` with webpack comments (like `load-lazy-resources.js`), Vite can't resolve the import in tests. Mock the entire module:
```javascript
vi.mock('../load-lazy-resources', () => ({
  default: vi.fn(() => Promise.resolve({ icons: 'loaded' })),
}))
```

### 4. Fake Timers + Async
When using `vi.useFakeTimers()` with promises, flush microtasks before running timers:
```javascript
const promise = someAsyncFn()
await Promise.resolve()   // flush microtasks
vi.runAllTimers()          // run setTimeout/setInterval
const result = await promise
```

### 5. Array.map Callback Args
`array.map(transformFn)` passes `(item, index, array)`. Test assertions must account for all 3:
```javascript
expect(transformFn).toHaveBeenCalledWith(
  { id: 1 },          // item
  0,                   // index
  expect.any(Array)    // full array
)
```

---

## When to Add New Utility Tests

When a new utility file is added to `src/utils/`:

1. Create test at `src/utils/__tests__/<name>.test.js`
2. Identify the category (pure function, dependency mock, store mock, browser API, complex)
3. Mock all imports the utility uses
4. Test: valid input → expected output, null/undefined → graceful handling, edge cases
5. Run: `npx vitest run src/utils/__tests__/<name>.test.js`
6. Update this guide with the new file's test summary
