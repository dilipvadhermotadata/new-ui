import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockAllowedModules = { value: ['admin.request_management'] }
const mockRouterReplace = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({ replace: mockRouterReplace }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    myAllowedModules: mockAllowedModules,
  }),
}))

import MainView from '../main.vue'

const mountMain = () =>
  shallowMount(MainView, {
    global: {
      mocks: { $route: { fullPath: '/response-template' } },
    },
  })

describe('views/main.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockAllowedModules.value = ['admin.request_management']
  })

  // ── Rendering ──────────────────────────────────────────────
  it('renders FlotoModule wrapper', () => {
    const wrapper = mountMain()
    expect(wrapper.find('.stub-FlotoModule').exists()).toBe(true)
  })

  // ── Permission gate ────────────────────────────────────────
  it('sets hasPermission to true when admin.request_management is allowed', () => {
    const wrapper = mountMain()
    expect(wrapper.vm.$.setupState.hasPermission).toBe(true)
  })

  it('does not redirect when admin.request_management is allowed', () => {
    mountMain()
    expect(mockRouterReplace).not.toHaveBeenCalled()
  })

  it('redirects to 404 when admin.request_management is missing', () => {
    mockAllowedModules.value = ['admin.problem_management']
    mountMain()
    expect(mockRouterReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('sets hasPermission to false when permission is missing', () => {
    mockAllowedModules.value = []
    const wrapper = mountMain()
    expect(wrapper.vm.$.setupState.hasPermission).toBe(false)
  })
})
