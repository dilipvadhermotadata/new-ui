import { expect, vi, beforeEach } from 'vitest'
import * as matchers from '@testing-library/jest-dom/matchers'
import { config } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
// Vitest's VM module runner cannot statically import `node:stream/web` on
// Node >= 24 ("No such built-in module: node:") — resolve it via
// process.getBuiltinModule instead (available since Node 22.3).
const nodeStreamWeb =
  typeof process !== 'undefined' && typeof process.getBuiltinModule === 'function'
    ? process.getBuiltinModule('node:stream/web')
    : {}

// Unhandled rejection suppression removed — use vitest.config.js
// dangerouslyIgnoreUnhandledErrors instead

// ──────────────────────────────────────
// 1. Extend expect with jest-dom matchers (only in jsdom)
// ──────────────────────────────────────
if (typeof window !== 'undefined') {
  expect.extend(matchers)
}

// ──────────────────────────────────────
// 2. Storage polyfill — Node 25 + jsdom 26 + vitest 3 compatibility
// ──────────────────────────────────────
// jsdom's localStorage/sessionStorage sometimes lack a working `.clear()`.
// Patch once here so every test file gets it for free.
;(() => {
  const _makeStorage = () => {
    let store = {}
    return {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => {
        store[k] = String(v)
      },
      removeItem: (k) => {
        delete store[k]
      },
      clear: () => {
        store = {}
      },
      key: (i) => Object.keys(store)[i] ?? null,
      get length() {
        return Object.keys(store).length
      },
    }
  }
  const _ensure = (name) => {
    const existing = globalThis[name]
    if (!existing || typeof existing.clear !== 'function') {
      Object.defineProperty(globalThis, name, {
        value: _makeStorage(),
        configurable: true,
        writable: true,
      })
    }
  }
  _ensure('localStorage')
  _ensure('sessionStorage')
})()

// ──────────────────────────────────────
// 3. Browser API mocks (only in jsdom environment)
// ──────────────────────────────────────
if (typeof window !== 'undefined') {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  })

  // jsdom does not implement window.open and throws "Not implemented" — stub it
  // so components that open OAuth/popup windows don't emit unhandled errors.
  Object.defineProperty(window, 'open', {
    writable: true,
    configurable: true,
    value: vi.fn(() => null),
  })
}

// TransformStream polyfill (needed for vmThreads sandbox + tiptap)
if (typeof globalThis.TransformStream === 'undefined') {
  globalThis.TransformStream = nodeStreamWeb.TransformStream
  globalThis.ReadableStream = globalThis.ReadableStream || nodeStreamWeb.ReadableStream
  globalThis.WritableStream = globalThis.WritableStream || nodeStreamWeb.WritableStream
}

if (!globalThis.requestAnimationFrame) {
  globalThis.requestAnimationFrame = (cb) => setTimeout(cb, 0)
  globalThis.cancelAnimationFrame = (id) => clearTimeout(id)
}

// CSS.supports mock (needed by highcharts in jsdom)
if (!globalThis.CSS) {
  globalThis.CSS = { supports: () => false }
} else if (!globalThis.CSS.supports) {
  globalThis.CSS.supports = () => false
}

// IntersectionObserver mock (needed for infinite scroll, lazy loading)
if (!globalThis.IntersectionObserver) {
  globalThis.IntersectionObserver = class IntersectionObserver {
    constructor(callback) {
      this.callback = callback
    }
    observe() {}
    unobserve() {}
    disconnect() {}
  }
}

// ResizeObserver mock (needed for responsive components)
if (!globalThis.ResizeObserver) {
  globalThis.ResizeObserver = class ResizeObserver {
    constructor(callback) {
      this.callback = callback
    }
    observe() {}
    unobserve() {}
    disconnect() {}
  }
}

// ──────────────────────────────────────
// 3. Global component stubs
// ──────────────────────────────────────
// All Floto* base components (39) are globally registered in production.
// All M* UI library components are globally registered.
// In tests, stub them as simple render-through components.

const FLOTO_COMPONENTS = [
  // Core layout / navigation
  'FlotoFixedView',
  'FlotoPageHeader',
  'FlotoModule',
  'FlotoScrollView',
  'FlotoScrollbar',
  'FlotoScrollDropdown',
  'FlotoScrollableDropdown',
  'FlotoScroll',
  'FlotoExpand',
  'FlotoExpandableView',
  'FlotoNoScroll',
  'FlotoAnchorLink',
  'FlotoAnchorLinks',
  'FlotoBackButton',
  'FlotoLink',
  'FlotoAppLink',
  // Forms & inputs
  'FlotoForm',
  'FlotoFormItem',
  'FlotoFormItemReadOnly',
  'FlotoFormSkeleton',
  'FlotoCheckbox',
  'FlotoCheckboxGroup',
  'FlotoSwitch',
  'FlotoTagInput',
  'FlotoRichEditor',
  'FlotoTimeInput',
  'FlotoTimePicker',
  'FlotoDaytimePicker',
  'FlotoDatePicker',
  'FlotoDateTimePicker',
  'FlotoDueDatePicker',
  'FlotoEstimatedTimePicker',
  'FlotoFileUploader',
  'FlotoFilePicker',
  'FlotoValueInput',
  'FlotoButton',
  'FlotoModal',
  'FlotoConfirmModal',
  'FlotoPropmptModal',
  // Pickers / selectors
  'FlotoDropdownPicker',
  'FlotoDropdownTrigger',
  'FlotoTreePicker',
  'FlotoSearchBar',
  'FlotoSearchSelector',
  'FlotoItemPicker',
  'FlotoUserPicker',
  'FlotoUserDrawer',
  'FlotoUserAvatar',
  'FlotoUserGroupPicker',
  'FlotoRequesterPicker',
  'FlotoRequesterGroupPicker',
  'FlotoRequesterEmail',
  'FlotoTechnicianPicker',
  'FlotoTechnicianGroupPicker',
  'FlotoGroupPicker',
  'FlotoRolePicker',
  'FlotoEmailPicker',
  'FlotoTagsPicker',
  'FlotoTagsInput',
  'FlotoAnnouncementPicker',
  'FlotoCategoryPicker',
  'FlotoDepartmentPicker',
  'FlotoLocationPicker',
  'FlotoStatusPicker',
  'FlotoPriorityPicker',
  'FlotoImpactPicker',
  'FlotoUrgencyPicker',
  'FlotoSupportLevelPicker',
  'FlotoSourcePicker',
  'FlotoAssetTypePicker',
  'FlotoCITypePicker',
  'FlotoChangeTypePicker',
  'FlotoRiskTypePicker',
  'FlotoReasonTypePicker',
  'FlotoProjectTypePicker',
  'FlotoTaskTypePicker',
  'FlotoApprovalStatusPicker',
  'FlotoTemplatePicker',
  'FlotoTransitionModelPicker',
  'FlotoServiceCategoryPicker',
  'FlotoBusinessServicePicker',
  'FlotoBusinessHourPicker',
  'FlotoTimeZonePicker',
  'FlotoTargetEnvironmentPicker',
  'FlotoUCEscalationLevelPicker',
  'FlotoUCResponseEscalationLevelPicker',
  // Data & CRUD
  'FlotoCrud',
  'FlotoCrudContainer',
  'FlotoPaginatedList',
  'FlotoDeleteButton',
  'FlotoDeleteBtn',
  'FlotoAttachment',
  'FlotoDownloadLink',
  // Drawers & overlays
  'FlotoDrawer',
  'FlotoDrawerForm',
  'FlotoTaskDrawer',
  'FlotoPopper',
  'FlotoExportPopover',
  // Display & feedback
  'FlotoNoData',
  'FlotoEmptyState',
  'FlotoLoadError',
  'FlotoLoadingError',
  'FlotoContentLoader',
  'FlotoReadMore',
  'FlotoDot',
  'FlotoDotSeparator',
  'FlotoPill',
  'FlotoBorderedActions',
  'FlotoAvatarName',
  'FlotoTriggerView',
  // Skeletons
  'FlotoSkeleton',
  'FlotoDefaultSkeleton',
  'FlotoListSkeleton',
  'FlotoCardSkeleton',
  'FlotoFormSkeleton',
  'FlotoDetailSkeleton',
  'FlotoDetailV2Skeleton',
  'FlotoAuditSkeleton',
  'FlotoTableSkeleton',
  'FlotoChartSkeleton',
  'FlotoChartWireframe',
  'FlotoKpiSkeleton',
  'FlotoAiSkeleton',
  'FlotoWorkflowSkeleton',
  'FlotoProfileFormSkeleton',
  // Module integration
  'FlotoModuleSelector',
  'FlotoModuleTabs',
  'FlotoComputerList',
  'FlotoAdminPage',
  'FlotoLicenseChecker',
  'FlotoLanguageSelector',
  'FlotoFontFamilySelector',
  'FlotoThemeComponent',
  'FlotoShortcutHandler',
  'FlotoActionMenuWrapper',
]

// Third-party / global components used across the codebase but not in Floto/M prefix lists
const OTHER_COMPONENTS = [
  // Virtual scroller (vue-virtual-scroller)
  'DynamicScroller',
  'DynamicScrollerItem',
  // Workflow reference field selector
  'ReferenceFieldSelector',
  // Error boundary
  'ErrorShower',
  // Vue Router view (prevents warnings in component tests that don't install router)
  'RouterView',
  // Ant Design Vue direct usages (a-* prefix) still present in a few legacy files
  'ADivider',
  'AInput',
  'AInputGroup',
  'ASpin',
  'ASelect',
  'ASelectOption',
  'ATooltip',
  'AModal',
  'AButton',
  'AIcon',
  'AForm',
  'AFormItem',
  'ATable',
  'APagination',
]

const M_COMPONENTS = [
  // Buttons & actions
  'MButton',
  'MConfirmBtn',
  // Icons & display
  'MIcon',
  'MAvatar',
  'MTag',
  'MCheckableTag',
  'MBadge',
  'MDivider',
  'MText',
  'MProgress',
  'MLoader',
  // Layout
  'MRow',
  'MCol',
  'MCard',
  'MSpace',
  'MAffix',
  'MLayoutHeader',
  'MLayoutSider',
  // Inputs
  'MInput',
  'MInputGroup',
  'MInputNumber',
  'MTextarea',
  'MSelect',
  'MSelectOption',
  'MCheckbox',
  'MCheckboxGroup',
  'MRadio',
  'MRadioGroup',
  'MSwitch',
  'MSlider',
  'MAutoComplete',
  'MDatePicker',
  'MTimePicker',
  'MUpload',
  // Navigation & tabs
  'MMenu',
  'MMenuItem',
  'MSubMenu',
  'MTabs',
  'MTab',
  'MTabPane',
  'MSteps',
  'MStep',
  'MBreadcrumb',
  'MBreadcrumbItem',
  // Overlay & feedback
  'MTooltip',
  'MPopover',
  'MPopper',
  'MPopconfirm',
  'MModal',
  'MDrawer',
  'MSpin',
  'MAlert',
  // Data display
  'MTable',
  'MPagination',
  'MTimeline',
  'MTimelineItem',
  'MCollapse',
  'MCollapsePanel',
  'MForm',
  'MFormItem',
  'MDropdown',
  'MPlaceholder',
  'MNoData',
  'MDataError',
  // Misc
  'MEmpty',
  'MResult',
  'MComment',
]

const stubs = {}
;[...FLOTO_COMPONENTS, ...M_COMPONENTS, ...OTHER_COMPONENTS].forEach((name) => {
  stubs[name] = {
    name,
    template: `<div class="stub-${name}"><slot /></div>`,
  }
})

// Callers reach the scrolling element through this API (Affix containers,
// scroll-to-top on tab change), so the stub must expose it like the real one.
stubs.FlotoScrollView = {
  name: 'FlotoScrollView',
  template: '<div class="stub-FlotoScrollView"><slot /></div>',
  methods: {
    getScrollElement() {
      return this.$el
    },
    scrollToTop() {
      this.$el.scrollTop = 0
    },
  },
}

// Renders its content through a named trigger slot, not the default one
stubs.FlotoExportPopover = {
  name: 'FlotoExportPopover',
  template: '<div class="stub-FlotoExportPopover"><slot name="trigger" /></div>',
}

// Components that use scoped default slots — stub without slot to prevent null slot-prop errors
;['FlotoCrudContainer', 'AdminPage', 'FlotoAdminPage'].forEach((name) => {
  stubs[name] = {
    name,
    template: `<div class="stub-${name}" data-testid="${name
      .toLowerCase()
      .replace(/([A-Z])/g, '-$1')
      .replace(/^-/, '')
      .toLowerCase()}" />`,
  }
})

// Renders enough of the real _base-card-list.vue behavior (items vs. empty
// state, #item-actions per row) for callers to assert on without pulling in
// the real MList/ResourceRowCard chain.
stubs.FlotoCardList = {
  name: 'FlotoCardList',
  props: ['items', 'loading', 'titleWrap', 'emptyIcon', 'emptyTitle', 'emptySubtitle'],
  template: `
    <div class="stub-FlotoCardList">
      <template v-if="items.length">
        <div v-for="item in items" :key="item.id" class="card-list-item">
          {{ item.title }}
          <slot name="item-actions" :item="item" />
        </div>
      </template>
      <div v-else class="overview-empty">{{ emptyTitle }}</div>
    </div>
  `,
}

// Only configure Vue Test Utils stubs in jsdom (Vue component tests)
if (typeof window !== 'undefined') {
  config.global.stubs = stubs
  // Render default slots inside stubbed components so tests can assert on
  // children rendered inside Floto*/M*/Other stubs. The 3 special stubs above
  // (FlotoCrudContainer, AdminPage, FlotoAdminPage) intentionally have no
  // <slot /> in their template, so this flag does NOT affect them.
  config.global.renderStubDefaultSlot = true
}

// ──────────────────────────────────────
// 4. Pinia setup — fresh store per test
// ──────────────────────────────────────
// Initialise once so setActivePinia() is called before any module-level store access.
// config.global.plugins is set exclusively inside beforeEach to avoid double-registration
// ("App already provides Symbol(pinia)") that occurs when the same instance is added both
// here at module evaluation time AND again inside beforeEach.
setActivePinia(createPinia())

beforeEach(() => {
  if (typeof localStorage !== 'undefined') localStorage.clear()
  if (typeof sessionStorage !== 'undefined') sessionStorage.clear()
})

// ──────────────────────────────────────
// 4b. Lazy-loader global mock — prevents EnvironmentTeardownError in routes tests
// ──────────────────────────────────────
// `lazyLoadView(loader)` from @router/lazy-loader normally calls `defineAsyncComponent`
// which lazily executes `loader()` (a dynamic `() => import('./views/X.vue')`).
// During routes-test teardown, those import chains can race the worker shutdown
// and surface as: `EnvironmentTeardownError: Cannot load '/.../X.js' after the
// environment was torn down`.
//
// Replace `lazyLoadView` with a synchronous stub component so the chain never
// triggers a real dynamic import. Routes-tests can still assert
// `typeof component === 'function'` and `component()` returns a stub.
//
// NOTE: This catches `lazyLoadView(...)` callers. Modules that use a raw
// `() => import('./views/X.vue')` directly in their routes file STILL need
// per-test `vi.mock('./views/X.vue', ...)` calls — see the write-tests skill.
vi.mock('@router/lazy-loader', () => ({
  default: () => ({
    name: 'LazyViewStub',
    template: '<div class="stub-LazyView" />',
  }),
}))

// Identity mock so existing URL assertions (`/user/1/unlock`) stay readable.
// The codec's own test file unmocks this.
vi.mock('@utils/public-id-codec', () => ({
  encodePublicId: vi.fn((id) => String(id)),
}))

// ──────────────────────────────────────
// 5. API client mock
// ──────────────────────────────────────
vi.mock('@/api/client.js', () => ({
  default: {
    get: vi.fn().mockResolvedValue({}),
    post: vi.fn().mockResolvedValue({}),
    put: vi.fn().mockResolvedValue({}),
    patch: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue({}),
    setHeaders: vi.fn(),
    removeHeader: vi.fn(),
    getHeaders: vi.fn().mockReturnValue({}),
  },
}))

vi.mock('@api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({}),
    post: vi.fn().mockResolvedValue({}),
    put: vi.fn().mockResolvedValue({}),
    patch: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue({}),
    setHeaders: vi.fn(),
    removeHeader: vi.fn(),
    getHeaders: vi.fn().mockReturnValue({}),
  },
}))

vi.mock('@/api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({}),
    post: vi.fn().mockResolvedValue({}),
    put: vi.fn().mockResolvedValue({}),
    patch: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue({}),
    setHeaders: vi.fn(),
    removeHeader: vi.fn(),
    getHeaders: vi.fn().mockReturnValue({}),
  },
}))

// ──────────────────────────────────────
// 6. UI library mock
// ──────────────────────────────────────
vi.mock('@ui', () => ({
  default: { install: vi.fn() },
  errorNotification: vi.fn(),
  successNotification: vi.fn(),
  successToast: vi.fn(),
  errorToast: vi.fn(),
}))

// ──────────────────────────────────────
// 7. NProgress mock
// ──────────────────────────────────────
vi.mock('nprogress/nprogress', () => ({
  default: {
    start: vi.fn(),
    done: vi.fn(),
    configure: vi.fn(),
  },
}))

// ──────────────────────────────────────
// 7b. vue-grid-layout-v3 mock (avoids .css side-effect import)
// ──────────────────────────────────────
vi.mock('vue-grid-layout-v3', () => ({
  GridLayout: { name: 'GridLayout', template: '<div class="stub-GridLayout"><slot /></div>' },
  GridItem: { name: 'GridItem', template: '<div class="stub-GridItem"><slot /></div>' },
}))

// ──────────────────────────────────────
// 8. Global useI18n mock
// ──────────────────────────────────────
// All translation functions return the key as-is.
// Tests needing custom behavior can override with their own vi.mock.
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k) => k,
    tc: (k) => k,
    __t: (k) => k,
    __tc: (k) => k,
  }),
}))

// ──────────────────────────────────────
// 9. vue-router — NOT globally mocked
// ──────────────────────────────────────
// vue-router is intentionally left unmocked at the global level because:
//   - useRouter() uses Vue's inject system, so a global module mock conflicts
//     with tests that install a real router via plugins.
//   - Tests that need router mocking should either:
//     (a) Use mountWithPlugins() helper which provides a real router, or
//     (b) Add their own vi.mock('vue-router', ...) at the test-file level.
