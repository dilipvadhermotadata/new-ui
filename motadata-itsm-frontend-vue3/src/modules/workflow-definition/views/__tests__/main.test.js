import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

const mockReplace = vi.hoisted(() => vi.fn())
const mockSetCurrentModule = vi.hoisted(() => vi.fn())
const mockAllowedModules = vi.hoisted(() => ({
  value: ['admin.asset_discovery', 'admin.cmdb_discovery'],
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: mockReplace }),
  useRoute: () => ({ params: { moduleName: 'request' }, query: {}, meta: {}, fullPath: '/test' }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: mockAllowedModules }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ setCurrentModule: mockSetCurrentModule }),
}))

import WorkflowModule from '../main.vue'

function createWrapper() {
  return shallowMount(WorkflowModule, {
    global: {
      mocks: {
        $route: { fullPath: '/test' },
      },
      stubs: {
        FlotoModule: { template: '<div class="mock-module"><slot /></div>' },
        RouterView: { template: '<div class="mock-router-view" />' },
      },
    },
  })
}

describe('WorkflowModule (main.vue)', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders the component', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.mock-module').exists()).toBe(true)
  })

  it('has the correct component name', () => {
    expect(WorkflowModule.name || WorkflowModule.__name).toMatch(/WorkflowModule/i)
  })

  it('renders RouterView when user has permission', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.mock-router-view').exists()).toBe(true)
  })
})

describe('WorkflowModule permission gate', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockAllowedModules.value = ['admin.asset_discovery', 'admin.cmdb_discovery']
  })

  it('registers itself as the current module on mount', () => {
    createWrapper()
    expect(mockSetCurrentModule).toHaveBeenCalledWith('workflow-definition')
  })

  it('admits a user holding only asset discovery', () => {
    mockAllowedModules.value = ['admin.asset_discovery']
    const wrapper = createWrapper()
    expect(wrapper.find('.mock-router-view').exists()).toBe(true)
    expect(mockReplace).not.toHaveBeenCalled()
  })

  it('admits a user holding only cmdb discovery', () => {
    mockAllowedModules.value = ['admin.cmdb_discovery']
    const wrapper = createWrapper()
    expect(wrapper.find('.mock-router-view').exists()).toBe(true)
    expect(mockReplace).not.toHaveBeenCalled()
  })

  it('redirects to 404 and renders no route when neither permission is held', () => {
    mockAllowedModules.value = ['admin.something_else']
    const wrapper = createWrapper()
    expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
    expect(wrapper.find('.mock-router-view').exists()).toBe(false)
  })

  it('redirects to 404 when the user has no allowed modules at all', () => {
    mockAllowedModules.value = []
    createWrapper()
    expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
  })
})
