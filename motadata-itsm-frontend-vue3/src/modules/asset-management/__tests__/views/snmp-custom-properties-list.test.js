import { describe, it, expect, vi, beforeEach } from 'vitest'
vi.mock('@/composables/usePersistedSearch', () => ({
  usePersistedSearch: vi.fn(() => ({ type: 'FlatQualificationRest', quals: [] })),
}))
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { usePersistedSearch } from '@/composables/usePersistedSearch'
import { getSnmpPropertyDeviceApi } from '../../api/snmp-property-device-api'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: 'test-route' }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({ availableModules: { value: ['asset', 'cmdb'] } })),
}))
vi.mock('@/state/asset-type/helpers', () => ({
  useAssetTypeMethods: vi.fn(() => ({ fetchAssetTypes: vi.fn() })),
}))
vi.mock('@/state/ci-type/helpers', () => ({
  useCiTypeMethods: vi.fn(() => ({ fetchCiTypes: vi.fn() })),
}))
vi.mock('@constants', () => ({
  default: {
    ASSET: 'asset',
    CMDB: 'cmdb',
    SNMP_PROPERTY_DEVICE: 'snmp_property_device',
    SNMP_PROPERTY: 'snmp_property',
  },
}))
vi.mock('../../components/snmp-custom-property/snmp-custom-property-form.vue', () => ({
  default: { template: '<div />', name: 'SnmpCustomPropertyForm' },
}))
vi.mock(
  '../../components/snmp-custom-property/snmp-device-properties/snmp-device-properties-drawer.vue',
  () => ({ default: { template: '<div />', name: 'SnmpDevicePropertiesDrawer' } })
)
vi.mock('../../api/snmp-property-device-api', () => ({
  getSnmpPropertyDeviceApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  createSnmpPropertyDeviceApi: vi.fn(() => Promise.resolve({})),
  updateSnmpPropertyDeviceApi: vi.fn(() => Promise.resolve({})),
  deleteSnmpPropertyDeviceApi: vi.fn(() => Promise.resolve()),
}))

import SnmpCustomPropertiesList from '../../views/snmp-custom-properties-list.vue'

describe('SnmpCustomPropertiesList view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(SnmpCustomPropertiesList, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('hasAssetModule is true', () => {
    const wrapper = shallowMount(SnmpCustomPropertiesList, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.hasAssetModule).toBe(true)
  })

  it('hasCmdbModule is true', () => {
    const wrapper = shallowMount(SnmpCustomPropertiesList, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.hasCmdbModule).toBe(true)
  })

  it('tableColumns includes name and systemOid', () => {
    const wrapper = shallowMount(SnmpCustomPropertiesList, {
      global: { plugins: [createPinia()] },
    })
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('systemOid')
  })

  it('currentSelectedItemId starts as null', () => {
    const wrapper = shallowMount(SnmpCustomPropertiesList, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.currentSelectedItemId).toBeNull()
  })
})

describe('search persistence', () => {
  const restored = { quals: [{ key: 'name', value: 'x' }], type: 'FlatQualificationRest' }
  const mountList = (stubs = {}) =>
    shallowMount(SnmpCustomPropertiesList, { global: { plugins: [createPinia()], stubs } })

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    vi.mocked(usePersistedSearch).mockReturnValue({ type: 'FlatQualificationRest', quals: [] })
  })

  it('calls usePersistedSearch with the snmp device module', () => {
    mountList()
    expect(usePersistedSearch).toHaveBeenCalledWith('snmp_property_device')
  })

  it('first fetch uses the restored search', async () => {
    vi.mocked(usePersistedSearch).mockReturnValue(restored)
    await mountList().vm.getSnmpPropertyDevice(25, 0)
    expect(getSnmpPropertyDeviceApi).toHaveBeenCalledWith(
      expect.objectContaining({ quals: restored.quals }),
      25,
      0
    )
  })

  it('enables persistence on the search bar', () => {
    const wrapper = mountList({
      AdminPage: { template: '<div><slot /></div>' },
      FlotoCrudContainer: {
        template:
          '<div><slot name="add-controls" :create="() => {}" :refresh-list="() => {}" /></div>',
      },
    })
    expect(wrapper.findComponent({ name: 'FlotoSearchBar' }).attributes('persist-criteria')).toBe(
      'true'
    )
  })
})
