import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

const {
  mockReplace,
  mockOnBeforeRouteLeave,
  mockFetchReleaseRiskTypes,
  mockFetchReleaseReasonTypes,
  mockFetchReleaseTypes,
} = vi.hoisted(() => ({
  mockReplace: vi.fn(),
  mockOnBeforeRouteLeave: vi.fn(),
  mockFetchReleaseRiskTypes: vi.fn(),
  mockFetchReleaseReasonTypes: vi.fn(),
  mockFetchReleaseTypes: vi.fn(),
}))

vi.mock('vue-router', () => ({
  useRouter: vi.fn(() => ({ replace: mockReplace })),
  useRoute: vi.fn(() => ({ fullPath: '/admin/release-management' })),
  onBeforeRouteLeave: mockOnBeforeRouteLeave,
  RouterView: { name: 'RouterView', template: '<div />' },
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: vi.fn(() => ({
    myAllowedModules: { value: ['admin.release_management'] },
  })),
}))

vi.mock('@/state/release-risk-type/helpers', () => ({
  useReleaseRiskTypeMethods: vi.fn(() => ({ fetchReleaseRiskTypes: mockFetchReleaseRiskTypes })),
}))

vi.mock('@/state/release-reason-type/helpers', () => ({
  useReleaseReasonTypeMethods: vi.fn(() => ({
    fetchReleaseReasonTypes: mockFetchReleaseReasonTypes,
  })),
}))

vi.mock('@/state/release-type/helpers', () => ({
  useReleaseTypeMethods: vi.fn(() => ({ fetchReleaseTypes: mockFetchReleaseTypes })),
}))

import Main from '../main.vue'
import { usePreferenceComputed } from '@/state/preference/helpers'

describe('views/main.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  const mountMain = (allowedModules = ['admin.release_management']) => {
    usePreferenceComputed.mockReturnValue({
      myAllowedModules: { value: allowedModules },
    })
    return shallowMount(Main, {
      global: {
        mocks: { $route: { fullPath: '/admin/release-management' } },
        stubs: {
          RouterView: true,
          FlotoModule: { name: 'FlotoModule', template: '<div><slot /></div>' },
        },
      },
    })
  }

  it('renders RouterView when user has admin.release_management permission', () => {
    const wrapper = mountMain(['admin.release_management'])
    expect(wrapper.findComponent({ name: 'RouterView' }).exists()).toBe(true)
  })

  it('redirects to 404 when user lacks admin.release_management permission', () => {
    mountMain([])
    expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('does not render RouterView when permission is missing', () => {
    const wrapper = mountMain([])
    expect(wrapper.findComponent({ name: 'RouterView' }).exists()).toBe(false)
  })

  describe('onBeforeRouteLeave', () => {
    it('calls fetchReleaseRiskTypes when leaving a risk-type route', () => {
      mountMain()
      const cb = mockOnBeforeRouteLeave.mock.calls[0][0]
      const next = vi.fn()
      cb({}, { name: 'admin.release-management.risk-type' }, next)
      expect(mockFetchReleaseRiskTypes).toHaveBeenCalled()
      expect(next).toHaveBeenCalled()
    })

    it('calls fetchReleaseReasonTypes when leaving a reason-type route', () => {
      mountMain()
      const cb = mockOnBeforeRouteLeave.mock.calls[0][0]
      const next = vi.fn()
      cb({}, { name: 'admin.release-management.reason-type' }, next)
      expect(mockFetchReleaseReasonTypes).toHaveBeenCalled()
      expect(next).toHaveBeenCalled()
    })

    it('calls fetchReleaseTypes when leaving a release-type route', () => {
      mountMain()
      const cb = mockOnBeforeRouteLeave.mock.calls[0][0]
      const next = vi.fn()
      cb({}, { name: 'admin.release-management.release-type' }, next)
      expect(mockFetchReleaseTypes).toHaveBeenCalled()
      expect(next).toHaveBeenCalled()
    })

    it('calls next without fetching when leaving an unrelated route', () => {
      mountMain()
      const cb = mockOnBeforeRouteLeave.mock.calls[0][0]
      const next = vi.fn()
      cb({}, { name: 'some.other.route' }, next)
      expect(mockFetchReleaseRiskTypes).not.toHaveBeenCalled()
      expect(mockFetchReleaseReasonTypes).not.toHaveBeenCalled()
      expect(mockFetchReleaseTypes).not.toHaveBeenCalled()
      expect(next).toHaveBeenCalled()
    })

    it('does not throw when from.name is null', () => {
      mountMain()
      const cb = mockOnBeforeRouteLeave.mock.calls[0][0]
      const next = vi.fn()
      expect(() => cb({}, { name: null }, next)).not.toThrow()
      expect(next).toHaveBeenCalled()
    })
  })
})
