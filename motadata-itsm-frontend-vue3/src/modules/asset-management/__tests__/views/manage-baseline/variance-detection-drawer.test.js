import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: 'test-route' }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('@/components/schedule/daily-input.vue', () => ({ default: { template: '<div />', name: 'DailyInput' } }))
vi.mock('@/components/schedule/weekly-input.vue', () => ({ default: { template: '<div />', name: 'WeeklyInput' } }))
vi.mock('@/components/schedule/monthly-input.vue', () => ({ default: { template: '<div />', name: 'MonthlyInput' } }))
vi.mock('@/components/schedule/once-input.vue', () => ({ default: { template: '<div />', name: 'OnceInput' } }))
vi.mock('../../api/manage-baseline-api', () => ({
  getScheduleApi: vi.fn(() => Promise.resolve({})),
  createScheduleApi: vi.fn(() => Promise.resolve({})),
}), { virtual: true })

import VarianceDetectionDrawer from '../../../views/manage-baseline/variance-detection-drawer.vue'

describe('VarianceDetectionDrawer view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(VarianceDetectionDrawer, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('isDrawerOpen starts as false', () => {
    const wrapper = shallowMount(VarianceDetectionDrawer, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('editing starts as false', () => {
    const wrapper = shallowMount(VarianceDetectionDrawer, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.editing).toBe(false)
  })

  it('scheduleFrequencyOptions has 4 options', () => {
    const wrapper = shallowMount(VarianceDetectionDrawer, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.scheduleFrequencyOptions).toHaveLength(4)
  })

  it('cancelAction resets state', () => {
    const wrapper = shallowMount(VarianceDetectionDrawer, {
      global: { plugins: [createPinia()] },
    })
    wrapper.vm.isDrawerOpen = true
    wrapper.vm.editing = true
    wrapper.vm.cancelAction()
    expect(wrapper.vm.isDrawerOpen).toBe(false)
    expect(wrapper.vm.editing).toBe(false)
  })
})
