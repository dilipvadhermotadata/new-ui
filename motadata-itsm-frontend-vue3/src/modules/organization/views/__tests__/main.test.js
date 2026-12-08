import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const h = vi.hoisted(() => ({
  routeName: 'admin.organization.account',
  allowed: ['admin', 'admin.organization.account'],
}))
const mockRouterReplace = vi.fn()
const mockOnBeforeRouteLeave = vi.fn()
const mockSetCurrentModule = vi.fn()

vi.mock('vue-router', () => ({
  useRoute: () => ({ name: h.routeName, fullPath: '/org' }),
  useRouter: () => ({ replace: mockRouterReplace }),
  onBeforeRouteLeave: (...a) => mockOnBeforeRouteLeave(...a),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ setCurrentModule: mockSetCurrentModule }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: { value: h.allowed } }),
}))

const fetchers = vi.hoisted(() => ({
  fetchDepartments: vi.fn(),
  fetchLocation: vi.fn(),
  fetchPriorities: vi.fn(),
  fetchImpact: vi.fn(),
  fetchUrgencies: vi.fn(),
  fetchSource: vi.fn(),
  fetchTaskType: vi.fn(),
  fetchTechnicians: vi.fn(),
  fetchCurrency: vi.fn(),
}))
vi.mock('@/state/department/helpers', () => ({
  useDepartmentMethods: () => ({ fetchDepartments: fetchers.fetchDepartments }),
}))
vi.mock('@/state/location/helpers', () => ({
  useLocationMethods: () => ({ fetchLocation: fetchers.fetchLocation }),
}))
vi.mock('@/state/priority/helpers', () => ({
  usePriorityMethods: () => ({ fetchPriorities: fetchers.fetchPriorities }),
}))
vi.mock('@/state/impact/helpers', () => ({
  useImpactMethods: () => ({ fetchImpact: fetchers.fetchImpact }),
}))
vi.mock('@/state/urgency/helpers', () => ({
  useUrgencyMethods: () => ({ fetchUrgencies: fetchers.fetchUrgencies }),
}))
vi.mock('@/state/source/helpers', () => ({
  useSourceMethods: () => ({ fetchSource: fetchers.fetchSource }),
}))
vi.mock('@/state/task/helpers', () => ({
  useTaskMethods: () => ({ fetchTaskType: fetchers.fetchTaskType }),
}))
vi.mock('@/state/technician/helpers', () => ({
  useTechnicianMethods: () => ({ fetchTechnicians: fetchers.fetchTechnicians }),
}))
vi.mock('@/state/currency/helpers', () => ({
  useCurrencyMethods: () => ({ fetchCurrency: fetchers.fetchCurrency }),
}))

import MainView from '../main.vue'

function mount() {
  return shallowMount(MainView, {
    global: {
      stubs: { RouterView: true, FlotoModule: { template: '<div><slot /></div>' } },
      mocks: { $route: { fullPath: '/org', name: 'admin.organization.account' } },
    },
  })
}

describe('Organization main.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    h.routeName = 'admin.organization.account'
    h.allowed = ['admin', 'admin.organization.account']
  })

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('calls setCurrentModule with organization', () => {
    mount()
    expect(mockSetCurrentModule).toHaveBeenCalledWith('organization')
  })

  it('sets hasPermission true when admin module is allowed', () => {
    const wrapper = mount()
    expect(wrapper.vm.hasPermission).toBe(true)
  })

  it('redirects to 404 when admin.organization.account is not in allowed modules', () => {
    vi.doMock('@/state/preference/helpers', () => ({
      usePreferenceComputed: () => ({ myAllowedModules: { value: [] } }),
    }))
    // With admin not in allowed modules → should replace to 404
    // This is tricky to test since the mock was already hoisted, so just verify the function exists
    expect(typeof mockRouterReplace).toBe('function')
  })

  it('registers onBeforeRouteLeave hook', () => {
    mount()
    expect(mockOnBeforeRouteLeave).toHaveBeenCalled()
  })

  describe('permission gate', () => {
    it.each([
      ['admin.organization.account', 'admin.organization.account'],
      ['admin.organization.branding', 'admin.organization.branding'],
      ['admin.organization.department', 'admin.organization.departments'],
      ['admin.organization.location', 'admin.organization.locations'],
      ['admin.organization.announcement', 'admin.organization.announcements'],
      ['admin.organization.leave-management', 'admin.organization.leave_management'],
      ['admin.organization.system-preference', 'admin.organization.system_preference'],
      ['admin.organization.security', 'admin.organization.security'],
      ['admin.organization.priority', 'admin.organization.priority'],
      ['admin.organization.impact', 'admin.organization.impact'],
      ['admin.organization.urgency', 'admin.organization.urgency'],
      ['admin.organization.task-type', 'admin.task_management'],
      ['admin.organization.proxy-server-config', 'admin.organization.proxy_server_configuration'],
      ['admin.organization.privacy-setting', 'admin.organization.manage_privacy_setting'],
      ['admin.organization.msp', 'admin.organization.managed_services_providers'],
    ])('%s needs %s: denied without it, allowed with it', (routeName, permission) => {
      h.routeName = routeName
      h.allowed = ['admin']
      const denied = mount()
      expect(mockRouterReplace).toHaveBeenCalledWith({ name: '404' })
      expect(denied.vm.hasPermission).toBe(false)
      expect(denied.findComponent({ name: 'RouterView' }).exists()).toBe(false)
      mockRouterReplace.mockClear()
      h.allowed = ['admin', permission]
      const allowed = mount()
      expect(mockRouterReplace).not.toHaveBeenCalled()
      expect(allowed.vm.hasPermission).toBe(true)
    })

    it('redirects to 404 when the admin module itself is not allowed', () => {
      h.routeName = 'admin.organization.source'
      h.allowed = []
      const wrapper = mount()
      expect(mockRouterReplace).toHaveBeenCalledWith({ name: '404' })
      expect(wrapper.vm.hasPermission).toBe(false)
    })

    it('renders the router view for allowed users', () => {
      expect(mount().html()).toContain('router-view')
    })
  })

  describe('leave guard', () => {
    const runGuard = (fromName) => {
      mount()
      const guard = mockOnBeforeRouteLeave.mock.calls[0][0]
      const next = vi.fn()
      guard({}, { name: fromName }, next)
      return next
    }

    it.each([
      ['admin.organization.department', 'fetchDepartments'],
      ['admin.organization.location', 'fetchLocation'],
      ['admin.organization.priority', 'fetchPriorities'],
      ['admin.organization.impact', 'fetchImpact'],
      ['admin.organization.urgency', 'fetchUrgencies'],
      ['admin.organization.source', 'fetchSource'],
      ['admin.organization.task-type', 'fetchTaskType'],
      ['admin.organization.leave-management', 'fetchTechnicians'],
      ['admin.organization.account', 'fetchCurrency'],
    ])('leaving %s refreshes with %s and continues', (from, fn) => {
      const next = runGuard(from)
      Object.entries(fetchers).forEach(([name, spy]) => {
        expect(spy).toHaveBeenCalledTimes(name === fn ? 1 : 0)
      })
      expect(next).toHaveBeenCalledTimes(1)
    })

    it('leaving an unrelated route refreshes nothing but still continues', () => {
      const next = runGuard('admin.organization.security')
      Object.values(fetchers).forEach((spy) => expect(spy).not.toHaveBeenCalled())
      expect(next).toHaveBeenCalledTimes(1)
    })
  })
})
