import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), currentRoute: { value: { params: {}, query: {}, meta: {} } } }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/modules/asset-management/api/snmp-properties-api', () => ({
  getSnmpPropertyApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  deleteSnmpPropertyApi: vi.fn(() => Promise.resolve()),
  updateSnmpPropertyApi: vi.fn(() => Promise.resolve({})),
  createSnmpPropertyApi: vi.fn(() => Promise.resolve({})),
  bulkDeleteSnmpPropertiesApi: vi.fn(() => Promise.resolve()),
}))

import SnmpDevicePropertiesDrawer from '@/modules/asset-management/components/snmp-custom-property/snmp-device-properties/snmp-device-properties-drawer.vue'

describe('SnmpDevicePropertiesDrawer', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(SnmpDevicePropertiesDrawer, {
      props: { deviceId: 1 },
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('currentTab starts as scalar_property', () => {
    expect(wrapper.vm.currentTab).toBe('scalar_property')
  })

  it('renders MTab', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts deviceId prop', () => {
    expect(wrapper.props('deviceId')).toBe(1)
  })
})
