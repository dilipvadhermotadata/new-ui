import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockRouterReplace = vi.fn()
const mockRouterPush = vi.fn()

// Hoisted so we can mutate route.query per test
const { mockRoute, mockUseRoute } = vi.hoisted(() => {
  const mockRoute = { query: {}, fullPath: '/roles' }
  return {
    mockRoute,
    mockUseRoute: vi.fn(() => mockRoute),
  }
})

vi.mock('vue-router', () => ({
  useRoute: mockUseRoute,
  useRouter: vi.fn(() => ({ replace: mockRouterReplace, push: mockRouterPush })),
}))

vi.mock('@/constants', () => ({
  default: { PROJECT: 'project' },
}))

const mockMyAllowedModules = { value: ['admin.user.users_roles'] }
const mockHasProjectRequesterLicense = { value: true }

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: vi.fn(() => ({ myAllowedModules: mockMyAllowedModules })),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({
    hasProjectRequesterLicense: mockHasProjectRequesterLicense,
  })),
}))

const mockFetchTechnicians = vi.fn()
vi.mock('@/state/technician/helpers', () => ({
  useTechnicianMethods: vi.fn(() => ({ fetchTechnicians: mockFetchTechnicians })),
}))

import MainView from '../main.vue'

describe('RolesModule (main.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockRoute.query = {}
    mockMyAllowedModules.value = ['admin.user.users_roles']
    mockHasProjectRequesterLicense.value = true
  })

  function mountMain() {
    return shallowMount(MainView, {
      global: {
        stubs: {
          FlotoModule: { template: '<div><slot /></div>' },
          RouterView: { template: '<div />' },
        },
      },
    })
  }

  it('renders without errors when user has permission', () => {
    const wrapper = mountMain()
    expect(wrapper.exists()).toBe(true)
  })

  it('sets hasPermission to true when user has admin.user.users_roles module', () => {
    const wrapper = mountMain()
    expect(wrapper.vm.$.setupState.hasPermission).toBe(true)
  })

  it('calls fetchTechnicians on mount', () => {
    mountMain()
    expect(mockFetchTechnicians).toHaveBeenCalledTimes(1)
  })

  it('redirects to 404 when user lacks admin.user.users_roles permission (non-project)', () => {
    mockMyAllowedModules.value = []
    mountMain()
    expect(mockRouterReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('redirects to 404 when moduleName is project but no project requester license', () => {
    mockRoute.query = { moduleName: 'project' }
    mockHasProjectRequesterLicense.value = false
    mountMain()
    expect(mockRouterReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('sets hasPermission true when moduleName is project and license exists', () => {
    mockRoute.query = { moduleName: 'project' }
    mockHasProjectRequesterLicense.value = true
    const wrapper = mountMain()
    expect(wrapper.vm.$.setupState.hasPermission).toBe(true)
  })

  it('redirects to 404 when moduleName is an unsupported value (not project)', () => {
    mockRoute.query = { moduleName: 'incident' }
    mockMyAllowedModules.value = ['admin.user.users_roles']
    mountMain()
    expect(mockRouterReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('does not redirect to 404 when no moduleName and user has permission', () => {
    mockRoute.query = {}
    mountMain()
    expect(mockRouterReplace).not.toHaveBeenCalled()
  })
})
