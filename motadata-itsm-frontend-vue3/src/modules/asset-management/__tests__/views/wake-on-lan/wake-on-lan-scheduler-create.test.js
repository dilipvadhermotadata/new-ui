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
vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'wake-on-lan' })) })),
}))
vi.mock('../../api/wake-on-lan-api.js', () => ({
  createWOLSchedulerApi: vi.fn(() => Promise.resolve()),
}), { virtual: true })
vi.mock('../../components/wake-on-lan/wake-on-lan-scheduler-form.vue', () => ({ default: { template: '<div />', name: 'WakeOnLanSchedulerForm' } }), { virtual: true })

import CreateWOLScheduler from '../../../views/wake-on-lan/wake-on-lan-scheduler-create.vue'

describe('CreateWOLScheduler view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(CreateWOLScheduler, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('processing starts as false', () => {
    const wrapper = shallowMount(CreateWOLScheduler, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.processing).toBe(false)
  })

  it('defaultValue has flotoSchedule', () => {
    const wrapper = shallowMount(CreateWOLScheduler, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.defaultValue).toHaveProperty('flotoSchedule')
  })
})
