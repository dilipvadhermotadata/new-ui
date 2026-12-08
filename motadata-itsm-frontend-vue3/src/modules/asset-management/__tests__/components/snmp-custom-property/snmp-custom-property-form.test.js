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
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({ availableModules: { value: ['asset', 'cmdb'] } })),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: vi.fn(() => ({ isRtl: { value: false } })),
}))
vi.mock('@/modules/asset/helpers/asset-type', () => ({ getAssetTypeSystemName: { snmp_devices: 'snmp_devices' } }))
vi.mock('@constants', () => ({ default: { ASSET: 'asset', CMDB: 'cmdb' } }))

import SnmpCustomPropertyForm from '@/modules/asset-management/components/snmp-custom-property/snmp-custom-property-form.vue'

describe('SnmpCustomPropertyForm', () => {
  const formData = { name: '', systemOid: '', assetTypeId: null, ciTypeId: null, manufacturerId: null, description: '' }

  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(SnmpCustomPropertyForm, {
      props: { formData },
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('hasAssetModule is true when asset in availableModules', () => {
    expect(wrapper.vm.hasAssetModule).toBe(true)
  })

  it('hasCmdbModule is true when cmdb in availableModules', () => {
    expect(wrapper.vm.hasCmdbModule).toBe(true)
  })

  it('manufacturerRenderCount starts at 1', () => {
    expect(wrapper.vm.manufacturerRenderCount).toBe(1)
  })

  it('renders ManufacturerPicker', () => {
    expect(wrapper.findComponent({ name: 'ManufacturerPicker' }).exists()).toBe(true)
  })
})
