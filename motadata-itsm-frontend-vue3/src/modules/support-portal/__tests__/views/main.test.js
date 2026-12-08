import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'

const mockReplace = vi.fn()
const mockPush = vi.fn()
const mockBack = vi.fn()

let mockRouteName = 'support-portal'

vi.mock('vue-router', () => ({
  useRouter: () => ({
    replace: mockReplace,
    push: mockPush,
    back: mockBack,
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: mockRouteName }),
  onBeforeRouteLeave: vi.fn(),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    setCurrentModule: vi.fn(),
  }),
}))

let mockLoggedIn = true
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    loggedIn: { value: mockLoggedIn },
  }),
}))

vi.mock('@/state/branding/helpers', () => ({
  useBrandingComputed: () => ({
    branding: { customerPortalTitle: 'Test Portal' },
  }),
}))

let mockAvailableModules = ['request', 'service_catalog', 'asset', 'cmdb', 'project']
let mockHasProjectRequesterLicense = true
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: { value: mockAvailableModules },
    hasProjectRequesterLicense: { value: mockHasProjectRequesterLicense },
  }),
}))

let mockAllowKB = true
let mockAllowApprovals = true
let mockAllowServiceRequest = true
let mockAllowGuestService = true
vi.mock('@/state/support-portal-config/helpers', () => ({
  useSupportPortalConfigComputed: () => ({
    allowRequesterToAccessKB: { value: mockAllowKB },
    allowRequesterToAccessMyApprovals: { value: mockAllowApprovals },
    allowRequesterToAccessServiceRequest: { value: mockAllowServiceRequest },
    allowGuestToRequestForService: { value: mockAllowGuestService },
    allowReqToAccessMyChanges: { value: true },
  }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    myAllowedModules: { value: [] },
  }),
}))

vi.mock('@/constants', () => ({
  default: {
    SERVICE_CATALOG: 'service_catalog',
    ASSET: 'asset',
    CMDB: 'cmdb',
    PROJECT: 'project',
  },
}))

import MainView from '../../views/main.vue'

describe('MainView (SupportPortalModule)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
    mockLoggedIn = true
    mockAvailableModules = ['request', 'service_catalog', 'asset', 'cmdb', 'project']
    mockHasProjectRequesterLicense = true
    mockAllowKB = true
    mockAllowApprovals = true
    mockAllowServiceRequest = true
    mockAllowGuestService = true
    mockRouteName = 'support-portal'
  })

  const mountComponent = (options = {}) => {
    return shallowMount(MainView, {
      global: {
        plugins: [createPinia()],
        mocks: {
          $route: {
            fullPath: '/support-portal',
            params: {},
            query: {},
            meta: {},
            name: mockRouteName,
          },
        },
        stubs: {
          FlotoModule: { template: '<div><slot /></div>' },
          RouterView: { template: '<div />' },
        },
      },
      ...options,
    })
  }

  it('renders component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(MainView.name || MainView.__name).toBe('SupportPortalModule')
  })

  describe('checkRouteAccess', () => {
    it('blocks KB access when not allowed', () => {
      mockAllowKB = false
      const wrapper = mountComponent()
      const result = wrapper.vm.checkRouteAccess({ name: 'support-portal.all-articles' })
      expect(result).toBe(false)
    })

    it('allows KB access when permitted', () => {
      mockAllowKB = true
      const wrapper = mountComponent()
      const result = wrapper.vm.checkRouteAccess({ name: 'support-portal.all-articles' })
      expect(result).toBe(true)
    })

    it('blocks approvals when not allowed', () => {
      mockAllowApprovals = false
      const wrapper = mountComponent()
      const result = wrapper.vm.checkRouteAccess({ name: 'support-portal.my-approvals' })
      expect(result).toBe(false)
    })

    it('blocks service routes for logged-in user when not allowed', () => {
      mockLoggedIn = true
      mockAllowServiceRequest = false
      const wrapper = mountComponent()
      const result = wrapper.vm.checkRouteAccess({ name: 'support-portal.service-list' })
      expect(result).toBe(false)
    })

    it('blocks service routes for guest when not allowed', () => {
      mockLoggedIn = false
      mockAllowGuestService = false
      const wrapper = mountComponent()
      const result = wrapper.vm.checkRouteAccess({ name: 'support-portal.request-service' })
      expect(result).toBe(false)
    })

    it('blocks service routes when no SERVICE_CATALOG license', () => {
      mockAvailableModules = ['request']
      const wrapper = mountComponent()
      const result = wrapper.vm.checkRouteAccess({ name: 'support-portal.service-list' })
      expect(result).toBe(false)
    })

    it('blocks asset routes when no ASSET license', () => {
      mockAvailableModules = ['request']
      const wrapper = mountComponent()
      const result = wrapper.vm.checkRouteAccess({ name: 'support-portal.my-assets' })
      expect(result).toBe(false)
    })

    it('blocks ci routes when no CMDB license', () => {
      mockAvailableModules = ['request']
      const wrapper = mountComponent()
      const result = wrapper.vm.checkRouteAccess({ name: 'support-portal.my-ci' })
      expect(result).toBe(false)
    })

    it('blocks project routes when no PROJECT license', () => {
      mockAvailableModules = ['request']
      const wrapper = mountComponent()
      const result = wrapper.vm.checkRouteAccess({ name: 'support-portal.project' })
      expect(result).toBe(false)
    })

    it('blocks project routes when no requester license', () => {
      mockHasProjectRequesterLicense = false
      const wrapper = mountComponent()
      const result = wrapper.vm.checkRouteAccess({ name: 'support-portal.project' })
      expect(result).toBe(false)
    })

    it('allows project routes when both licenses present', () => {
      const wrapper = mountComponent()
      const result = wrapper.vm.checkRouteAccess({ name: 'support-portal.project' })
      expect(result).toBe(true)
    })

    it('returns true for routes without restrictions', () => {
      const wrapper = mountComponent()
      const result = wrapper.vm.checkRouteAccess({ name: 'support-portal' })
      expect(result).toBe(true)
    })

    it('blocks assets route (not my-assets) when no ASSET license with 404', () => {
      mockAvailableModules = ['request']
      const wrapper = mountComponent()
      const result = wrapper.vm.checkRouteAccess({ name: 'support-portal.assets' })
      expect(result).toBe(false)
      expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
    })

    it('allows assets route when ASSET license is present', () => {
      mockAvailableModules = ['request', 'asset']
      const wrapper = mountComponent()
      const result = wrapper.vm.checkRouteAccess({ name: 'support-portal.assets' })
      expect(result).toBe(true)
    })

    it('blocks service-list for logged-in when service request not allowed (redirect to 404)', () => {
      mockLoggedIn = true
      mockAllowServiceRequest = false
      const wrapper = mountComponent()
      const result = wrapper.vm.checkRouteAccess({ name: 'support-portal.request-service' })
      expect(result).toBe(false)
      expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
    })

    it('blocks service-list for guest when guest service not allowed', () => {
      mockLoggedIn = false
      mockAllowGuestService = false
      const wrapper = mountComponent()
      const result = wrapper.vm.checkRouteAccess({ name: 'support-portal.service-list' })
      expect(result).toBe(false)
      expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
    })

    it('redirects to upgrade-plan when no SERVICE_CATALOG license for request-service', () => {
      mockAvailableModules = ['request']
      const wrapper = mountComponent()
      const result = wrapper.vm.checkRouteAccess({ name: 'support-portal.request-service' })
      expect(result).toBe(false)
      expect(mockReplace).toHaveBeenCalledWith({ name: 'upgrade-plan' })
    })

    it('redirects to upgrade-plan when no CMDB license for my-ci', () => {
      mockAvailableModules = ['request']
      const wrapper = mountComponent()
      const result = wrapper.vm.checkRouteAccess({ name: 'support-portal.my-ci' })
      expect(result).toBe(false)
      expect(mockReplace).toHaveBeenCalledWith({ name: 'upgrade-plan' })
    })

    it('redirects to upgrade-plan when no ASSET license for my-assets', () => {
      mockAvailableModules = ['request']
      const wrapper = mountComponent()
      const result = wrapper.vm.checkRouteAccess({ name: 'support-portal.my-assets' })
      expect(result).toBe(false)
      expect(mockReplace).toHaveBeenCalledWith({ name: 'upgrade-plan' })
    })
  })

  describe('computed: page title', () => {
    it('uses branding customerPortalTitle', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.page.title).toBe('Test Portal')
    })
  })
})
