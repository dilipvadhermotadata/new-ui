import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

const mockRoute = { params: {}, query: {}, meta: {}, fullPath: '/workflow' }
const mockState = { allowedModules: ['admin.automation'] }
const mockRouterReplace = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: mockRouterReplace }),
  useRoute: () => mockRoute,
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    setCurrentModule: vi.fn(),
  }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    myAllowedModules: { value: mockState.allowedModules },
  }),
}))
vi.mock('@/modules/advanced-workflow/config', () => ({
  default: { moduleName: 'advanced-workflow' },
}))

import WorkflowModule from '../views/main.vue'

function createWrapper() {
  return shallowMount(WorkflowModule, {
    global: {
      stubs: {
        FlotoModule: { template: '<div class="floto-module"><slot /></div>' },
        RouterView: { template: '<div class="router-view" />' },
      },
      mocks: {
        $route: mockRoute,
      },
    },
  })
}

describe('WorkflowModule (views/main)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockState.allowedModules = ['admin.automation']
    mockRoute.params = {}
    mockRoute.query = {}
  })
  afterEach(() => vi.restoreAllMocks())

  it('renders the component', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('has the correct component name', () => {
    const name = WorkflowModule.name || WorkflowModule.__name
    expect(name).toBe('WorkflowModule')
  })

  it('renders FlotoModule wrapper', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.floto-module').exists()).toBe(true)
  })

  it('shows content when user has permission', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.router-view').exists()).toBe(true)
  })

  it('renders HTML content', () => {
    const wrapper = createWrapper()
    expect(wrapper.html()).toBeTruthy()
  })

  // ── permission gate: parentId branch (TFS-44027) ────────────
  // parentId travels in the query, not params: the edit path has no :parentId segment,
  // so vue-router 4 discards it from params.
  it('redirects to 404 when admin.automation is missing and no parentId', () => {
    mockState.allowedModules = []
    createWrapper()
    expect(mockRouterReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('redirects to 404 when admin.service_catalog is missing and parentId is present', () => {
    mockState.allowedModules = ['admin.automation']
    mockRoute.query = { parentId: 42 }
    createWrapper()
    expect(mockRouterReplace).toHaveBeenCalledWith({ name: '404' })
  })

  // THE BUG: a Manage-Service-Catalog-only technician was bounced to 404 when editing a
  // service-catalog workflow, because parentId never survived the trip and the guard fell
  // through to its admin.automation branch.
  it('grants access to a Manage-Service-Catalog-only technician when parentId is present', () => {
    mockState.allowedModules = ['admin.service_catalog']
    mockRoute.query = { parentId: 42 }
    const wrapper = createWrapper()
    expect(mockRouterReplace).not.toHaveBeenCalled()
    expect(wrapper.find('.router-view').exists()).toBe(true)
  })
})
