import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'
import { useRoute, useRouter, onBeforeRouteLeave } from 'vue-router'

// Mock vue-router
const mockReplace = vi.fn()
vi.mock('vue-router', () => ({
  useRoute: vi.fn(() => ({ params: {}, query: {}, fullPath: '/reports' })),
  useRouter: vi.fn(() => ({
    push: vi.fn(),
    replace: mockReplace,
    back: vi.fn(),
  })),
  onBeforeRouteLeave: vi.fn(),
}))

// Mock i18n
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k) => k,
    tc: (k) => k,
    __t: (k) => k,
    __tc: (k) => k,
  }),
}))

// Mock constants
vi.mock('@constants', () => ({
  default: {
    REPORT: 'report',
    REQUEST: 'request',
  },
}))

// Mock preference store
const mockMyAllowedModules = ref(['report'])
vi.mock('@state/preference', () => ({
  usePreferenceComputed: vi.fn(() => ({
    myAllowedModules: mockMyAllowedModules,
  })),
}))

// Mock initReportsModule composable
const mockInitReportsModule = vi.fn()
vi.mock('@/modules/reports/composables/useInitReportsModule', () => ({
  useInitReportsModule: vi.fn(() => mockInitReportsModule),
}))

import MainView from '../main.vue'

describe('Reports Main View', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    mockMyAllowedModules.value = ['report']
  })

  const mountComponent = () => {
    return shallowMount(MainView)
  }

  it('renders without errors', () => {
    wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('calls initReportsModule on setup', () => {
    wrapper = mountComponent()
    expect(mockInitReportsModule).toHaveBeenCalled()
  })

  it('registers onBeforeRouteLeave guard', () => {
    wrapper = mountComponent()
    expect(onBeforeRouteLeave).toHaveBeenCalled()
  })

  it('redirects to 404 when REPORT is not in allowed modules', async () => {
    mockMyAllowedModules.value = []
    wrapper = mountComponent()
    await flushPromises()
    expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('does not redirect when REPORT is in allowed modules', async () => {
    mockMyAllowedModules.value = ['report']
    wrapper = mountComponent()
    await flushPromises()
    expect(mockReplace).not.toHaveBeenCalled()
  })
})
