import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { ref } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'

const mockReplace = vi.fn()
const mockFetchBusinessServices = vi.fn()
let routeLeaveCallback = null

vi.mock('vue-router', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    useRouter: () => ({ replace: mockReplace }),
    onBeforeRouteLeave: vi.fn((cb) => {
      routeLeaveCallback = cb
    }),
  }
})

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({})),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: vi.fn(),
}))

vi.mock('@/state/business-service/helpers', () => ({
  useBusinessServiceMethods: vi.fn(() => ({
    fetchBusinessServices: mockFetchBusinessServices,
  })),
}))

import Main from '../../views/main.vue'
import { usePreferenceComputed } from '@/state/preference/helpers'

const buildRouter = () =>
  createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { template: '<div />' } }],
  })

const ALL_MODULES = ['admin', 'admin.organization', 'admin.organization.business_service']

const mountMain = (modules = ALL_MODULES) => {
  usePreferenceComputed.mockReturnValueOnce({
    myAllowedModules: ref(modules),
  })
  return shallowMount(Main, {
    global: { plugins: [buildRouter()] },
  })
}

describe('BusinessServiceModule (views/main.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    routeLeaveCallback = null
    setActivePinia(createPinia())
  })

  describe('permission checks (run synchronously on setup)', () => {
    it('redirects to 404 when admin.organization is not in allowed modules', () => {
      mountMain(['admin', 'admin.organization.business_service'])
      expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
    })

    it('redirects to 404 when admin.organization.business_service is not in allowed modules', () => {
      mountMain(['admin', 'admin.organization'])
      expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
    })

    it('redirects to 404 when admin is not in allowed modules', () => {
      mountMain(['admin.organization', 'admin.organization.business_service'])
      expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
    })

    it('redirects to 404 when allowed modules list is empty', () => {
      mountMain([])
      expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
    })

    it('does NOT redirect when all three required modules are present', () => {
      mountMain(ALL_MODULES)
      expect(mockReplace).not.toHaveBeenCalled()
    })

    it('does NOT redirect with extra modules present alongside required ones', () => {
      mountMain([...ALL_MODULES, 'admin.user_management', 'admin.asset'])
      expect(mockReplace).not.toHaveBeenCalled()
    })
  })

  describe('conditional RouterView rendering', () => {
    it('renders RouterView when all required modules are present', () => {
      const wrapper = mountMain(ALL_MODULES)
      expect(wrapper.find('.stub-RouterView').exists()).toBe(true)
    })

    it('does NOT render RouterView when permission is denied', () => {
      const wrapper = mountMain([])
      expect(wrapper.find('.stub-RouterView').exists()).toBe(false)
    })
  })

  describe('onBeforeRouteLeave guard', () => {
    beforeEach(() => {
      mountMain(ALL_MODULES)
    })

    it('registers a route leave guard', () => {
      expect(routeLeaveCallback).toBeInstanceOf(Function)
    })

    it('calls fetchBusinessServices when leaving a business-service route', () => {
      const next = vi.fn()
      routeLeaveCallback({ name: 'request-list' }, { name: 'business-service' }, next)
      expect(mockFetchBusinessServices).toHaveBeenCalled()
    })

    it('calls fetchBusinessServices when from.name contains business-service as substring', () => {
      const next = vi.fn()
      routeLeaveCallback({ name: 'request-list' }, { name: 'business-service-list' }, next)
      expect(mockFetchBusinessServices).toHaveBeenCalled()
    })

    it('always calls next() to continue navigation', () => {
      const next = vi.fn()
      routeLeaveCallback({ name: 'request-list' }, { name: 'business-service' }, next)
      expect(next).toHaveBeenCalled()
    })

    it('does NOT call fetchBusinessServices when leaving a non-business-service route', () => {
      const next = vi.fn()
      routeLeaveCallback({ name: 'business-service' }, { name: 'request-list' }, next)
      expect(mockFetchBusinessServices).not.toHaveBeenCalled()
      expect(next).toHaveBeenCalled()
    })

    it('does NOT call fetchBusinessServices when from.name is null', () => {
      const next = vi.fn()
      routeLeaveCallback({ name: 'business-service' }, { name: null }, next)
      expect(mockFetchBusinessServices).not.toHaveBeenCalled()
      expect(next).toHaveBeenCalled()
    })

    it('does NOT call fetchBusinessServices when from.name is undefined', () => {
      const next = vi.fn()
      routeLeaveCallback({ name: 'asset-list' }, { name: undefined }, next)
      expect(mockFetchBusinessServices).not.toHaveBeenCalled()
    })
  })
})
