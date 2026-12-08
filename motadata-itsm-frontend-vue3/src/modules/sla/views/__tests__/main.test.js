import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockState = {
  allowedModules: ['admin.automation', 'admin.service_catalog'],
  availableModules: ['request', 'customSLA'],
  routeQuery: {},
}

const mockRouterReplace = vi.fn()

// parentId travels in the query, not params: the edit path has no :parentId segment,
// so vue-router 4 discards it from params (TFS-44027).
vi.mock('vue-router', () => ({
  useRoute: () => ({ params: {}, query: mockState.routeQuery }),
  useRouter: () => ({ replace: mockRouterReplace, push: vi.fn() }),
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    SERVICE_CATALOG: 'service_catalog',
  },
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

import { shallowMount } from '@vue/test-utils'
import SlaMain from '../../views/main.vue'

function mount(routeQuery = {}) {
  mockState.routeQuery = routeQuery
  return shallowMount(SlaMain, {
    global: {
      stubs: { FlotoModule: { template: '<slot />' } },
      mocks: { $route: { fullPath: '/sla', params: {}, query: routeQuery } },
    },
  })
}

const hasPermission = (wrapper) => wrapper.vm.$.setupState.hasPermission

describe('SlaMain', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockState.allowedModules = ['admin.automation', 'admin.service_catalog']
    mockState.availableModules = ['request', 'customSLA']
    mockState.routeQuery = {}
  })

  it('renders without error', () => {
    expect(mount().exists()).toBe(true)
  })

  it('hasPermission is true when automation module is allowed', () => {
    expect(hasPermission(mount())).toBe(true)
  })

  // ── license gate ───────────────────────────────────────────
  it('redirects to upgrade-plan when request is unlicensed and no parentId', () => {
    mockState.availableModules = []
    mount()
    expect(mockRouterReplace).toHaveBeenCalledWith({ name: 'upgrade-plan' })
  })

  it('skips the upgrade-plan redirect when parentId is present', () => {
    mockState.availableModules = []
    mount({ parentId: 42 })
    expect(mockRouterReplace).not.toHaveBeenCalledWith({ name: 'upgrade-plan' })
  })

  // ── permission gate ────────────────────────────────────────
  it('redirects to 404 when admin.automation is missing and no parentId', () => {
    mockState.allowedModules = ['admin.service_catalog']
    mount()
    expect(mockRouterReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('redirects to 404 when admin.service_catalog is missing and parentId is present', () => {
    mockState.allowedModules = ['admin.automation']
    mount({ parentId: 42 })
    expect(mockRouterReplace).toHaveBeenCalledWith({ name: '404' })
  })

  // THE BUG (TFS-44027): a Manage-Service-Catalog-only technician was bounced to 404 when
  // editing a service-catalog SLA, because parentId never survived the trip and the guard
  // fell through to its admin.automation branch.
  it('grants access to a Manage-Service-Catalog-only technician when parentId is present', () => {
    mockState.allowedModules = ['admin.service_catalog']
    const wrapper = mount({ parentId: 42 })
    expect(mockRouterReplace).not.toHaveBeenCalled()
    expect(hasPermission(wrapper)).toBe(true)
  })

  it('hasPermission is false when the guard redirects', () => {
    mockState.allowedModules = []
    expect(hasPermission(mount())).toBe(false)
  })
})
