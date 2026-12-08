import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: { id: '1' }, query: {}, meta: {}, name: 'test-route' }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'wake-on-lan' })) })),
}))
vi.mock('../../api/wake-on-lan-api.js', () => ({
  updateWOLSchedulerApi: vi.fn(() => Promise.resolve()),
  getWOLSchedulerApi: vi.fn(() => Promise.resolve({ id: 1, name: 'Test WOL', flotoSchedule: {} })),
}), { virtual: true })
vi.mock('../../components/wake-on-lan/wake-on-lan-scheduler-form.vue', () => ({ default: { template: '<div />', name: 'WakeOnLanSchedulerForm' } }), { virtual: true })

import EditWOLScheduler from '../../../views/wake-on-lan/wake-on-lan-scheduler-edit.vue'

describe('EditWOLScheduler view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(EditWOLScheduler, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('loading starts as true', () => {
    const wrapper = shallowMount(EditWOLScheduler, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.loading).toBe(true)
  })

  it('processing starts as false', () => {
    const wrapper = shallowMount(EditWOLScheduler, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.processing).toBe(false)
  })

  it('defaultScheduler starts as empty object', () => {
    const wrapper = shallowMount(EditWOLScheduler, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.defaultScheduler).toEqual({})
  })
})
