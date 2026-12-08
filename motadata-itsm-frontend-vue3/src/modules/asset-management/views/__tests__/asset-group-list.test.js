import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { slotStub, crudContainerStub } from '@tests/helpers/slot-stub'

// Hoisted so tests can assert on calls made at render time
const mockGetModuleRoute = vi.hoisted(() =>
  vi.fn((moduleName, routeName, args = {}) => ({
    name: 'test-route',
    params: args.params,
    query: args.query,
  }))
)

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

// Mutable so tests can switch between the asset and cmdb listings
const mockRouteQuery = vi.hoisted(() => ({ moduleName: 'asset' }))

vi.mock('vue-router', () => ({
  useRoute: () => ({ query: mockRouteQuery }),
}))

vi.mock('@constants', () => ({
  default: {
    ASSET: 'asset',
    CMDB: 'cmdb',
    ASSET_GROUP: 'asset_group',
    CI_GROUP: 'ci_group',
  },
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: mockGetModuleRoute,
  }),
}))

vi.mock('@/data/search', () => ({
  transformSearchCriteriaForServer: (m, q) => ({ q }),
}))

const searchAssetsApi = vi.fn(() => Promise.resolve([]))
vi.mock('@/modules/asset/asset-api', () => ({
  searchAssetsApi: (...a) => searchAssetsApi(...a),
}))

vi.mock('@/components/relation/asset-selection-container.vue', () => ({
  default: { name: 'AssetSelectionContainer', template: '<div />' },
}))

vi.mock('@/components/item-selection-list/asset-list.vue', () => ({
  default: { name: 'AssetList', template: '<div />' },
}))

vi.mock('../../components/asset-group-form.vue', () => ({
  default: { name: 'AssetGroupForm', template: '<div />' },
}))

const getAssetGroupsApi = vi.fn(() => Promise.resolve([]))
const deleteAssetGroupApi = vi.fn(() => Promise.resolve())
const updateAssetGroupApi = vi.fn(() => Promise.resolve())
const createAssetGroupApi = vi.fn(() => Promise.resolve())

vi.mock('../../api/asset-group-api', () => ({
  getAssetGroupsApi: (...a) => getAssetGroupsApi(...a),
  deleteAssetGroupApi: (...a) => deleteAssetGroupApi(...a),
  updateAssetGroupApi: (...a) => updateAssetGroupApi(...a),
  createAssetGroupApi: (...a) => createAssetGroupApi(...a),
}))

const mockBuildExportBlob = vi.fn().mockResolvedValue(new Blob(['x']))
const mockInitTechnicians = vi.fn().mockResolvedValue()
const technicianOptions = { value: [] }

vi.mock('@utils/file-download', () => ({
  buildExportBlob: (...a) => mockBuildExportBlob(...a),
}))
vi.mock('@/state/technician/helpers', () => ({
  useTechnicianMethods: () => ({ initTechnicians: (...a) => mockInitTechnicians(...a) }),
  useTechnicianComputed: () => ({ technicianOptions }),
}))
vi.mock('@/modules/reports/components/export-button.vue', () => ({
  default: { name: 'ExportButton', template: '<div />' },
}))

import AssetGroupList from '../asset-group-list.vue'

const dummyItem = { id: 1, name: 'n', owner: 1, description: 'd', canEdit: true, canDelete: true }

let crud
let drawerHide
const buildStubs = () => {
  crud = crudContainerStub({ items: [dummyItem], editingItem: dummyItem })
  drawerHide = vi.fn()
  return {
    AdminPage: slotStub('AdminPage'),
    FlotoCrudContainer: crud.stub,
    FlotoDrawer: slotStub('FlotoDrawer', { slotProps: { actions: { hide: drawerHide } } }),
    MTooltip: slotStub('MTooltip'),
  }
}

describe('AssetGroupList', () => {
  beforeEach(() => {
    mockRouteQuery.moduleName = 'asset'
    mockGetModuleRoute.mockClear()
  })

  it('renders one cell per column with the row values', () => {
    const wrapper = shallowMount(AssetGroupList, { global: { stubs: buildStubs() } })
    expect(wrapper.find('[data-slot="name"]').text()).toBe('n')
    expect(wrapper.find('[data-slot="description"]').text()).toBe('d')
    expect(
      wrapper.find('flototechnicianpicker-stub, [model-value]').attributes('model-value')
    ).toBe('1')
  })

  it('edit and delete controls call the container with the row', async () => {
    const wrapper = shallowMount(AssetGroupList, { global: { stubs: buildStubs() } })
    await wrapper.findComponent({ name: 'FlotoAnchorLink' }).trigger('click')
    expect(crud.spies.edit).toHaveBeenCalledWith(dummyItem)

    wrapper.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
    expect(crud.spies.remove).toHaveBeenCalledWith(dummyItem)
  })

  it('eye button opens the assets drawer for that row and done closes it', async () => {
    const wrapper = shallowMount(AssetGroupList, { global: { stubs: buildStubs() } })
    const eye = wrapper.findAll('.small-icon-button')[0]
    await eye.trigger('click')
    expect(wrapper.vm.$.setupState.currentSelectedItemId).toBe(1)
    expect(
      wrapper.findComponent({ name: 'AssetSelectionContainer' }).attributes('asset-group-id')
    ).toBe('1')

    await wrapper.find('#done-btn').trigger('click')
    expect(drawerHide).toHaveBeenCalled()
  })

  it('cmdb listing shows AssetList instead of the asset selection container', () => {
    mockRouteQuery.moduleName = 'cmdb'
    const wrapper = shallowMount(AssetGroupList, { global: { stubs: buildStubs() } })
    expect(wrapper.findComponent({ name: 'AssetList' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'AssetSelectionContainer' }).exists()).toBe(false)
  })

  it('form actions submit and cancel through the container', async () => {
    const wrapper = shallowMount(AssetGroupList, { global: { stubs: buildStubs() } })
    expect(wrapper.find('#update-create-btn').text()).toBe('update')
    await wrapper.find('#update-create-btn').trigger('click')
    await wrapper.find('#cancel-btn').trigger('click')
    expect(crud.spies.submit).toHaveBeenCalled()
    expect(crud.spies.cancel).toHaveBeenCalled()
  })

  it('tableColumns has expected keys', () => {
    const wrapper = shallowMount(AssetGroupList)
    const keys = wrapper.vm.$.setupState.tableColumns.map((c) => c.key)
    expect(keys).toEqual(['name', 'owner', 'description', 'actions'])
  })

  it('getAssetGroups passes filter', async () => {
    const wrapper = shallowMount(AssetGroupList)
    await wrapper.vm.$.setupState.getAssetGroups(10, 0)
    expect(getAssetGroupsApi).toHaveBeenCalledWith('asset', { name: '' }, 10, 0)
  })

  it('deleteAssetGroup calls api', async () => {
    const wrapper = shallowMount(AssetGroupList)
    await wrapper.vm.$.setupState.deleteAssetGroup({ id: 1 })
    expect(deleteAssetGroupApi).toHaveBeenCalledWith('asset', 1, 'asset')
  })

  it('updateAssetGroup calls api', async () => {
    const wrapper = shallowMount(AssetGroupList)
    await wrapper.vm.$.setupState.updateAssetGroup({ id: 1 })
    expect(updateAssetGroupApi).toHaveBeenCalledWith('asset', { id: 1 }, 'asset')
  })

  it('addAssetGroup sets enabled true', async () => {
    const wrapper = shallowMount(AssetGroupList)
    await wrapper.vm.$.setupState.addAssetGroup({ name: 'x' })
    expect(createAssetGroupApi).toHaveBeenCalledWith(
      'asset',
      expect.objectContaining({ enabled: true }),
      'asset'
    )
  })

  it('getAssetFromAssetGroupId builds qualification', async () => {
    const wrapper = shallowMount(AssetGroupList)
    wrapper.vm.$.setupState.currentSelectedItemId = 42
    await wrapper.vm.$.setupState.getAssetFromAssetGroupId('asset', { quals: [] }, 10, 0)
    expect(searchAssetsApi).toHaveBeenCalled()
  })

  it('type defaults to asset', () => {
    const wrapper = shallowMount(AssetGroupList)
    expect(wrapper.vm.$.setupState.type).toBe('asset')
  })

  it('searchTerm and selected id default values', () => {
    const wrapper = shallowMount(AssetGroupList)
    expect(wrapper.vm.$.setupState.searchTerm).toBe('')
    expect(wrapper.vm.$.setupState.currentSelectedItemId).toBeNull()
  })

  // ── Bulk group import trigger (BGI / Improvement 41969) ──
  // setup.js registers AdminPage/FlotoCrudContainer as global *stubs*, which
  // win over global.components — so the slot-rendering hosts must be passed as
  // stubs, otherwise every ancestor of #import-btn swallows its slot content.
  const mountWithToolbar = () =>
    shallowMount(AssetGroupList, {
      global: {
        stubs: {
          ...buildStubs(),
          FlotoLink: { name: 'FlotoLink', template: '<a><slot /></a>' },
        },
      },
    })

  it('renders import trigger routed to import-csv-batch/asset_group', () => {
    const wrapper = mountWithToolbar()
    expect(wrapper.find('#import-btn').exists()).toBe(true)
  })

  it('import trigger builds route via getModuleRoute with ASSET_GROUP constant', () => {
    mountWithToolbar()
    expect(mockGetModuleRoute).toHaveBeenCalledWith(
      'import-csv-batch',
      '',
      expect.objectContaining({ params: { moduleName: 'asset_group' } })
    )
  })

  it('import trigger uses CI_GROUP constant on the cmdb listing', () => {
    mockRouteQuery.moduleName = 'cmdb'
    mountWithToolbar()
    expect(mockGetModuleRoute).toHaveBeenCalledWith(
      'import-csv-batch',
      '',
      expect.objectContaining({ params: { moduleName: 'ci_group' } })
    )
  })

  it('import trigger is rendered on the cmdb listing too', () => {
    mockRouteQuery.moduleName = 'cmdb'
    const wrapper = mountWithToolbar()
    expect(wrapper.find('#import-btn').exists()).toBe(true)
  })
})

describe('AssetGroupList export (ECM_001)', () => {
  const setup = () => shallowMount(AssetGroupList).vm.$.setupState

  beforeEach(() => {
    vi.clearAllMocks()
    mockRouteQuery.moduleName = 'asset'
    mockBuildExportBlob.mockResolvedValue(new Blob(['x']))
    mockInitTechnicians.mockResolvedValue()
    technicianOptions.value = [{ id: 7, name: 'Asha' }]
  })

  it('offers csv and excel only', () => {
    expect(setup().exportFormatOptions.map((o) => o.value)).toEqual(['csv', 'excel'])
  })

  it('exports name, owner, emails and description', async () => {
    getAssetGroupsApi.mockResolvedValueOnce({
      items: [
        { name: 'Laptops', owner: 7, assetGroupEmails: ['a@x.com', 'b@x.com'], description: 'd' },
      ],
      total: 1,
    })

    await setup().handleExport({ exportFormat: 'csv' })

    expect(mockBuildExportBlob).toHaveBeenCalledWith(
      [
        ['name', 'owner', 'email', 'description'],
        ['Laptops', 'Asha', 'a@x.com, b@x.com', 'd'],
      ],
      'csv'
    )
  })

  // owners beyond the rendered page are only known once the directory is loaded
  it('loads the technician directory before resolving owners', async () => {
    getAssetGroupsApi.mockResolvedValueOnce({ items: [], total: 0 })
    await setup().handleExport({ exportFormat: 'csv' })
    expect(mockInitTechnicians).toHaveBeenCalled()
  })

  it('pages past the first block instead of exporting only page one', async () => {
    getAssetGroupsApi
      .mockResolvedValueOnce({ items: [{ name: 'A', owner: 7 }], total: 2 })
      .mockResolvedValueOnce({ items: [{ name: 'B', owner: 7 }], total: 2 })

    await setup().handleExport({ exportFormat: 'csv' })

    expect(getAssetGroupsApi).toHaveBeenCalledTimes(2)
    expect(mockBuildExportBlob.mock.calls[0][0]).toHaveLength(3)
  })

  // the export covers every group, so it must ignore the search box
  it('exports unfiltered, not the current search term', async () => {
    getAssetGroupsApi.mockResolvedValueOnce({ items: [], total: 0 })
    const state = setup()
    state.searchTerm = 'laptop'

    await state.handleExport({ exportFormat: 'csv' })

    expect(getAssetGroupsApi.mock.calls[0][1]).toEqual({})
    expect(getAssetGroupsApi.mock.calls[0][0]).toBe('asset')
  })
})
