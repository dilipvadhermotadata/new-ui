import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, enableAutoUnmount } from '@vue/test-utils'
import { reactive } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

// Unmount each test's wrapper so leaked mounts don't react to the shared reactive route.
enableAutoUnmount(afterEach)

const mockState = {
  moduleName: 'request',
  allowedModules: [
    'admin.request_management',
    'admin.problem_management',
    'admin.change_management',
    'admin.release_management',
  ],
}
// Reactive so the component's watch on route.params.moduleName fires on sidebar navigation.
const mockRoute = reactive({ params: { moduleName: 'request' } })
const mockRouterReplace = vi.fn()
const mockGetModuleRoute = vi.fn((mod, route, args = {}) => ({
  name: route ? `${mod}.${route}` : mod,
  ...args,
}))

vi.mock('vue-router', () => ({
  useRoute: () => mockRoute,
  useRouter: () => ({ replace: mockRouterReplace, push: vi.fn() }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: mockGetModuleRoute }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    myAllowedModules: { value: mockState.allowedModules },
  }),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: { value: ['request', 'problem', 'change', 'release'] },
  }),
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    SERVICE_CATALOG: 'service_catalog',
  },
}))

const mockCrudRefresh = vi.fn()
const mockGetChangeModelsApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
const mockDeleteChangeModelApi = vi.fn().mockResolvedValue({})
const mockToggleEnableApi = vi.fn().mockResolvedValue({ id: 1 })

vi.mock('../../change-model-api', () => ({
  getChangeModelsApi: (...args) => mockGetChangeModelsApi(...args),
  deleteChangeModelApi: (...args) => mockDeleteChangeModelApi(...args),
  toggleEnableApi: (...args) => mockToggleEnableApi(...args),
}))

const extraStubs = {
  AdminPage: {
    name: 'AdminPage',
    template: '<div class="stub-AdminPage"><slot /></div>',
    props: ['removeScroll'],
  },
  FlotoCrudContainer: {
    name: 'FlotoCrudContainer',
    methods: {
      refresh() {
        mockCrudRefresh()
      },
    },
    template:
      '<div class="stub-FlotoCrudContainer"><slot name="add-controls" :refreshList="() => {}" /><slot name="name" :item="{id:1,name:\'N\',moduleName:\'request\'}" :index="0" /><slot name="enabled" :item="{id:1,enabled:true}" :update="() => {}" /><slot name="actions" :item="{id:1,moduleName:\'request\'}" :remove="() => {}" /></div>',
  },
  FlotoModuleTabs: {
    name: 'FlotoModuleTabs',
    template: '<div class="stub-FlotoModuleTabs" />',
    props: ['modelValue', 'availableModules', 'excludedModules', 'usePadding'],
    emits: ['update:modelValue', 'change'],
  },
}

import ListView from '../list.vue'

describe('views/list.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockRoute.params.moduleName = 'request'
    mockState.allowedModules = [
      'admin.request_management',
      'admin.problem_management',
      'admin.change_management',
      'admin.release_management',
    ]
  })

  const mountList = (props = {}) => shallowMount(ListView, { props, global: { stubs: extraStubs } })

  // ── Rendering ──────────────────────────────────────────────
  it('renders the AdminPage wrapper when no parentModule prop', () => {
    const wrapper = mountList()
    expect(wrapper.find('.stub-AdminPage').exists()).toBe(true)
  })

  it('renders FlotoCrudContainer', () => {
    const wrapper = mountList()
    expect(wrapper.find('.stub-FlotoCrudContainer').exists()).toBe(true)
  })

  it('renders a div wrapper (not AdminPage) when parentModule is set', () => {
    const wrapper = mountList({ parentModule: 'service_catalog' })
    expect(wrapper.element.tagName).toBe('DIV')
    expect(wrapper.find('.stub-AdminPage').exists()).toBe(false)
  })

  // ── tableColumns ───────────────────────────────────────────
  it('has 4 columns: name, description, enabled, actions', () => {
    const wrapper = mountList()
    const cols = wrapper.vm.$.setupState.tableColumns
    const keys = cols.map((c) => c.key)
    expect(keys).toEqual(['name', 'description', 'enabled', 'actions'])
  })

  // ── currentModule ──────────────────────────────────────────
  it('defaults currentModule to route.params.moduleName', () => {
    mockRoute.params.moduleName = 'change'
    const wrapper = mountList()
    expect(wrapper.vm.$.setupState.currentModule).toBe('change')
  })

  it('overrides currentModule with parentModule prop when provided', () => {
    mockRoute.params.moduleName = 'request'
    const wrapper = mountList({ parentModule: 'problem' })
    expect(wrapper.vm.$.setupState.currentModule).toBe('problem')
  })

  // ── availableModules ───────────────────────────────────────
  it('populates availableModules from allowed modules', () => {
    const wrapper = mountList()
    const mods = wrapper.vm.$.setupState.availableModules
    expect(mods).toContain('request')
    expect(mods).toContain('problem')
    expect(mods).toContain('change')
    expect(mods).toContain('release')
  })

  it('omits modules not in allowed list from availableModules', () => {
    mockState.allowedModules = ['admin.request_management']
    const wrapper = mountList()
    const mods = wrapper.vm.$.setupState.availableModules
    expect(mods).toEqual(['request'])
  })

  // ── permission gate redirects ──────────────────────────────
  it('redirects to 404 when request module lacks admin.request_management permission', () => {
    mockRoute.params.moduleName = 'request'
    mockState.allowedModules = ['admin.problem_management']
    mountList()
    expect(mockRouterReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('redirects to 404 when problem module lacks admin.problem_management permission', () => {
    mockRoute.params.moduleName = 'problem'
    mockState.allowedModules = ['admin.request_management']
    mountList()
    expect(mockRouterReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('does NOT redirect when module has correct permission', () => {
    mockRoute.params.moduleName = 'request'
    mockState.allowedModules = [
      'admin.request_management',
      'admin.problem_management',
      'admin.change_management',
      'admin.release_management',
    ]
    mountList()
    expect(mockRouterReplace).not.toHaveBeenCalledWith({ name: '404' })
  })

  // ── canCreate ──────────────────────────────────────────────
  it('canCreate is true when parentResourceId is not set', () => {
    const wrapper = mountList()
    expect(wrapper.vm.$.setupState.canCreate).toBe(true)
  })

  it('canCreate is false when parentResourceId is set and total > 0', async () => {
    const wrapper = mountList({ parentResourceId: 5 })
    wrapper.vm.$.setupState.total = 1
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.canCreate).toBe(false)
  })

  it('canCreate is true when parentResourceId is set but total === 0', async () => {
    const wrapper = mountList({ parentResourceId: 5 })
    wrapper.vm.$.setupState.total = 0
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.canCreate).toBe(true)
  })

  // ── getAll ─────────────────────────────────────────────────
  it('getAll calls getChangeModelsApi with currentModule and filter', async () => {
    mockRoute.params.moduleName = 'request'
    const wrapper = mountList()
    await wrapper.vm.$.setupState.getAll(10, 0)
    expect(mockGetChangeModelsApi).toHaveBeenCalledWith(
      expect.objectContaining({ moduleName: 'request' }),
      10,
      0
    )
  })

  it('getAll updates total from API response', async () => {
    mockGetChangeModelsApi.mockResolvedValueOnce({ items: [], total: 5 })
    const wrapper = mountList()
    await wrapper.vm.$.setupState.getAll(10, 0)
    expect(wrapper.vm.$.setupState.total).toBe(5)
  })

  // ── deleteItem ─────────────────────────────────────────────
  it('deleteItem calls deleteChangeModelApi with moduleName and id', async () => {
    const wrapper = mountList()
    wrapper.vm.$.setupState.total = 3
    await wrapper.vm.$.setupState.deleteItem({ id: 7, moduleName: 'request' })
    expect(mockDeleteChangeModelApi).toHaveBeenCalledWith('request', 7)
  })

  it('deleteItem decrements total by 1', async () => {
    mockDeleteChangeModelApi.mockResolvedValueOnce({})
    const wrapper = mountList()
    wrapper.vm.$.setupState.total = 4
    await wrapper.vm.$.setupState.deleteItem({ id: 7, moduleName: 'request' })
    expect(wrapper.vm.$.setupState.total).toBe(3)
  })

  // ── updateItem ─────────────────────────────────────────────
  it('updateItem calls toggleEnableApi with moduleName, id, and disabled flag', async () => {
    const wrapper = mountList()
    await wrapper.vm.$.setupState.updateItem({ id: 5, moduleName: 'request', disabled: true })
    expect(mockToggleEnableApi).toHaveBeenCalledWith('request', 5, { disabled: true })
  })

  // ── tab switch drives the route so the shell header updates ─
  describe('handleModuleChange (tab → route param)', () => {
    it('navigates to the selected module route so the header follows the tab', () => {
      const wrapper = mountList()
      wrapper.vm.$.setupState.handleModuleChange('release')
      expect(mockGetModuleRoute).toHaveBeenCalledWith('change-model', undefined, {
        params: { moduleName: 'release' },
      })
      expect(mockRouterReplace).toHaveBeenCalledWith(
        expect.objectContaining({ params: { moduleName: 'release' } })
      )
      // Local active tab updates immediately too (drives the list :key + tab highlight).
      expect(wrapper.vm.$.setupState.currentModule).toBe('release')
    })

    it('does nothing when the target module equals the current one', () => {
      const wrapper = mountList()
      mockRouterReplace.mockClear()
      wrapper.vm.$.setupState.handleModuleChange('request')
      expect(mockRouterReplace).not.toHaveBeenCalled()
    })

    it('does nothing when no module is provided', () => {
      const wrapper = mountList()
      mockRouterReplace.mockClear()
      wrapper.vm.$.setupState.handleModuleChange(null)
      expect(mockRouterReplace).not.toHaveBeenCalled()
    })
  })

  // ── sidebar navigation keeps the active tab in sync ────────
  describe('reacts to route.params.moduleName changes (sidebar navigation)', () => {
    it('updates currentModule when the route param changes on the same route', async () => {
      const wrapper = mountList()
      expect(wrapper.vm.$.setupState.currentModule).toBe('request')

      // Sidebar navigation Request Model → Problem Model: same route, param only.
      mockRoute.params.moduleName = 'problem'
      await wrapper.vm.$nextTick()

      expect(wrapper.vm.$.setupState.currentModule).toBe('problem')
    })

    it('refreshes the list in place exactly once on a module change (no remount / no double fetch)', async () => {
      const wrapper = mountList()
      mockCrudRefresh.mockClear()

      mockRoute.params.moduleName = 'problem'
      await wrapper.vm.$nextTick()

      expect(mockCrudRefresh).toHaveBeenCalledTimes(1)
    })

    it('does not refresh on mount (initial fetch is the list component’s own)', () => {
      mockCrudRefresh.mockClear()
      mountList()
      expect(mockCrudRefresh).not.toHaveBeenCalled()
    })

    it('ignores route param changes in embedded mode (parentModule set)', async () => {
      const wrapper = mountList({ parentModule: 'service_catalog' })
      mockRoute.params.moduleName = 'problem'
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.$.setupState.currentModule).toBe('service_catalog')
    })
  })
})
