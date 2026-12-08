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
vi.mock('./geolocation-preference.vue', () => ({ default: { template: '<div />', name: 'GeolocationPreference' } }), { virtual: true })
vi.mock('./geolocation-history-preference.vue', () => ({ default: { template: '<div />', name: 'GeolocationHistoryPreference' } }), { virtual: true })

import Geolocation from '../../../views/geolocation/geolocation.vue'

describe('Geolocation view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(Geolocation, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('activeTabKey starts as geolocation_preference', () => {
    const wrapper = shallowMount(Geolocation, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.activeTabKey).toBe('geolocation_preference')
  })

  it('activeTabKey can be changed', () => {
    const wrapper = shallowMount(Geolocation, {
      global: { plugins: [createPinia()] },
    })
    wrapper.vm.activeTabKey = 'geolocation_history_preference'
    expect(wrapper.vm.activeTabKey).toBe('geolocation_history_preference')
  })
})
