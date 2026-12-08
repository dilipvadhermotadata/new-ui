# Composables Test Guide — Motadata ITSM Frontend (Vue 3)

## Current Coverage

**Total: 15 composable files | 14 test files | 154 tests | 0 failures**

| Test File | Composable | Tests | Category |
|-----------|-----------|-------|----------|
| `useConstants.test.js` | `useConstants` | 2 | Pure function |
| `useNotifications.test.js` | `useNotifications` | 8 | Wrapper (ant-design-vue) |
| `useCurrentModule.test.js` | `useCurrentModule` | 5 | inject/fallback |
| `useModules.test.js` | `useModules` | 5 | Store delegation |
| `useCommonStoreApi.test.js` | `useCommonStoreApi` | 2 | Store initialization |
| `useTaskPermission.test.js` | `useTaskPermission` | 25 | Permission logic |
| `useBranding.test.js` | `useBranding` | 9 | Computed from stores |
| `useCurrencyFormatter.test.js` | `useCurrencyFormatter` | 16 | Intl.NumberFormat |
| `useBaseDropdownPicker.test.js` | `useBaseDropdownPicker` | 8 | Props/emit |
| `useQualificationExecution.test.js` | `useQualificationExecution` | 14 | Multi-store computed |
| `useInitFormStores.test.js` | `useInitFormStores` | 13 | Async init |
| `useInitConditionGroup.test.js` | `useInitConditionGroup` | 13 | Async init |
| `useI18n.test.js` | `useI18n` | 11 | i18n wrapper |
| `useTranslation.test.js` | `useTranslation` | 5 | i18n alias |
| **TOTAL** | **15** | **154** | |

---

## What Is a Composable?

A composable is a function (prefixed with `use`) that encapsulates reactive state, computed properties, and methods using Vue 3's Composition API. Composables:

- Replace Vue 2 mixins and Vuex mapGetters/mapActions
- Provide reusable logic across components
- Return reactive refs, computed properties, or plain functions

```javascript
// Example composable
export function useModules() {
  const modulesStore = useModulesStore()
  return {
    getModuleRoute: (...args) => modulesStore.getModuleRoute(...args),
    getCurrentModule: () => modulesStore.currentModule,
  }
}
```

---

## Why Test Composables?

| Reason | Explanation |
|--------|-------------|
| **Shared logic** | Composables are used across many components — a bug affects all consumers |
| **Reactive contracts** | Tests verify that computed refs update when store state changes |
| **Permission safety** | Permission composables gate critical features — must work correctly |
| **Regression prevention** | Store refactors can silently break composables without test coverage |
| **Documentation** | Tests show exactly what each composable returns and how it behaves |

---

## Composable Test Categories

### Category 1: Pure Function Composables

**Examples:** `useConstants`, `useNotifications`

These return plain values or wrap an external API. No store dependencies.

```javascript
import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('ant-design-vue', () => ({
  notification: {
    error: vi.fn((args) => args),
    success: vi.fn((args) => args),
  },
}))

import { useNotifications } from '../useNotifications'

describe('useNotifications', () => {
  it('returns error, success, info functions', () => {
    const { errorNotification, successNotification, infoNotification } = useNotifications()
    expect(typeof errorNotification).toBe('function')
    expect(typeof successNotification).toBe('function')
    expect(typeof infoNotification).toBe('function')
  })

  it('errorNotification applies defaults', () => {
    const { errorNotification } = useNotifications()
    const result = errorNotification({ message: 'Oops' })
    expect(result.placement).toBe('bottomLeft')
    expect(result.message).toBe('Oops')
  })
})
```

**Key Pattern:** Mock the external library, verify function signatures and defaults.

---

### Category 2: Store-Delegating Composables

**Examples:** `useModules`, `useCommonStoreApi`

These create a store instance and delegate calls to it.

```javascript
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

// Standard mocks for store dependencies
vi.mock('@utils/get-module-translator', () => ({
  getModuleTranslator: vi.fn(() => (key) => key),
  getRootTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
  getCurrentUser: vi.fn(() => ({})),
}))

import { useModules } from '../useModules'
import { useModulesStore } from '@state/modulesStore'

describe('useModules', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  it('getModuleRoute delegates to modulesStore', () => {
    const store = useModulesStore()
    const spy = vi.spyOn(store, 'getModuleRoute').mockReturnValue({ name: 'test' })

    const modules = useModules()
    modules.getModuleRoute('ticket', 'view')

    expect(spy).toHaveBeenCalledWith('ticket', 'view', {})
  })
})
```

**Key Pattern:** Use `vi.spyOn()` on store methods. Verify delegation, not implementation.

---

### Category 3: Computed-from-Store Composables

**Examples:** `useBranding`, `useQualificationExecution`, `useCurrencyFormatter`

These create computed properties that read from Pinia store state/getters.

```javascript
import { useBrandingComposable } from '../useBranding'
import { useBrandingStore } from '@state/branding/brandingStore'
import { useAuthStore } from '@state/auth/authStore'
import { usePreferenceStore } from '@state/preference/preferenceStore'

describe('useBrandingComposable', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  it('returns regular logo when theme is not dark', () => {
    // CRITICAL: Patch STATE, not getters
    useBrandingStore().$patch({
      branding: { logoSrc: 'light.png', darkThemeLogoSrc: 'dark.png' },
    })
    usePreferenceStore().$patch({ preference: { theme: 'light_theme' } })

    const { companyLogo } = useBrandingComposable()
    expect(companyLogo.value).toBe('light.png')
  })
})
```

**Key Pattern:** Always patch the underlying **state**, never the getter name. See the Critical Gotchas section below.

---

### Category 4: Permission Composables

**Examples:** `useTaskPermission`

These check permissions using license and preference stores.

```javascript
import { useTaskPermissions } from '../useTaskPermission'
import { useLicenseStore } from '@/state/license/licenseStore'
import { usePreferenceStore } from '@/state/preference/preferenceStore'

describe('useTaskPermissions', () => {
  function setupStores({ allowedModules = [], availableModules = [] } = {}) {
    useLicenseStore().$patch({
      license: { availableModules },         // state, NOT getter
    })
    usePreferenceStore().$patch({
      preference: { myAllowedModules: allowedModules },  // state, NOT getter
    })
  }

  it('returns true when permission exists', () => {
    setupStores({
      allowedModules: ['request.task.view'],
      availableModules: ['request'],
    })
    const { hasTaskPermission } = useTaskPermissions()
    expect(hasTaskPermission('request', 'view')).toBe(true)
  })
})
```

**Key Pattern:** Use a `setupStores()` helper to initialize both stores with proper state.

---

### Category 5: Async Init Composables

**Examples:** `useInitFormStores`, `useInitConditionGroup`, `useItemSelectionList`

These return async functions that call multiple store methods to initialize data.

```javascript
// Mock ALL store helper methods
const mockFetchDepartments = vi.fn().mockResolvedValue([])
const mockFetchLocation = vi.fn().mockResolvedValue([])
const mockFetchStatus = vi.fn().mockResolvedValue([])
// ... more mocks for each store method

vi.mock('@/state/department/helpers', () => ({
  useDepartmentMethods: vi.fn(() => ({ fetchDepartments: mockFetchDepartments })),
}))
vi.mock('@/state/location/helpers', () => ({
  useLocationMethods: vi.fn(() => ({ fetchLocation: mockFetchLocation })),
}))
vi.mock('@/state/status/helpers', () => ({
  useStatusMethods: vi.fn(() => ({ fetch: mockFetchStatus })),
  useStatusComputed: vi.fn(() => ({})),
}))

import { useInitFormStores } from '../useInitFormStores'

describe('useInitFormStores', () => {
  it('fetches common stores for any module', async () => {
    const initFormStores = useInitFormStores()
    await initFormStores('request')

    expect(mockFetchDepartments).toHaveBeenCalled()
    expect(mockFetchLocation).toHaveBeenCalled()
    expect(mockFetchStatus).toHaveBeenCalledWith('request')
  })

  it('fetches asset-specific stores for asset modules', async () => {
    const initFormStores = useInitFormStores()
    await initFormStores('asset')

    expect(mockInitAssetTypes).toHaveBeenCalled()
    expect(mockInitCiTypes).toHaveBeenCalled()
  })

  it('returns early when no moduleName', async () => {
    const initFormStores = useInitFormStores()
    await initFormStores()
    expect(mockFetchDepartments).not.toHaveBeenCalled()
  })
})
```

**Key Pattern:** Mock every `use*Methods` helper with vi.fn(). Verify correct methods called per module type.

---

### Category 6: i18n Wrapper Composables

**Examples:** `useI18n`, `useTranslation`

These wrap `vue-i18n` with module-prefixed translation keys.

```javascript
const mockT = vi.fn((key) => key)
vi.mock('vue-i18n', () => ({
  useI18n: vi.fn(() => ({ t: mockT, locale: { value: 'en' } })),
  createI18n: vi.fn(() => ({
    global: { locale: { value: 'en' }, t: (key) => key },
    install: vi.fn(),
  })),
}))

vi.mock('@/i18n', () => ({
  default: { global: { locale: { value: 'en' }, t: (key) => key } },
  i18n: { global: { locale: { value: 'en' }, t: (key) => key } },
  updateApplicationLocale: vi.fn(),
  setLanguageAttribute: vi.fn(),
}))

import { useI18n } from '../useI18n'
import { useModulesStore } from '@state/modulesStore'

describe('useI18n', () => {
  it('__t prepends module translation key', () => {
    const store = useModulesStore()
    store.$patch({
      currentModule: { getTranslationKey: () => 'request' },
    })

    const { __t } = useI18n()
    __t('title')
    expect(mockT).toHaveBeenCalledWith('request.title')
  })
})
```

**Key Pattern:** Must mock BOTH `vue-i18n` (with `createI18n`) AND `@/i18n` to prevent import chain errors.

---

## Critical Gotchas

### 1. NEVER $patch Getters — Always Patch State

Pinia's `$patch()` only updates **state** properties. Getters are computed from state and cannot be patched directly.

| Store | Getter | Patch This State Instead |
|-------|--------|------------------------|
| `departmentStore` | `departmentOptions` | `departments` |
| `locationStore` | `locationOptions` | `locations` |
| `currencyStore` | `currencyIdOptions` | `currencyIds` |
| `brandingStore` | `logo` | `branding.logoSrc` |
| `brandingStore` | `darkThemeLogo` | `branding.darkThemeLogoSrc` |
| `brandingStore` | `linkbackUrl` | `branding.linkbackUrl` |
| `authStore` | `isPortalLogin` | `loginType` (set to `'support-portal'`) |
| `preferenceStore` | `preferences` | `preference` (the state object) |
| `preferenceStore` | `myAllowedModules` | `preference.myAllowedModules` |
| `preferenceStore` | `theme` | `preference.theme` |
| `licenseStore` | `availableModules` | `license.availableModules` |

```javascript
// ❌ WRONG — silently ignored, departmentOptions is a getter
store.$patch({ departmentOptions: [{ id: 1 }] })

// ✅ CORRECT — departments is the actual state
store.$patch({ departments: [{ id: 1 }] })
```

### 2. Use vi.spyOn() for Store Actions, Not Direct Assignment

Store actions cannot be replaced via `$patch`. Use `vi.spyOn()`:

```javascript
// ❌ WRONG — may not work reliably
store.getModuleRoute = vi.fn()

// ✅ CORRECT — proper spy
const spy = vi.spyOn(store, 'getModuleRoute').mockReturnValue({ name: 'test' })
```

### 3. Always Mock `vue-i18n` WITH `createI18n`

When testing composables that import from `vue-i18n` (directly or indirectly through `@/i18n`), the mock must include `createI18n`:

```javascript
vi.mock('vue-i18n', () => ({
  useI18n: vi.fn(() => ({ t: vi.fn((key) => key), locale: { value: 'en' } })),
  createI18n: vi.fn(() => ({                          // <-- REQUIRED
    global: { locale: { value: 'en' }, t: (key) => key },
    install: vi.fn(),
  })),
}))
```

Without `createI18n`, `src/i18n.js` fails on import, which breaks `authStore.js` and cascading imports.

### 4. Standard Mock Trio for Store-Dependent Composables

Most composables that use Pinia stores require these three mocks:

```javascript
vi.mock('@utils/get-module-translator', () => ({
  getModuleTranslator: vi.fn(() => (key) => key),
  getRootTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
  getCurrentUser: vi.fn(() => ({})),
}))

// Fresh Pinia per test
beforeEach(() => {
  vi.clearAllMocks()
  const pinia = createPinia()
  setActivePinia(pinia)
})
```

### 5. Composable Must Be Called Inside a Pinia-Active Context

Always call `setActivePinia(createPinia())` in `beforeEach` BEFORE calling any composable:

```javascript
// ❌ WRONG — no active Pinia
const { formatCurrency } = useCurrencyFormatter()

// ✅ CORRECT
setActivePinia(createPinia())
const { formatCurrency } = useCurrencyFormatter()
```

### 6. Mock Store Helper Methods for Async Init Composables

Composables like `useInitFormStores` call 10+ store helper methods. Mock each one individually:

```javascript
vi.mock('@/state/department/helpers', () => ({
  useDepartmentMethods: vi.fn(() => ({ fetchDepartments: vi.fn().mockResolvedValue([]) })),
}))
```

Do NOT try to mock the entire store — mock the helper `use*Methods` exports instead.

---

## How to Add a New Composable Test

1. Create `src/composables/__tests__/<composableName>.test.js`
2. Add the standard mock trio (translator, auth, Pinia setup)
3. Add any composable-specific mocks (vue-i18n, store helpers, etc.)
4. Write tests following the appropriate category pattern above
5. Run: `npx vitest run src/composables/__tests__/<composableName>.test.js`
6. Fix failures — most common issue is patching getters instead of state
7. Verify full suite: `npx vitest run src/composables/__tests__/`

---

## Test File Details

### useConstants.test.js (2 tests)
Tests the `useConstants` composable which returns the Constants object.
- Returns the constants object
- Contains expected keys (e.g., REQUEST, ASSET)

### useNotifications.test.js (8 tests)
Tests `useNotifications` — wraps ant-design-vue notification API.
- Returns `errorNotification`, `successNotification`, `infoNotification`
- Each applies default placement (`bottomLeft`) and duration
- Custom options are merged/override defaults

### useCurrentModule.test.js (5 tests)
Tests `useCurrentModule` — uses `inject('$currentModule')` with fallback.
- Returns injected module when available
- Returns fallback module when not injected
- Fallback `getRoute()` generates correct paths with/without params

### useModules.test.js (5 tests)
Tests `useModules` — delegates to `modulesStore`.
- Returns all 5 expected functions
- `getModuleRoute` delegates correctly (verified via spy)
- `getModule` delegates correctly
- `getCurrentModule` returns `store.currentModule`
- `setCurrentModule` delegates correctly

### useCommonStoreApi.test.js (2 tests)
Tests `useCommonStoreApi` — initializes user form store.
- Returns a function
- Calls `fetchForm('user')` on the form methods store

### useTaskPermission.test.js (25 tests)
Tests `useTaskPermissions` — permission checking for all task module types.
- `getTaskPermissionString`: Maps module+action → permission string (7 tests)
- `hasTaskPermission`: Checks license + preference stores (4 tests)
- Convenience methods: canView/Create/Update/Assign/Resolve/Close/Archive/Reopen (8 tests)
- `hasAnyTaskPermissions`: Any permission exists (2 tests)
- `hasRequiredTaskPermissions`: All required permissions exist (2 tests)
- `getAvailableTaskPermissions`: Lists available permissions (2 tests)

### useBranding.test.js (9 tests)
Tests `useBrandingComposable` — computed branding properties.
- `homeRoute`: dashboard vs support-portal based on `loginType` state
- `companyLogo`: regular vs dark logo based on `preference.theme` state
- `linkbackRoute`: returns URL or undefined
- `branding`: returns branding object or empty object

### useCurrencyFormatter.test.js (16 tests)
Tests `useCurrencyFormatter` — formats amounts with `Intl.NumberFormat`.
- Format disabled: plain number, code mode, null handling (8 tests)
- Format enabled: full Intl formatting, invalid code fallback (4 tests)
- Edge cases: empty options, code-only, name-only resolution (4 tests)

### useBaseDropdownPicker.test.js (8 tests)
Tests `useDropdownPicker` — dropdown with computed options and emit handlers.
- Returns `options`, `handleUpdateModelValue`, `handleSelected`
- Options computed from `optionsFn(t)` with deep clone
- `handleUpdateModelValue` emits both `update:modelValue` and `selected`
- `handleSelected` emits only `selected`

### useQualificationExecution.test.js (14 tests)
Tests `useQualificationExecution` — provides multi-store computed properties.
- Returns all expected properties (stores + computeds + helpers)
- Computed properties read from correct store state
- `getCategoryOptionsByModule` filters by module name
- `getCurrentUserWithDetails` spreads fieldValueDetails and handles portal login groups

### useInitFormStores.test.js (13 tests)
Tests `useInitFormStores` — initializes all form-related stores for a module.
- Returns early for empty moduleName
- Always initializes common stores (department, location, technician, etc.)
- Asset modules: also init asset types and CI types
- Ticket modules: also init priority and urgency

### useInitConditionGroup.test.js (13 tests)
Tests `useInitConditionGroup` — initializes stores for report condition groups.
- Sets current module by default (can skip with flag)
- Fetches common stores for any module
- Ticket modules: status, category, priority, urgency, impact, source
- Problem: adds business services
- Change: adds risk/change/reason types
- Release: adds release-specific types
- Asset modules: asset-specific status/category
- CMDB: CMDB status only

### useI18n.test.js (11 tests)
Tests `useI18n` — wraps vue-i18n with module-prefixed helpers.
- `t()` delegates to i18n.t with args
- `__t()` prepends module translation key when currentModule is set
- `__t()` uses raw key when no module or no translation key
- `___t` is an alias for `__t`
- `tc()` calls i18n.t with count option for pluralization
- `__tc()` prepends module key for pluralized translations

### useTranslation.test.js (5 tests)
Tests `useTranslation` — thin wrapper around `useI18n`.
- Returns t, tc, __t, t$, tc$
- `t$` is the same reference as `t`
- `tc$` is the same reference as `tc`
- Spreads remaining i18n properties (e.g., locale)

---

## Run Commands

```bash
# Run all composable tests
npx vitest run src/composables/__tests__/

# Run a specific composable test
npx vitest run src/composables/__tests__/useTaskPermission.test.js

# Run in watch mode
npx vitest src/composables/__tests__/

# Full test suite
npx vitest run
```
