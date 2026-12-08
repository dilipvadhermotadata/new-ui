/**
 * Test type: Component
 * Covers: admin/views/main.vue
 *   - renders FlotoModule wrapper
 *   - redirects to 404 when user lacks admin access
 *   - calls setCurrentModule('admin') on mount
 *   - gates the admin-shell skeleton loader (showAdminShellSkeleton):
 *     shown on cold entry, suppressed when navigating from within the shell
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

// ── Hoisted mock state ───────────────────────────────────────────────────────

const mockRouter = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  resolve: vi.fn((path) => ({ path, matched: [], meta: {} })),
  options: { history: { state: {} } },
}))

// Controls what isAdminRoute() returns for the resolved `history.state.back`.
const mockCameFromAdmin = vi.hoisted(() => ({ value: false }))

const mockMyAllowedModules = vi.hoisted(() => ({ value: ['admin'] }))

const mockModulesStore = vi.hoisted(() => ({
  setCurrentModule: vi.fn(),
  getModuleRoute: vi.fn().mockReturnValue({ name: 'dashboard' }),
  currentModule: 'admin',
}))

// ── Module mocks (MUST come before imports) ──────────────────────────────────

vi.mock('vue-router', () => ({
  useRouter: () => mockRouter,
  useRoute: () => ({ path: '/admin', name: 'admin', params: {}, query: {}, meta: {} }),
  RouterView: { template: '<div class="stub-router-view" />' },
}))

// main.vue reads access via the preference helpers (usePreferenceComputed /
// usePreferenceMethods), not the raw store. `myAllowedModules` must be a ref so
// the component's `.value` access works.
vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    get myAllowedModules() {
      return { value: mockMyAllowedModules.value }
    },
    isAdminTourGuideCompleted: { value: true },
  }),
  usePreferenceMethods: () => ({
    markAdminTourGuideSeen: vi.fn(),
  }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => mockModulesStore,
}))

vi.mock('../../use-admin-modules', () => ({
  useAdminModules: () => ({ allItems: { value: [] } }),
}))

vi.mock('../../use-admin-sidebar', () => ({
  useAdminSidebar: () => ({ setRouteForceCollapsed: vi.fn() }),
}))

vi.mock('@/composables/useNavActive', () => ({
  useNavActive: () => ({
    matchesRoute: () => false,
    activeNodeFrom: () => null,
  }),
}))

vi.mock('@/components/workflow/composables/useWorkflowPickerDataLoader', () => ({
  useWorkflowPickerDataLoader: () => ({ ensurePickerData: vi.fn() }),
}))

vi.mock('@/composables/useLastAppRoute', () => ({
  isAdminRoute: () => mockCameFromAdmin.value,
}))

// ── Component under test ─────────────────────────────────────────────────────

import MainView from '../main.vue'

// ── Helpers ──────────────────────────────────────────────────────────────────

const mountMain = (allowedModules = ['admin']) => {
  mockMyAllowedModules.value = allowedModules
  return shallowMount(MainView, {
    global: {
      mocks: { $route: { path: '/admin', params: {}, query: {} } },
      stubs: {
        // Render the #loading slot too, so the gated skeleton is observable in the DOM.
        FlotoModule: {
          name: 'FlotoModule',
          template: '<div class="floto-module"><slot name="loading" /><slot /></div>',
        },
        FlotoContentLoader: {
          name: 'FlotoContentLoader',
          template: '<div class="floto-content-loader" />',
        },
        RouterView: { template: '<div class="stub-router-view" />' },
      },
    },
  })
}

// ── Tests ────────────────────────────────────────────────────────────────────

describe('admin/views/main.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockMyAllowedModules.value = ['admin']
    mockRouter.options = { history: { state: {} } }
    mockCameFromAdmin.value = false
  })

  it('renders without error', () => {
    const wrapper = mountMain()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders the FlotoModule wrapper', () => {
    const wrapper = mountMain()
    expect(wrapper.findComponent({ name: 'FlotoModule' }).exists()).toBe(true)
  })

  it('renders RouterView inside FlotoModule', () => {
    const wrapper = mountMain()
    expect(wrapper.html()).toContain('stub-router-view')
  })

  it('calls setCurrentModule("admin") on mount', () => {
    mountMain(['admin'])
    expect(mockModulesStore.setCurrentModule).toHaveBeenCalledWith('admin')
  })

  it('redirects to 404 when user lacks admin access', async () => {
    mountMain([]) // no 'admin' in allowed modules
    expect(mockRouter.replace).toHaveBeenCalledWith({ name: '404' })
  })

  it('does NOT redirect when user has admin access', () => {
    mountMain(['admin'])
    expect(mockRouter.replace).not.toHaveBeenCalled()
  })

  // ── admin-shell skeleton gating ────────────────────────────────────────────
  describe('admin-shell skeleton loader', () => {
    it('shows the skeleton on cold entry (no navigation history)', () => {
      mockRouter.options = { history: { state: {} } } // no `.back`
      const wrapper = mountMain()
      expect(wrapper.find('.floto-content-loader').exists()).toBe(true)
    })

    it('shows the skeleton when arriving from a non-admin app route', () => {
      mockRouter.options = { history: { state: { back: '/dashboard' } } }
      mockCameFromAdmin.value = false
      const wrapper = mountMain()
      expect(wrapper.find('.floto-content-loader').exists()).toBe(true)
    })

    it('suppresses the skeleton when navigating from within the admin shell', () => {
      mockRouter.options = { history: { state: { back: '/admin/agents' } } }
      mockCameFromAdmin.value = true
      const wrapper = mountMain()
      expect(wrapper.find('.floto-content-loader').exists()).toBe(false)
    })

    it('does not throw when router history is unavailable', () => {
      mockRouter.options = undefined
      expect(() => mountMain()).not.toThrow()
    })
  })
})
