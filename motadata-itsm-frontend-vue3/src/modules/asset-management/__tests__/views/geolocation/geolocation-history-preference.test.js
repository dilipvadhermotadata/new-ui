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
vi.mock('@/components/custom-icon/asset-type-icon.vue', () => ({ default: { template: '<div />', name: 'AssetTypeIcon' } }))
vi.mock('../../api/geolocation-api.js', () => ({
  getGeolocationHistoryPreferencesApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  updateGeolocationHistoryPreferencesApi: vi.fn(() => Promise.resolve({})),
  createGeolocationHistoryPreferencesApi: vi.fn(() => Promise.resolve({})),
  deleteGeolocationHistoryPreferencesApi: vi.fn(() => Promise.resolve()),
}), { virtual: true })
vi.mock('./geolocation-history-preference-form.vue', () => ({ default: { template: '<div />', name: 'GeolocationHistoryPreferenceForm' } }), { virtual: true })

import GeolocationHistoryPreference from '../../../views/geolocation/geolocation-history-preference.vue'

describe('GeolocationHistoryPreference view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(GeolocationHistoryPreference, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('defaultItem has intervalTimeUnit hours', () => {
    const wrapper = shallowMount(GeolocationHistoryPreference, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.defaultItem.intervalTimeUnit).toBe('hours')
  })

  it('tableColumns has expected keys', () => {
    const wrapper = shallowMount(GeolocationHistoryPreference, {
      global: { plugins: [createPinia()] },
    })
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('assetTypeId')
    expect(keys).toContain('loggingPref')
    expect(keys).toContain('actions')
  })
})
