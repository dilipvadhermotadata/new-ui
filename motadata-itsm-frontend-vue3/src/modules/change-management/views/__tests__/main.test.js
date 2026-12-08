import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'

const { routerReplace, leaveCallbacks, fetchRiskTypes, fetchReasonTypes, fetchChangeTypes } =
  vi.hoisted(() => ({
    routerReplace: vi.fn(),
    leaveCallbacks: [],
    fetchRiskTypes: vi.fn(),
    fetchReasonTypes: vi.fn(),
    fetchChangeTypes: vi.fn(),
  }))

vi.mock('vue-router', () => ({
  useRouter: () => ({ replace: routerReplace }),
  onBeforeRouteLeave: (cb) => leaveCallbacks.push(cb),
}))

const allowedModules = ref([])
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: allowedModules }),
}))

vi.mock('@/state/risk-type/helpers', () => ({
  useRiskTypeMethods: () => ({ fetchRiskTypes }),
}))

vi.mock('@/state/reason-type/helpers', () => ({
  useReasonTypeMethods: () => ({ fetchReasonTypes }),
}))

vi.mock('@/state/change-type/helpers', () => ({
  useChangeTypeMethods: () => ({ fetchChangeTypes }),
}))

import MainView from '../main.vue'

const mountMain = () =>
  shallowMount(MainView, {
    global: {
      mocks: { $route: { fullPath: '/admin/change-management/risk-type' } },
      stubs: { RouterView: { name: 'RouterView', template: '<div class="router-view" />' } },
    },
  })

describe('views/main.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    allowedModules.value = ['admin.change_management']
    leaveCallbacks.length = 0
  })

  it('renders the FlotoModule wrapper', () => {
    expect(mountMain().find('.stub-FlotoModule').exists()).toBe(true)
  })

  it('renders RouterView when permission is granted', () => {
    const wrapper = mountMain()
    expect(wrapper.findComponent({ name: 'RouterView' }).exists()).toBe(true)
    expect(routerReplace).not.toHaveBeenCalled()
  })

  it('redirects to 404 when admin.change_management is not in allowedModules', async () => {
    allowedModules.value = ['admin.something_else']
    const wrapper = mountMain()
    await flushPromises()
    expect(routerReplace).toHaveBeenCalledWith({ name: '404' })
    // hasPermission stays false → RouterView not rendered
    expect(wrapper.findComponent({ name: 'RouterView' }).exists()).toBe(false)
  })

  it('registers an onBeforeRouteLeave callback', () => {
    mountMain()
    expect(leaveCallbacks).toHaveLength(1)
    expect(typeof leaveCallbacks[0]).toBe('function')
  })

  it('leaving a risk-type route refetches risk types', () => {
    mountMain()
    const next = vi.fn()
    leaveCallbacks[0](
      { name: 'admin.change-management.something' },
      { name: 'admin.change-management.risk-type' },
      next
    )
    expect(fetchRiskTypes).toHaveBeenCalledTimes(1)
    expect(fetchReasonTypes).not.toHaveBeenCalled()
    expect(fetchChangeTypes).not.toHaveBeenCalled()
    expect(next).toHaveBeenCalledTimes(1)
  })

  it('leaving a reason-type route refetches reason types', () => {
    mountMain()
    const next = vi.fn()
    leaveCallbacks[0]({}, { name: 'admin.change-management.reason-type' }, next)
    expect(fetchReasonTypes).toHaveBeenCalledTimes(1)
    expect(fetchRiskTypes).not.toHaveBeenCalled()
    expect(fetchChangeTypes).not.toHaveBeenCalled()
    expect(next).toHaveBeenCalled()
  })

  it('leaving a change-type route refetches change types', () => {
    mountMain()
    const next = vi.fn()
    leaveCallbacks[0]({}, { name: 'admin.change-management.change-type' }, next)
    expect(fetchChangeTypes).toHaveBeenCalledTimes(1)
    expect(fetchRiskTypes).not.toHaveBeenCalled()
    expect(fetchReasonTypes).not.toHaveBeenCalled()
    expect(next).toHaveBeenCalled()
  })

  it('leaving target-environment does not refetch any of the three managed types', () => {
    mountMain()
    const next = vi.fn()
    leaveCallbacks[0]({}, { name: 'admin.change-management.target-environment' }, next)
    expect(fetchRiskTypes).not.toHaveBeenCalled()
    expect(fetchReasonTypes).not.toHaveBeenCalled()
    expect(fetchChangeTypes).not.toHaveBeenCalled()
    expect(next).toHaveBeenCalled()
  })

  it('handles a from route with no name (e.g. initial nav) without throwing', () => {
    mountMain()
    const next = vi.fn()
    expect(() => leaveCallbacks[0]({}, {}, next)).not.toThrow()
    expect(next).toHaveBeenCalled()
  })
})
