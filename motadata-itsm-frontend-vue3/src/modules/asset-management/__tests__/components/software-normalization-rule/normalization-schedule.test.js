import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), currentRoute: { value: { params: {}, query: {}, meta: {} } } }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/modules/asset-management/components/software-normalization-rule/../../api/software-normalization-rule-api', () => ({
  getScheduleApi: vi.fn(() => Promise.resolve({})),
  updateScheduleApi: vi.fn(() => Promise.resolve({})),
  toggleScheduleApi: vi.fn(() => Promise.resolve({})),
}))

import NormalizationSchedule from '@/modules/asset-management/components/software-normalization-rule/normalization-schedule.vue'

describe('NormalizationSchedule', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(NormalizationSchedule, {
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('isDrawerOpen starts false', () => {
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('editing starts false', () => {
    expect(wrapper.vm.editing).toBe(false)
  })

  it('scheduleFrequencyOptions has 4 options', () => {
    expect(wrapper.vm.scheduleFrequencyOptions.length).toBe(4)
  })

  it('handleCancel resets and closes drawer', () => {
    wrapper.vm.isDrawerOpen = true
    wrapper.vm.handleCancel()
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })
})
