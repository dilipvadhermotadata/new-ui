import { describe, it, expect, vi, beforeEach } from 'vitest'
vi.mock('@/composables/usePersistedSearch', () => ({
  usePersistedSearch: vi.fn(() => ({ type: 'FlatQualificationRest', quals: [] })),
}))
import { shallowMount } from '@vue/test-utils'
import { slotStub, crudContainerStub } from '@tests/helpers/slot-stub'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __tc: (k) => k }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: () => ({ path: '/' }) }),
}))

const availableModules = vi.hoisted(() => ({ value: ['asset', 'cmdb'] }))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules }),
}))

vi.mock('@/state/asset-type/helpers', () => ({
  useAssetTypeMethods: () => ({ fetchAssetTypes: vi.fn(() => Promise.resolve()) }),
}))

vi.mock('@/state/ci-type/helpers', () => ({
  useCiTypeMethods: () => ({ fetchCiTypes: vi.fn(() => Promise.resolve()) }),
}))

vi.mock('@constants', () => ({
  default: { ASSET: 'asset', CMDB: 'cmdb', SNMP_PROPERTY: 'snmp', SNMP_PROPERTY_DEVICE: 'snmpd' },
}))

vi.mock('../../components/snmp-custom-property/snmp-custom-property-form.vue', () => ({
  default: { name: 'SnmpCustomPropertyForm', template: '<div />' },
}))

vi.mock(
  '../../components/snmp-custom-property/snmp-device-properties/snmp-device-properties-drawer.vue',
  () => ({
    default: { name: 'SnmpDevicePropertiesDrawer', template: '<div />' },
  })
)

vi.mock('../../api/snmp-property-device-api', () => ({
  getSnmpPropertyDeviceApi: vi.fn(() => Promise.resolve([])),
  createSnmpPropertyDeviceApi: vi.fn(() => Promise.resolve()),
  updateSnmpPropertyDeviceApi: vi.fn(() => Promise.resolve()),
  deleteSnmpPropertyDeviceApi: vi.fn(() => Promise.resolve()),
}))

import SnmpCustomPropertiesList from '../snmp-custom-properties-list.vue'
import {
  getSnmpPropertyDeviceApi,
  createSnmpPropertyDeviceApi,
  updateSnmpPropertyDeviceApi,
  deleteSnmpPropertyDeviceApi,
} from '../../api/snmp-property-device-api'

const dummyItem = {
  id: 1,
  name: 'n',
  assetTypeId: 1,
  ciTypeId: 1,
  systemOid: 'oid',
  canDelete: true,
}

let crud
let drawerHide
const mountList = (items = [dummyItem]) => {
  crud = crudContainerStub({ items, editingItem: items[0] })
  drawerHide = vi.fn()
  return shallowMount(SnmpCustomPropertiesList, {
    global: {
      stubs: {
        AdminPage: slotStub('AdminPage'),
        FlotoCrudContainer: crud.stub,
        FlotoDrawer: slotStub('FlotoDrawer', { slotProps: { actions: { hide: drawerHide } } }),
        MTooltip: slotStub('MTooltip'),
      },
    },
  })
}

describe('SnmpCustomPropertiesList', () => {
  beforeEach(() => {
    availableModules.value = ['asset', 'cmdb']
  })

  it('renders type pickers for a device that has both type ids', () => {
    const wrapper = mountList()
    expect(wrapper.find('[data-slot="name"]').text()).toBe('n')
    expect(wrapper.find('[data-slot="systemOid"]').text()).toBe('oid')
    expect(wrapper.find('[data-slot="assetTypeId"]').text()).not.toContain('---')
    expect(wrapper.find('[data-slot="ciTypeId"]').text()).not.toContain('---')
  })

  it('shows a dash when a device has no asset or ci type', () => {
    const wrapper = mountList([{ id: 2, name: 'm', systemOid: 'x' }])
    expect(wrapper.find('[data-slot="assetTypeId"]').text()).toBe('---')
    expect(wrapper.find('[data-slot="ciTypeId"]').text()).toBe('---')
  })

  it('hides the ci type column slot without a cmdb license', () => {
    availableModules.value = ['asset']
    const wrapper = mountList()
    expect(wrapper.vm.$.setupState.tableColumns.map((c) => c.key)).not.toContain('ciTypeId')
    expect(wrapper.find('[data-slot="ciTypeId"]').exists()).toBe(false)
    expect(wrapper.vm.$.setupState.getExcludedSearchParams).toEqual(['ciTypeId'])
  })

  it('excludes the asset type search param with only a cmdb license', () => {
    availableModules.value = ['cmdb']
    const wrapper = mountList()
    expect(wrapper.find('[data-slot="assetTypeId"]').exists()).toBe(false)
    expect(wrapper.vm.$.setupState.getExcludedSearchParams).toEqual(['assetTypeId'])
  })

  it('excludes nothing when neither module is licensed', () => {
    availableModules.value = []
    const wrapper = mountList()
    expect(wrapper.vm.$.setupState.getExcludedSearchParams).toEqual([])
  })

  it('search bar change stores criteria and refreshes the list', async () => {
    const wrapper = mountList()
    await wrapper.findComponent({ name: 'FlotoSearchBar' }).vm.$emit('change', { quals: [1] })
    expect(crud.spies.refreshList).toHaveBeenCalled()
  })

  it('row controls edit, delete and open the properties drawer for that device', async () => {
    const wrapper = mountList()
    await wrapper.find('.small-icon-button').trigger('click')
    expect(crud.spies.edit).toHaveBeenCalledWith(dummyItem)

    wrapper.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
    expect(crud.spies.remove).toHaveBeenCalledWith(dummyItem)

    const addProp = wrapper.findAll('.stub-MButton').find((b) => b.text() === 'add_snmp_property')
    await addProp.trigger('click')
    expect(wrapper.vm.$.setupState.currentSelectedItemId).toBe(1)
    await wrapper.find('#done-btn').trigger('click')
    expect(drawerHide).toHaveBeenCalled()
  })

  it('tableColumns includes assetTypeId and ciTypeId when both available', () => {
    const wrapper = shallowMount(SnmpCustomPropertiesList)
    const keys = wrapper.vm.$.setupState.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('assetTypeId')
    expect(keys).toContain('ciTypeId')
    expect(keys).toContain('systemOid')
    expect(keys).toContain('actions')
  })

  it('hasAssetModule returns true', () => {
    const wrapper = shallowMount(SnmpCustomPropertiesList)
    expect(wrapper.vm.$.setupState.hasAssetModule).toBe(true)
  })

  it('hasCmdbModule returns true', () => {
    const wrapper = shallowMount(SnmpCustomPropertiesList)
    expect(wrapper.vm.$.setupState.hasCmdbModule).toBe(true)
  })

  it('getExcludedSearchParams empty when both modules', () => {
    const wrapper = shallowMount(SnmpCustomPropertiesList)
    expect(wrapper.vm.$.setupState.getExcludedSearchParams).toEqual([])
  })

  it('applyCriteria stores criteria and calls refresh', () => {
    const wrapper = shallowMount(SnmpCustomPropertiesList)
    const refresh = vi.fn()
    wrapper.vm.$.setupState.applyCriteria({ quals: [{ a: 1 }] }, refresh)
    expect(refresh).toHaveBeenCalled()
  })

  it('getSnmpPropertyDevice calls api', async () => {
    const wrapper = shallowMount(SnmpCustomPropertiesList)
    await wrapper.vm.$.setupState.getSnmpPropertyDevice(10, 0)
    expect(getSnmpPropertyDeviceApi).toHaveBeenCalled()
  })

  it('createSnmpPropertyDevice adds enabled true', async () => {
    const wrapper = shallowMount(SnmpCustomPropertiesList)
    await wrapper.vm.$.setupState.createSnmpPropertyDevice({ name: 'a' })
    expect(createSnmpPropertyDeviceApi).toHaveBeenCalledWith(
      expect.objectContaining({ enabled: true, name: 'a' })
    )
  })

  it('updateSnmpPropertyDevice calls api', async () => {
    const wrapper = shallowMount(SnmpCustomPropertiesList)
    await wrapper.vm.$.setupState.updateSnmpPropertyDevice({ id: 1 })
    expect(updateSnmpPropertyDeviceApi).toHaveBeenCalled()
  })

  it('deleteSnmpPropertyDevice calls api with id', async () => {
    const wrapper = shallowMount(SnmpCustomPropertiesList)
    await wrapper.vm.$.setupState.deleteSnmpPropertyDevice({ id: 9 })
    expect(deleteSnmpPropertyDeviceApi).toHaveBeenCalledWith(9)
  })
})
