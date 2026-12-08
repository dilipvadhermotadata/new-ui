import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockState = {
  allowedModules: ['admin.automation', 'admin.service_catalog'],
  availableModules: ['request'],
  routeQuery: {},
}

const mockRouterReplace = vi.fn()
const mockSetCurrentModule = vi.fn()

// parentId arrives as a query param: the edit path has no :parentId segment, so
// vue-router 4 discards it from params.
vi.mock('vue-router', () => ({
  useRoute: () => ({ params: {}, query: mockState.routeQuery }),
  useRouter: () => ({ replace: mockRouterReplace }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ setCurrentModule: mockSetCurrentModule }),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: { value: mockState.availableModules },
  }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    myAllowedModules: { value: mockState.allowedModules },
  }),
}))

vi.mock('@constants', () => ({
  default: { REQUEST: 'request', SERVICE_CATALOG: 'service_catalog' },
}))

import MainView from '../main.vue'

const mountMain = (routeQuery = {}) => {
  mockState.routeQuery = routeQuery
  return shallowMount(MainView, {
    global: { mocks: { $route: { fullPath: '/scenario', params: {}, query: routeQuery } } },
  })
}

describe('views/main.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockState.allowedModules = ['admin.automation', 'admin.service_catalog']
    mockState.availableModules = ['request']
    mockState.routeQuery = {}
  })

  // ── Rendering ──────────────────────────────────────────────
  it('renders FlotoModule wrapper', () => {
    const wrapper = mountMain()
    expect(wrapper.find('.stub-FlotoModule').exists()).toBe(true)
  })

  // ── setCurrentModule ───────────────────────────────────────
  it('calls modulesStore.setCurrentModule with scenario on mounted', async () => {
    mountMain()
    await vi.waitFor(() => {
      expect(mockSetCurrentModule).toHaveBeenCalledWith('scenario')
    })
  })

  // ── license gate ───────────────────────────────────────────
  it('redirects to upgrade-plan when request not in availableModules and no parentId', () => {
    mockState.availableModules = []
    mountMain()
    expect(mockRouterReplace).toHaveBeenCalledWith({ name: 'upgrade-plan' })
  })

  it('does NOT redirect to upgrade-plan when parentId is present', () => {
    mockState.availableModules = []
    mountMain({ parentId: 5 })
    expect(mockRouterReplace).not.toHaveBeenCalledWith({ name: 'upgrade-plan' })
  })

  // ── permission gate ────────────────────────────────────────
  it('sets hasPermission true when admin.automation allowed and no parentId', () => {
    const wrapper = mountMain()
    expect(wrapper.vm.$.setupState.hasPermission).toBe(true)
  })

  it('redirects to 404 when admin.automation missing and no parentId', () => {
    mockState.allowedModules = ['admin.service_catalog']
    mountMain()
    expect(mockRouterReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('redirects to 404 when admin.service_catalog missing and parentId present', () => {
    mockState.allowedModules = ['admin.automation']
    mountMain({ parentId: 5 })
    expect(mockRouterReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('sets hasPermission true when admin.service_catalog allowed and parentId present', () => {
    mockState.allowedModules = ['admin.service_catalog']
    const wrapper = mountMain({ parentId: 5 })
    expect(wrapper.vm.$.setupState.hasPermission).toBe(true)
  })

  it('sets hasPermission false when redirected to 404', () => {
    mockState.allowedModules = []
    const wrapper = mountMain()
    expect(wrapper.vm.$.setupState.hasPermission).toBe(false)
  })
})
