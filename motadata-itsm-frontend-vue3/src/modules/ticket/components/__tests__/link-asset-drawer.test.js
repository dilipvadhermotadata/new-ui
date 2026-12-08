import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

// A real ref, so the template unwraps it instead of seeing a truthy object.
const portalRef = ref(false)
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: portalRef, isTechnicianLogin: ref(false) }),
}))

const getAssetByUserIdApi = vi.fn(() => Promise.resolve({ items: [{ id: 1 }, { id: 2 }] }))
vi.mock('@/modules/asset/asset-api', () => ({
  getAssetCiByUserIdApi: (...a) => getAssetByUserIdApi(...a),
}))

vi.mock('@/components/relation/asset-selection-container.vue', () => ({
  default: {
    name: 'AssetSelectionContainer',
    template: '<div />',
    // Boolean prop so the shorthand attribute casts to true, like the real component.
    props: {
      moduleName: String,
      serviceCatalogId: Number,
      isConsumableAssetSupported: Boolean,
    },
  },
}))

vi.mock('@/components/item-selection-list/asset-list.vue', () => ({
  default: {
    name: 'AssetSelectionList',
    template: '<div />',
    props: ['moduleName', 'serviceCatalogId'],
  },
}))

vi.mock('@/constants', () => ({
  default: { ASSET: 'asset', CMDB: 'cmdb', CHANGE: 'change' },
}))

import LinkAssetDrawer from '../link-asset-drawer.vue'

describe('LinkAssetDrawer', () => {
  beforeEach(() => {
    portalRef.value = false
  })

  it('mounts', () => {
    const wrapper = shallowMount(LinkAssetDrawer)
    expect(wrapper.exists()).toBe(true)
  })

  it('selectionComponent for portal user', async () => {
    portalRef.value = true
    const wrapper = shallowMount(LinkAssetDrawer)
    expect(wrapper.vm.$.setupState.selectionComponent.name).toBe('AssetSelectionList')
  })

  it('selectionComponent for CMDB', () => {
    const wrapper = shallowMount(LinkAssetDrawer, { props: { moduleName: 'cmdb' } })
    expect(wrapper.vm.$.setupState.selectionComponent.name).toBe('AssetSelectionList')
  })

  it('selectionComponent default for asset', () => {
    const wrapper = shallowMount(LinkAssetDrawer, { props: { moduleName: 'asset' } })
    expect(wrapper.vm.$.setupState.selectionComponent.name).toBe('AssetSelectionContainer')
  })

  it('addNewRelation respects isDisabled', () => {
    const wrapper = shallowMount(LinkAssetDrawer, { props: { isDisabled: true } })
    wrapper.vm.$.setupState.addNewRelation()
    expect(wrapper.vm.$.setupState.showDrawer).toBe(false)
  })

  it('addNewRelation opens drawer immediately', () => {
    const wrapper = shallowMount(LinkAssetDrawer)
    wrapper.vm.$.setupState.addNewRelation()
    expect(wrapper.vm.$.setupState.showDrawer).toBe(true)
  })

  it('hideDrawer resets state', () => {
    const wrapper = shallowMount(LinkAssetDrawer)
    wrapper.vm.$.setupState.showDrawer = true
    wrapper.vm.$.setupState.selectedItems = [{ id: 1 }]
    wrapper.vm.$.setupState.hideDrawer()
    expect(wrapper.vm.$.setupState.showDrawer).toBe(false)
    expect(wrapper.vm.$.setupState.selectedItems).toEqual([])
  })

  it('setSelectedItems combines defaults and new', () => {
    const wrapper = shallowMount(LinkAssetDrawer, {
      props: { defaultSelectedAssets: [{ id: 1 }] },
    })
    wrapper.vm.$.setupState.setSelectedItems([{ id: 2 }])
    expect(wrapper.vm.$.setupState.selectedItems).toEqual([{ id: 1 }, { id: 2 }])
  })

  it('handleAddRelations emits change and hides', () => {
    const wrapper = shallowMount(LinkAssetDrawer)
    wrapper.vm.$.setupState.selectedItems = [{ id: 1 }]
    wrapper.vm.$.setupState.handleAddRelations()
    expect(wrapper.emitted('change')).toBeTruthy()
  })

  it('handleAddRelations skips when processing', () => {
    const wrapper = shallowMount(LinkAssetDrawer)
    wrapper.vm.$.setupState.processing = true
    wrapper.vm.$.setupState.handleAddRelations()
    expect(wrapper.emitted('change')).toBeFalsy()
  })

  it('removeAsset emits filtered list', () => {
    const wrapper = shallowMount(LinkAssetDrawer, {
      props: {
        defaultSelectedAssets: [
          { id: 1, guid: 'a' },
          { id: 2, guid: 'b' },
        ],
      },
    })
    wrapper.vm.$.setupState.removeAsset({ guid: 'a' })
    expect(wrapper.emitted('change')[0][0]).toEqual([{ id: 2, guid: 'b' }])
  })

  it('handleAssetSubModuleChange updates excludes', () => {
    const wrapper = shallowMount(LinkAssetDrawer, {
      props: {
        defaultSelectedAssets: [
          { id: 1, model: 'computer' },
          { id: 2, model: 'computer' },
          { id: 3, model: 'printer' },
        ],
      },
    })
    wrapper.vm.$.setupState.handleAssetSubModuleChange('computer')
    expect(wrapper.vm.$.setupState.excludeItemsById).toEqual([1, 2])
  })

  it('getAssetCiName for CMDB module', () => {
    const wrapper = shallowMount(LinkAssetDrawer, { props: { moduleName: 'cmdb' } })
    const r = wrapper.vm.$.setupState.getAssetCiName({ ciName: 'a', ciDisplayName: 'b' })
    expect(r).toBe('a b')
  })

  it('getAssetCiName for asset module', () => {
    const wrapper = shallowMount(LinkAssetDrawer, { props: { moduleName: 'asset' } })
    const r = wrapper.vm.$.setupState.getAssetCiName({ name: 'a', displayName: 'b' })
    expect(r).toBe('a b')
  })

  it('fetchEligableRelations returns nothing when not portal login', async () => {
    const wrapper = shallowMount(LinkAssetDrawer, { props: { requesterId: 5 } })
    const r = await wrapper.vm.$.setupState.fetchEligableRelations('asset', [], 10, 0)
    expect(r).toBeUndefined()
  })

  it('fetchEligableRelations filters out already selected when portal', async () => {
    portalRef.value = true
    const wrapper = shallowMount(LinkAssetDrawer, {
      props: { requesterId: 5, defaultSelectedAssets: [{ id: 1 }] },
    })
    const r = await wrapper.vm.$.setupState.fetchEligableRelations('asset', [], 10, 0)
    expect(getAssetByUserIdApi).toHaveBeenCalledWith('asset', 5, { linkAssetCall: true })
    expect(r).toEqual([{ id: 2 }])
  })

  it('excludes a fresh "id:model" row whose asset is already selected as a numeric id', async () => {
    portalRef.value = true
    getAssetByUserIdApi.mockResolvedValueOnce({
      items: [
        { id: '42:asset_hardware', model: 'asset_hardware' },
        { id: '43:asset_hardware', model: 'asset_hardware' },
      ],
    })
    const wrapper = shallowMount(LinkAssetDrawer, {
      props: {
        requesterId: 5,
        defaultSelectedAssets: [{ id: 42, model: 'asset_hardware' }],
      },
    })
    const response = await wrapper.vm.$.setupState.fetchFnFor('asset_hardware')(10, 0)
    expect(response.items).toEqual([{ id: '43:asset_hardware', model: 'asset_hardware' }])
  })

  it('does not duplicate an asset when the same one is selected again', () => {
    const wrapper = shallowMount(LinkAssetDrawer, {
      props: { defaultSelectedAssets: [{ id: 42, model: 'asset_hardware' }] },
    })
    wrapper.vm.$.setupState.setSelectedItems([
      { id: '42:asset_hardware', model: 'asset_hardware' },
      { id: 43, model: 'asset_hardware' },
    ])
    expect(wrapper.vm.$.setupState.selectedItems.map((a) => a.id)).toEqual([42, 43])
  })

  describe('serviceCatalogId pass-through', () => {
    it('sends serviceCatalogId with the portal asset section requests', async () => {
      portalRef.value = true
      const wrapper = shallowMount(LinkAssetDrawer, {
        props: { serviceCatalogId: 55, requesterId: 5 },
      })
      await wrapper.vm.$.setupState.fetchFnFor('asset_hardware')(10, 0)
      expect(getAssetByUserIdApi).toHaveBeenLastCalledWith(
        'asset',
        5,
        expect.objectContaining({ serviceCatalogId: 55 })
      )
    })

    it('forwards serviceCatalogId to the CMDB selection list', () => {
      const wrapper = shallowMount(LinkAssetDrawer, {
        props: { moduleName: 'cmdb', serviceCatalogId: 77 },
      })
      const list = wrapper.findComponent({ name: 'AssetSelectionList' })
      expect(list.props('serviceCatalogId')).toBe(77)
    })

    it('forwards serviceCatalogId to the technician selection container', () => {
      const wrapper = shallowMount(LinkAssetDrawer, {
        props: { moduleName: 'asset', serviceCatalogId: 88 },
      })
      const container = wrapper.findComponent({ name: 'AssetSelectionContainer' })
      expect(container.props('serviceCatalogId')).toBe(88)
    })

    it('leaves serviceCatalogId undefined when the ticket has no catalog', () => {
      const wrapper = shallowMount(LinkAssetDrawer, { props: { moduleName: 'cmdb' } })
      const list = wrapper.findComponent({ name: 'AssetSelectionList' })
      expect(list.props('serviceCatalogId')).toBeUndefined()
    })
  })

  // The Consumable tab already existed in AssetSelectionContainer; the drawer just never enabled it.
  it('enables the Consumable Assets tab on the technician selection container', () => {
    const wrapper = shallowMount(LinkAssetDrawer, { props: { moduleName: 'asset' } })
    const container = wrapper.findComponent({ name: 'AssetSelectionContainer' })
    expect(container.props('isConsumableAssetSupported')).toBe(true)
  })
})
