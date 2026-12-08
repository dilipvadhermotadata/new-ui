import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware', id: '1' },
    query: {},
    meta: {},
    name: 'asset',
  }),
}))

vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({
    assetForm: { value: { fields: [] } },
  }),
}))

vi.mock('@/state/form/formStore', () => ({
  useFormStore: () => ({
    isLoading: vi.fn(() => false),
    assetForm: { fields: [] },
  }),
}))

vi.mock('@/state/asset-type/helpers', () => ({
  useAssetTypeComputed: () => ({
    assetTypes: { value: [] },
  }),
}))

vi.mock('@/state/ci-type/helpers', () => ({
  useCiTypeComputed: () => ({
    ciTypes: { value: [] },
  }),
}))

vi.mock('@/state/custom-rules/helpers', () => ({
  useCustomRulesComputed: vi.fn(() => ({})),
}))

vi.mock('@data/recursive', () => ({
  findValuePathWithItems: vi.fn(() => []),
}))

vi.mock('@modules/asset/helpers/asset-custom-fields', () => ({
  customFieldsForAllAssetType: vi.fn(() => []),
  customFieldAttributesTypePrefix: vi.fn(() => 'asset'),
  customFieldAttributesModuleName: vi.fn(() => 'asset'),
}))

vi.mock('../../asset-api', () => ({
  getPropertyGroupApi: vi.fn().mockResolvedValue({ assetPropertyGroupList: [] }),
  searchAssetPropertiesApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  updatePropertyGroupApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('../../components/propery-component-list/propery-component-list-container.vue', () => ({
  default: { name: 'PropertyComponentListContainer', template: '<div />' },
}))

vi.mock('../../components/property/custom-field-tab.vue', () => ({
  default: { name: 'CustomFieldTab', template: '<div />' },
}))

vi.mock('@/constants', () => ({
  default: { ASSET: 'asset', CMDB: 'cmdb' },
}))

vi.mock('lodash/cloneDeep', () => ({
  default: (v) => JSON.parse(JSON.stringify(v)),
}))

import { ref } from 'vue'
import PropertyContainer from '../../components/property/property-container.vue'
import { useAssetCustomFields } from '@modules/asset/composables/useAssetCustomFields'

describe('PropertyContainer', () => {
  const defaultProps = {
    resourceId: 1,
    resource: { id: 1, name: 'Test', assetTypeId: 1, fieldValueDetails: {} },
    assetConfigInfo: { property: [] },
    moduleName: 'asset_hardware',
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(PropertyContainer, {
      props: { ...defaultProps, ...overrides },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    const wrapper = wrap()
    expect(wrapper.vm.$options.name).toBe('PropertyContainer')
  })

  it('renders FlotoContentLoader', () => {
    const wrapper = wrap()
    const loader = wrapper.findComponent({ name: 'FlotoContentLoader' })
    expect(loader.exists()).toBe(true)
  })

  it('accepts required props', () => {
    const wrapper = wrap()
    expect(wrapper.props('resourceId')).toBe(1)
    expect(wrapper.props('moduleName')).toBe('asset_hardware')
  })

  it('defaults disabled to false', () => {
    const wrapper = wrap()
    expect(wrapper.props('disabled')).toBe(false)
  })

  // The Properties tab is gone, so nothing listens for a "tab is blank" verdict.
  it('never reports blank content, CI included', async () => {
    const wrapper = wrap({ moduleName: 'cmdb' })
    await flushPromises()
    expect(wrapper.emitted('property-tab-data-blank')).toBeUndefined()
  })

  it('does not emit refresh before any update', () => {
    const wrapper = wrap()
    expect(wrapper.emitted('refresh')).toBeFalsy()
  })

  it('fetchData calls searchAssetPropertiesApi for non-custom_field type', async () => {
    const { searchAssetPropertiesApi } = await import('../../asset-api')
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    await state.fetchData('disk', [], 10, 0)
    expect(searchAssetPropertiesApi).toHaveBeenCalledWith('asset_hardware', 1, 'disk', 10, 0, [])
  })

  // Custom fields are no longer a property group here (they render in the
  // detail sidebar), so the only skipped fetch is one with no group type.
  it('fetchData returns undefined when no type is given', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.fetchData(undefined, [], 10, 0)).toBeUndefined()
  })

  it('updateData calls updatePropertyGroupApi', async () => {
    const { updatePropertyGroupApi } = await import('../../asset-api')
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    await state.updateData('hardware_property_group', { id: 1, name: 'Updated' })
    expect(updatePropertyGroupApi).toHaveBeenCalledWith(
      'asset_hardware',
      { id: 1, name: 'Updated' },
      undefined
    )
  })

  // No tab list: the asset is re-read, but the Overview hosting these groups
  // is not remounted under the user.
  it('updateData emits a plain refresh on normal save so the asset is re-fetched', async () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    await state.updateData('hardware_property_group', { id: 1, name: 'Updated' })
    const emitted = wrapper.emitted('refresh')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toBeUndefined()
  })

  it('updateData reports the saved group so the Overview summary can follow', async () => {
    const { updatePropertyGroupApi } = await import('../../asset-api')
    updatePropertyGroupApi.mockResolvedValueOnce({ id: 1, memorySize: 64 })
    const wrapper = wrap()
    await wrapper.vm.$.setupState.updateData('computer_property_group', { id: 1 })
    expect(wrapper.emitted('property-group-updated')).toEqual([
      [{ type: 'computer_property_group', data: { id: 1, memorySize: 64 } }],
    ])
  })

  it('updateData emits refresh(["approval"]) when approval is required and not pre-approved', async () => {
    const { useCustomRulesComputed } = await import('@/state/custom-rules/helpers')
    useCustomRulesComputed.mockReturnValueOnce({
      asset_hardwareAskForApproval: { value: true },
    })
    const wrapper = wrap({
      resource: {
        id: 1,
        name: 'Test',
        assetTypeId: 1,
        fieldValueDetails: {},
        checkerApprovalStatus: 'pending',
      },
    })
    const state = wrapper.vm.$.setupState
    await state.updateData('hardware_property_group', { id: 1, name: 'Updated' })
    const emitted = wrapper.emitted('refresh')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual(['approval'])
  })

  it('horizontalTabs returns assetConfigInfo.property', () => {
    const wrapper = wrap({ assetConfigInfo: { property: ['disk', 'memory'] } })
    const state = wrapper.vm.$.setupState
    expect(state.horizontalTabs).toEqual(['disk', 'memory'])
  })

  it('getSupportData is a callable async function', async () => {
    const wrapper = wrap({ assetConfigInfo: { property: ['disk', 'memory'] } })
    const state = wrapper.vm.$.setupState
    // getSupportData is async and calls API - just verify it runs without error
    await state.getSupportData()
    expect(state.loading).toBe(false)
  })

  it('groupIcon maps each known property-group model to its icon', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.groupIcon('hardware_property_group')).toBe('hard-drive')
    expect(state.groupIcon('computer_property_group')).toBe('monitor')
    expect(state.groupIcon('software_property_group')).toBe('app-window')
    expect(state.groupIcon('snmp_property_group')).toBe('ethernet-port')
    expect(state.groupIcon('mobile_device_property_group')).toBe('mobile-android')
  })

  it('groupIcon falls back to file-text for an unmapped model', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.groupIcon('some_vendor_specific_group')).toBe('file-text')
    expect(state.groupIcon(undefined)).toBe('file-text')
  })
})

describe('PropertyContainer - grouping', () => {
  const mount = (overrides = {}) =>
    shallowMount(PropertyContainer, {
      props: {
        resourceId: 1,
        resource: { id: 1, name: 'Test', assetTypeId: 1, fieldValueDetails: {} },
        assetConfigInfo: { property: ['disk', 'memory'] },
        moduleName: 'asset_hardware',
        ...overrides,
      },
    })

  it('renders property groups directly, with no tab rail', () => {
    expect(mount().findComponent({ name: 'MTab' }).exists()).toBe(false)
  })

  it('lists only the groups the asset type allows, never the EOSL group', async () => {
    const { getPropertyGroupApi } = await import('../../asset-api')
    getPropertyGroupApi.mockResolvedValueOnce({
      assetPropertyGroupList: [
        { model: 'hardware_property_group', type: 'HardwarePropertyGroupRest' },
        { model: 'storage_property_group', type: 'StoragePropertyGroupRest' },
        { model: 'eosl_property_group', type: 'EoslPropertyGroupRest' },
      ],
    })
    const wrapper = mount({
      assetConfigInfo: { property: ['hardware_property_group', 'eosl_property_group'] },
    })
    await flushPromises()
    expect(wrapper.vm.$.setupState.propertyTabs.map((tab) => tab.type)).toEqual([
      'hardware_property_group',
    ])
    expect(wrapper.emitted('property-group-loaded')[0][0]).toHaveLength(3)
  })

  it('splits the computer group into Computer and OS, and no other group', () => {
    const { subgroupsOf } = mount().vm.$.setupState
    expect(subgroupsOf('computer_property_group').map((sub) => sub.id)).toEqual(['computer', 'os'])
    expect(subgroupsOf('hardware_property_group')).toBeUndefined()
    expect(subgroupsOf('snmp_property_group')).toBeUndefined()
  })

  it('files every computer field under exactly one of the two sections', () => {
    const { subgroupsOf, subgroupFields } = mount().vm.$.setupState
    const fieldDetails = {
      title: 'Computer Properties',
      fields: [
        { paramName: 'osName' },
        { paramName: 'memorySize' },
        { paramName: 'activationStatus' },
        { paramName: 'diskSize' },
        { paramName: 'buildNo' },
        { paramName: 'someFutureField' },
      ],
    }
    const [computer, os] = subgroupsOf('computer_property_group')
    const names = (sub) => subgroupFields(fieldDetails, sub).fields.map((f) => f.paramName)
    expect(names(os)).toEqual(['osName', 'activationStatus', 'buildNo'])
    // Anything not known to be an OS fact stays with the machine.
    expect(names(computer)).toEqual(['memorySize', 'diskSize', 'someFutureField'])
    expect(subgroupFields(fieldDetails, os).title).toBe('Computer Properties')
  })

  it('attaches custom fields to the Computer section only, so they render once', () => {
    const [computer, os] = mount().vm.$.setupState.subgroupsOf('computer_property_group')
    expect(computer.customFields).toBe(true)
    expect(os.customFields).toBeFalsy()
  })

  it('stops loading without a request when the asset has no type', async () => {
    const { getPropertyGroupApi } = await import('../../asset-api')
    getPropertyGroupApi.mockClear()
    const wrapper = mount({ resource: { id: 1 } })
    await flushPromises()
    expect(getPropertyGroupApi).not.toHaveBeenCalled()
    expect(wrapper.vm.$.setupState.loading).toBe(false)
  })

  describe('card layout', () => {
    const withGroups = async (models) => {
      const { getPropertyGroupApi } = await import('../../asset-api')
      getPropertyGroupApi.mockResolvedValueOnce({
        assetPropertyGroupList: models.map((model) => ({ model, type: 'X' })),
      })
      const wrapper = mount({ assetConfigInfo: { property: models } })
      await flushPromises()
      return wrapper.vm.$.setupState
    }

    it('draws a plain group as one card holding every field and the custom fields', () => {
      const { cardsOf, subgroupFields } = mount().vm.$.setupState
      const cards = cardsOf({ type: 'snmp_property_group', title: 'SNMP Properties' })
      expect(cards).toHaveLength(1)
      expect(cards[0]).toMatchObject({
        id: 'snmp_property_group',
        icon: 'ethernet-port',
        title: 'SNMP Properties',
        customFields: true,
      })
      const fields = [{ paramName: 'port' }, { paramName: 'firmware' }]
      expect(subgroupFields({ fields }, cards[0]).fields).toEqual(fields)
    })

    it('draws the computer group as its Computer and OS cards', () => {
      const { cardsOf } = mount().vm.$.setupState
      expect(cardsOf({ type: 'computer_property_group' }).map((c) => c.id)).toEqual([
        'computer',
        'os',
      ])
    })

    it('pairs two plain groups side by side with two field columns each', async () => {
      const s = await withGroups(['hardware_property_group', 'snmp_property_group'])
      expect(s.isWide('hardware_property_group')).toBe(false)
      expect(s.isWide('snmp_property_group')).toBe(false)
      expect(s.colSizeOf('hardware_property_group')).toBe(6)
    })

    it('stretches a lone group across the row with four field columns', async () => {
      const s = await withGroups(['non_it_property_group'])
      expect(s.isWide('non_it_property_group')).toBe(true)
      expect(s.colSizeOf('non_it_property_group')).toBe(3)
    })

    // Windows desktop: Hardware | OS pair up, then Computer fills its own row.
    it('parks the OS card beside Hardware and gives Computer the full row', async () => {
      const s = await withGroups(['hardware_property_group', 'computer_property_group'])
      const [computer, os] = s.subgroupsOf('computer_property_group')
      expect(os.aside).toBe(true)
      expect(computer.wide).toBe(true)
      expect(s.plainTabs.map((tab) => tab.type)).toEqual(['hardware_property_group'])
      expect(s.splitTabs.map((tab) => tab.type)).toEqual(['computer_property_group'])
      expect(s.isWide('computer_property_group')).toBe(true)
      expect(s.isWide('hardware_property_group')).toBe(false)
      expect(s.colSizeOf('hardware_property_group')).toBe(6)
      expect(s.asideWide).toBe(false)
      expect(s.colSizeOf('computer_property_group', os)).toBe(6)
      expect(s.colSizeOf('computer_property_group', computer)).toBe(3)
    })

    // A CI type with the computer group but no Hardware: the OS card has no
    // partner, so it stretches rather than leaving half a row blank.
    it('stretches the OS card when nothing pairs with it', async () => {
      const s = await withGroups(['computer_property_group'])
      const [, os] = s.subgroupsOf('computer_property_group')
      expect(s.asideWide).toBe(true)
      expect(s.colSizeOf('computer_property_group', os)).toBe(3)
    })

    it('counts the OS slot when pairing the plain groups', async () => {
      const s = await withGroups([
        'hardware_property_group',
        'computer_property_group',
        'snmp_property_group',
        'storage_property_group',
      ])
      expect(s.isWide('hardware_property_group')).toBe(false)
      expect(s.isWide('snmp_property_group')).toBe(false)
      expect(s.isWide('storage_property_group')).toBe(false)
      expect(s.asideWide).toBe(false)
    })

    it('stretches only the last plain group when their count is odd', async () => {
      const s = await withGroups([
        'hardware_property_group',
        'snmp_property_group',
        'storage_property_group',
      ])
      expect(s.isWide('hardware_property_group')).toBe(false)
      expect(s.isWide('snmp_property_group')).toBe(false)
      expect(s.isWide('storage_property_group')).toBe(true)
      expect(s.asideWide).toBe(false)
    })

    it('renders no search box while the field search is parked', async () => {
      const { getPropertyGroupApi } = await import('../../asset-api')
      getPropertyGroupApi.mockResolvedValueOnce({
        assetPropertyGroupList: [{ model: 'hardware_property_group', type: 'X' }],
      })
      const wrapper = mount({ assetConfigInfo: { property: ['hardware_property_group'] } })
      await flushPromises()
      expect(wrapper.findComponent({ name: 'MInput' }).exists()).toBe(false)
      expect(wrapper.find('.pt-search').exists()).toBe(false)
    })
  })

  describe('split-group edit scope', () => {
    it('carries no scope until a card opens the form', () => {
      const { editScopeOf } = mount().vm.$.setupState
      expect(editScopeOf({ type: 'computer_property_group' })).toEqual({
        title: '',
        match: null,
        customFields: true,
      })
    })

    it('scopes the form to the OS card: its title, its fields, no custom fields', () => {
      const { beginEdit, editScopeOf, subgroupsOf } = mount().vm.$.setupState
      const [, os] = subgroupsOf('computer_property_group')
      const edit = vi.fn()
      const tab = { type: 'computer_property_group' }
      beginEdit(tab, os, { id: 7 }, edit)
      expect(edit).toHaveBeenCalledWith({ id: 7 })
      const scope = editScopeOf(tab)
      expect(scope.title).toBe(os.editTitle)
      expect(scope.customFields).toBe(false)
      expect(scope.match({ paramName: 'osName' })).toBe(true)
      expect(scope.match({ paramName: 'cpuSpeed' })).toBe(false)
    })

    it('switches to the Computer card scope, custom fields included', () => {
      const { beginEdit, editScopeOf, subgroupsOf } = mount().vm.$.setupState
      const [computer, os] = subgroupsOf('computer_property_group')
      const tab = { type: 'computer_property_group' }
      beginEdit(tab, os, { id: 7 }, vi.fn())
      beginEdit(tab, computer, { id: 7 }, vi.fn())
      const scope = editScopeOf(tab)
      expect(scope.title).toBe(computer.editTitle)
      expect(scope.customFields).toBe(true)
      expect(scope.match({ paramName: 'cpuSpeed' })).toBe(true)
    })

    it('ignores the scope for a group that is not split', () => {
      const { beginEdit, editScopeOf } = mount().vm.$.setupState
      const tab = { type: 'hardware_property_group' }
      beginEdit(tab, { editTitle: 'x', match: () => false }, { id: 1 }, vi.fn())
      expect(editScopeOf(tab).match).toBeNull()
    })
  })

  // Custom-field typing replaces the resource; the asset-type field lists must not rebuild.
  // The derivation now lives in useAssetCustomFields, which the container reads its type from.
  const typingState = () => {
    const resource = ref({ id: 1, assetTypeId: 1, fieldValueDetails: {} })
    return { resource, state: useAssetCustomFields(resource, 'asset_hardware') }
  }

  it('does not rebuild asset-type field lists when a custom field changes', () => {
    const { resource, state } = typingState()
    const types = state.selectedAssetTypes.value
    const fields = state.availableCustomFieldForAssetType.value
    resource.value = { ...resource.value, 501: 'typed' }
    expect(state.selectedAssetTypes.value).toBe(types)
    expect(state.availableCustomFieldForAssetType.value).toBe(fields)
  })

  it('rebuilds asset-type field lists when the asset type changes', () => {
    const { resource, state } = typingState()
    const types = state.selectedAssetTypes.value
    resource.value = { ...resource.value, assetTypeId: 2 }
    expect(state.selectedAssetTypes.value).not.toBe(types)
  })
})
