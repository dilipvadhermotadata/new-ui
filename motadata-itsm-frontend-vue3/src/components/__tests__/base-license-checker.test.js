import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'

let mockIsTrialExpired = ref(false)
let mockIsLicenseExpired = ref(false)
const mockFetchLicense = vi.fn().mockResolvedValue({})
const mockUpdateLicense = vi.fn()

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: vi.fn((k) => k),
    tc: vi.fn((k) => k),
  }),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    license: { value: {} },
    isTrialExpired: mockIsTrialExpired,
    isLicenseExpired: mockIsLicenseExpired,
  }),
  useLicenseMethods: () => ({
    fetchLicense: mockFetchLicense,
    updateLicense: mockUpdateLicense,
  }),
}))

import FlotoLicenseChecker from '../_base-license-checker.vue'

describe('FlotoLicenseChecker', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    mockIsTrialExpired.value = false
    mockIsLicenseExpired.value = false
    mockFetchLicense.mockClear()
    mockUpdateLicense.mockClear()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const mountComponent = (options = {}) => {
    return shallowMount(FlotoLicenseChecker, {
      slots: {
        default: '<div class="slot-content">App Content</div>',
      },
      ...options,
    })
  }

  it('renders without errors', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders slot when license not expired', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.find('.slot-content').exists()).toBe(true)
  })

  it('shows expired message when trial expired', async () => {
    mockIsTrialExpired.value = true
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.find('.text-secondary-red').exists()).toBe(true)
    expect(wrapper.find('.slot-content').exists()).toBe(false)
  })

  it('shows expired message when license expired', async () => {
    mockIsLicenseExpired.value = true
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.find('.text-secondary-red').exists()).toBe(true)
    expect(wrapper.find('.slot-content').exists()).toBe(false)
  })

  it('calls fetchLicense on mount', async () => {
    mountComponent()
    await flushPromises()
    expect(mockFetchLicense).toHaveBeenCalledTimes(1)
  })
})
