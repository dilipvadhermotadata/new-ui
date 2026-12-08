import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

// Mutable mock state — changed per test to exercise different code branches
const mockState = {
  allowedModules: ['admin.users', 'admin.user.users_groups'],
  groupType: 'technician',
}

const mockRouterReplace = vi.fn()
const mockInitUserGroups = vi.fn().mockResolvedValue(undefined)
const { mockOnBeforeRouteLeave } = vi.hoisted(() => ({
  mockOnBeforeRouteLeave: vi.fn(),
}))
const mockFetchRequesterGroups = vi.fn()
const mockFetchUserGroups = vi.fn()
const mockFetchTechnicianGroups = vi.fn()
const mockFetchTechnicians = vi.fn()

vi.mock('vue-router', () => ({
  useRoute: () => ({
    params: { groupType: mockState.groupType },
    fullPath: '/user-groups/technician',
  }),
  useRouter: () => ({ replace: mockRouterReplace }),
  onBeforeRouteLeave: mockOnBeforeRouteLeave,
  RouterView: { name: 'RouterView', template: '<div class="router-view" />' },
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    myAllowedModules: { value: mockState.allowedModules },
  }),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    hasProjectRequesterLicense: { value: false },
  }),
}))

vi.mock('@/state/user-group/helpers', () => ({
  useUserGroupMethods: () => ({
    fetchRequesterGroups: mockFetchRequesterGroups,
    fetchUserGroups: mockFetchUserGroups,
    fetchTechnicianGroups: mockFetchTechnicianGroups,
    initUserGroups: vi.fn(),
    destroyUserGroups: vi.fn(),
  }),
}))

vi.mock('@/state/technician/helpers', () => ({
  useTechnicianMethods: () => ({
    fetchTechnicians: mockFetchTechnicians,
    initTechnicians: vi.fn(),
  }),
}))

vi.mock('../../composables/useInitUserGroups', () => ({
  useInitUserGroups: () => mockInitUserGroups,
}))

import MainView from '../main.vue'

describe('views/main.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockState.allowedModules = ['admin.users', 'admin.user.users_groups']
    mockState.groupType = 'technician'
  })

  it('renders FlotoModule wrapper when permissions are granted', () => {
    const wrapper = shallowMount(MainView)
    expect(wrapper.find('.stub-FlotoModule').exists()).toBe(true)
  })

  it('sets hasPermission to true when admin.users is in allowed modules', () => {
    const wrapper = shallowMount(MainView)
    expect(wrapper.vm.$.setupState.hasPermission).toBe(true)
  })

  it('redirects to 404 when admin.users is missing from allowed modules', () => {
    mockState.allowedModules = ['admin.user.users_groups']
    shallowMount(MainView)
    expect(mockRouterReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('keeps hasPermission false when admin.users is missing', () => {
    mockState.allowedModules = ['admin.user.users_groups']
    const wrapper = shallowMount(MainView)
    expect(wrapper.vm.$.setupState.hasPermission).toBe(false)
  })

  it('redirects to 404 when admin.user.users_groups is missing', () => {
    mockState.allowedModules = ['admin.users']
    shallowMount(MainView)
    expect(mockRouterReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('redirects to 404 when groupType param is neither requester nor technician', () => {
    mockState.groupType = 'invalid'
    shallowMount(MainView)
    expect(mockRouterReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('does NOT redirect when groupType is requester', () => {
    mockState.groupType = 'requester'
    shallowMount(MainView)
    // No 404 redirect should occur for valid module permissions + valid groupType
    const calls = mockRouterReplace.mock.calls.filter(
      (call) => call[0]?.name === '404'
    )
    expect(calls).toHaveLength(0)
  })

  it('calls initUserGroups on mount when hasPermission is true', async () => {
    const wrapper = shallowMount(MainView)
    await wrapper.vm.$nextTick()
    expect(mockInitUserGroups).toHaveBeenCalledOnce()
  })

  it('does not call initUserGroups when permission is denied', async () => {
    mockState.allowedModules = ['admin.user.users_groups'] // admin.users missing
    shallowMount(MainView)
    await vi.waitFor(() => {}, { timeout: 50 }).catch(() => {})
    expect(mockInitUserGroups).not.toHaveBeenCalled()
  })

  it('registers onBeforeRouteLeave hook', () => {
    shallowMount(MainView)
    expect(mockOnBeforeRouteLeave).toHaveBeenCalledWith(expect.any(Function))
  })

  it('onBeforeRouteLeave calls technicianGroups fetch when leaving technician route', () => {
    mockState.groupType = 'technician'
    shallowMount(MainView)

    const leaveHandler = mockOnBeforeRouteLeave.mock.calls[0][0]
    const next = vi.fn()
    leaveHandler(
      { params: {} },
      { params: { groupType: 'technician' } },
      next
    )
    expect(mockFetchTechnicianGroups).toHaveBeenCalled()
    expect(next).toHaveBeenCalled()
  })

  it('onBeforeRouteLeave calls requesterGroups fetch when leaving requester route', () => {
    mockState.groupType = 'requester'
    shallowMount(MainView)

    const leaveHandler = mockOnBeforeRouteLeave.mock.calls[0][0]
    const next = vi.fn()
    leaveHandler(
      { params: {} },
      { params: { groupType: 'requester' } },
      next
    )
    expect(mockFetchRequesterGroups).toHaveBeenCalled()
    expect(next).toHaveBeenCalled()
  })
})
