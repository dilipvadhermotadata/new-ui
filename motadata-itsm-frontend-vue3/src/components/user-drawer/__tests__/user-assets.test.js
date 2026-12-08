import { describe, it, expect, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@/constants', () => ({
  default: {
    ASSET: 'asset',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
  },
}))

const mockMyAssetsUserByIdApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
vi.mock('@/modules/asset/asset-api', () => ({
  myAssetsUserByIdApi: (...args) => mockMyAssetsUserByIdApi(...args),
}))

vi.mock('@/components/item-selection-list/asset-list.vue', () => ({
  default: {
    name: 'AssetSelectionList',
    // Boolean-typed to mirror asset-list.vue, so shorthand props cast to true
    props: {
      moduleName: String,
      fetchFn: Function,
      searchable: Boolean,
      scrollable: Boolean,
      showNoData: Boolean,
      hasActions: Boolean,
      noHeight: Boolean,
      skipInit: Boolean,
    },
    template: '<div class="asset-list" />',
  },
}))

vi.mock('@/modules/asset/components/list-table-row.vue', () => ({
  default: {
    name: 'TableListRow',
    inheritAttrs: false,
    // Boolean-typed to mirror list-table-row.vue, so shorthand `disabled` casts to true
    props: {
      moduleName: String,
      disabled: Boolean,
      openInNewTab: Boolean,
      showAgentStatus: { type: Boolean, default: true },
    },
    template: '<div class="table-row" />',
  },
}))

vi.mock('@components/table/list-table.vue', () => ({
  default: {
    name: 'ListTable',
    props: { items: Array },
    template: '<div><slot v-for="item in items" name="row" :item="item" /></div>',
  },
}))

import UserAssets from '../user-assets.vue'

// Stands in for the global container: runs fetchFn once and hands the items to the slot.
const FlotoCrudContainer = {
  name: 'FlotoCrudContainer',
  props: { fetchFn: Function },
  data: () => ({ items: [] }),
  async mounted() {
    this.items = (await this.fetchFn(10, 0)).items
  },
  template:
    '<div><slot name="list-items" :items="items" :page-info="{ total: items.length }" /></div>',
}

const mountSections = () =>
  mount(UserAssets, {
    props: { user: { id: 5 } },
    global: {
      stubs: {
        FlotoCrudContainer,
        MCollapse: { template: '<div><slot /></div>' },
        MCollapsePanel: { template: '<div><slot name="header" /><slot /></div>' },
        MIcon: true,
      },
    },
  })

const sectionsState = (wrapper) =>
  wrapper.findComponent({ name: 'AssetTypeSections' }).vm.$.setupState

describe('UserAssets', () => {
  it('renders without errors', () => {
    const wrapper = mount(UserAssets, {
      props: { user: { id: 5 } },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('uses default moduleName of asset constant', () => {
    const wrapper = mount(UserAssets, {
      props: { user: { id: 5 } },
    })
    const state = wrapper.vm.$.setupState
    expect(wrapper.vm.moduleName).toBe('asset')
  })

  it('fetchAssetFn calls myAssetsUserByIdApi with moduleName and user id', async () => {
    const wrapper = mount(UserAssets, {
      props: { user: { id: 7 }, moduleName: 'cmdb' },
    })
    const state = wrapper.vm.$.setupState
    await state.fetchAssetFn('cmdb', {}, 10, 0)
    expect(mockMyAssetsUserByIdApi).toHaveBeenCalledWith('cmdb', 7)
  })

  it('fetchAssetFn returns API response', async () => {
    // 'cmdb' uses the single-list path, so the explicit call below is the only consumer of the mock.
    mockMyAssetsUserByIdApi.mockResolvedValueOnce({ items: [{ id: 1 }], total: 1 })
    const wrapper = mount(UserAssets, {
      props: { user: { id: 7 }, moduleName: 'cmdb' },
    })
    const state = wrapper.vm.$.setupState
    const result = await state.fetchAssetFn('cmdb', {}, 10, 0)
    expect(result).toMatchObject({ items: [{ id: 1 }], total: 1 })
  })

  it('accepts custom moduleName prop', () => {
    const wrapper = mount(UserAssets, {
      props: { user: { id: 5 }, moduleName: 'cmdb' },
    })
    expect(wrapper.vm.moduleName).toBe('cmdb')
  })

  // The drawer renders no search selector, so the list must not run initModule —
  // it would POST {module}/qual/search/byqual (500s for the generic `asset` module).
  // 'asset' renders stacked sections; only other modules (e.g. 'cmdb') use AssetSelectionList.
  it('passes skip-init to the list for cmdb', () => {
    const wrapper = mount(UserAssets, {
      props: { user: { id: 5 }, moduleName: 'cmdb' },
    })
    const list = wrapper.findComponent({ name: 'AssetSelectionList' })
    expect(list.props('skipInit')).toBe(true)
    expect(list.props('searchable')).toBe(false)
  })

  it('renders the three stacked sections instead of a flat list for moduleName asset', () => {
    const wrapper = mountSections()
    expect(wrapper.findComponent({ name: 'AssetSelectionList' }).exists()).toBe(false)
    expect(sectionsState(wrapper).SECTION_TYPES.map((s) => s.moduleName)).toEqual([
      'asset_hardware',
      'asset_non_it',
      'asset_consumable',
    ])
  })

  // This drawer shows fixed columns only; Support Portal keeps its column picker.
  it('never renders a column picker or reset control, expanded or collapsed', async () => {
    const wrapper = mountSections()
    sectionsState(wrapper).activeKeys = ['asset_hardware', 'asset_non_it']
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('button').some((b) => b.text().includes('Reset'))).toBe(false)
    expect(wrapper.findComponent({ name: 'ColumnSelector' }).exists()).toBe(false)
  })

  it("consumable section's fixed columns bind Status to allocationStatusId, not the inventory statusId", () => {
    const keys = sectionsState(mountSections()).columnsByModule.asset_consumable.map((c) => c.key)
    expect(keys).toContain('allocationStatusId')
    expect(keys).not.toContain('statusId')
  })

  it('renders no sort toggles on any section (the drawer has no sort handler, the old drawer had none)', () => {
    const columnLists = Object.values(sectionsState(mountSections()).columnsByModule)
    expect(columnLists).toHaveLength(3)
    columnLists.forEach((columns) => {
      expect(columns.length).toBeGreaterThan(0)
      columns.forEach((c) => expect(c.sortable).toBe(false))
    })
  })

  it('renders every asset row read-only and with name links opening in a new tab, as the previous AssetSelectionList drawer did', async () => {
    mockMyAssetsUserByIdApi.mockImplementation((moduleName, id, model) =>
      Promise.resolve(
        model === 'asset_hardware'
          ? { items: [{ id: '1:asset_hardware', model }], total: 1 }
          : { items: [], total: 0 }
      )
    )
    const wrapper = mountSections()
    await flushPromises()
    const rows = wrapper.findAllComponents({ name: 'TableListRow' })
    expect(rows).toHaveLength(1)
    expect(rows[0].props('disabled')).toBe(true)
    expect(rows[0].props('openInNewTab')).toBe(true)
    expect(rows[0].props('showAgentStatus')).toBe(false)
    mockMyAssetsUserByIdApi.mockResolvedValue({ items: [], total: 0 })
  })

  it('restores the bare numeric id from the composite id:model the my-assets API returns, so detail links resolve', async () => {
    const state = sectionsState(mountSections())
    await flushPromises()
    mockMyAssetsUserByIdApi.mockResolvedValueOnce({
      items: [{ id: '2:asset_consumable', model: 'asset_consumable', allocationId: 7 }],
      total: 1,
    })
    const { items } = await state.fetchSectionAssets('asset_consumable')(10, 0)
    expect(items[0].id).toBe(2)
    expect(items[0].rowKey).toBe('2:asset_consumable-7')
  })

  it('opens only hardware by default and fetches just a one-row count for collapsed sections', async () => {
    mockMyAssetsUserByIdApi.mockClear()
    const wrapper = mountSections()
    await flushPromises()
    expect(sectionsState(wrapper).activeKeys).toEqual(['asset_hardware'])
    const requested = mockMyAssetsUserByIdApi.mock.calls.map(([, , model, limit]) => [model, limit])
    expect(requested).toHaveLength(3)
    expect(requested).toEqual(
      expect.arrayContaining([
        ['asset_hardware', 10],
        ['asset_non_it', 1],
        ['asset_consumable', 1],
      ])
    )
  })

  it('leaves a collapsed section without a badge when its count request fails', async () => {
    mockMyAssetsUserByIdApi.mockImplementation((moduleName, id, model) =>
      model === 'asset_non_it'
        ? Promise.reject(new Error('network'))
        : Promise.resolve({ items: [], total: 4 })
    )
    const wrapper = mountSections()
    await flushPromises()
    const { sectionTotals } = sectionsState(wrapper)
    expect(sectionTotals.asset_non_it).toBeUndefined()
    expect(sectionTotals.asset_consumable).toBe(4)
    mockMyAssetsUserByIdApi.mockResolvedValue({ items: [], total: 0 })
  })
})
