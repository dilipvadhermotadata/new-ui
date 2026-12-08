import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockReplace = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({ replace: mockReplace }),
  RouterView: { template: '<div />' },
  useRoute: () => ({ fullPath: '/' }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const mockAvailableModules = vi.fn(() => ({ value: [] }))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: mockAvailableModules(),
  }),
}))

import UserSessionsMain from '../main.vue'

describe('UserSessionsModule (main.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const globalOpts = {
    global: {
      mocks: { $route: { fullPath: '/' } },
    },
  }

  it('renders without errors', () => {
    mockAvailableModules.mockReturnValue({ value: ['customDashboard'] })
    const wrapper = shallowMount(UserSessionsMain, globalOpts)
    expect(wrapper.exists()).toBe(true)
  })

  it('redirects to upgrade-plan when customDashboard is NOT in availableModules', () => {
    mockAvailableModules.mockReturnValue({ value: ['incidents', 'problems'] })
    shallowMount(UserSessionsMain, globalOpts)
    expect(mockReplace).toHaveBeenCalledWith({ name: 'upgrade-plan' })
  })

  it('does NOT redirect when customDashboard IS in availableModules', () => {
    mockAvailableModules.mockReturnValue({ value: ['customDashboard', 'incidents'] })
    shallowMount(UserSessionsMain, globalOpts)
    expect(mockReplace).not.toHaveBeenCalled()
  })

  it('redirects when availableModules is empty', () => {
    mockAvailableModules.mockReturnValue({ value: [] })
    shallowMount(UserSessionsMain, globalOpts)
    expect(mockReplace).toHaveBeenCalledWith({ name: 'upgrade-plan' })
  })
})
