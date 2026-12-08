import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: vi.fn(() => '/route') }),
}))
vi.mock('@constants', () => ({ default: { LOCATION: 'location' } }))
vi.mock('lodash/cloneDeep', () => ({ default: (v) => JSON.parse(JSON.stringify(v)) }))

const mockGetLocationsApi = vi.fn().mockResolvedValue([])
const mockGetTenantPrefrencesApi = vi.fn().mockResolvedValue({})
const mockRemoveLocationApi = vi.fn().mockResolvedValue({ id: 1 })

vi.mock('@/state/location/api', () => ({
  getLocationsApi: (...a) => mockGetLocationsApi(...a),
}))
vi.mock('@modules/organization/tenant-prefrences-api', () => ({
  getTenantPrefrencesApi: (...a) => mockGetTenantPrefrencesApi(...a),
}))
vi.mock('../../location-api', () => ({
  removeLocationApi: (...a) => mockRemoveLocationApi(...a),
}))
vi.mock('@components/layouts/hierarchy-config/hierarchy-config-drawer.vue', () => ({
  default: { template: '<div />', name: 'HierarchyConfigDrawer' },
}))
vi.mock('../../components/location-drawer.vue', () => ({
  default: { template: '<div />', name: 'LocationDrawer' },
}))
vi.mock('@components/hierarchy/InfiniteTree.vue', () => ({
  default: {
    template: '<div />',
    name: 'InfiniteTree',
    methods: {
      appendChildNode: vi.fn(),
      updateNode: vi.fn(),
      getNodeById: vi.fn(() => ({})),
      replaceNodeChildren: vi.fn(),
      removeAllNodes: vi.fn(),
      addRootNodes: vi.fn(),
      getRootNodes: vi.fn(() => []),
      removeNode: vi.fn(),
    },
  },
}))
vi.mock('../../components/location/tree-item.vue', () => ({
  default: { template: '<div />', name: 'TreeItem' },
}))
vi.mock('../../components/location/sort-drawer.vue', () => ({
  default: { template: '<div />', name: 'SortDrawer' },
}))

const mockBuildExportBlob = vi.fn().mockResolvedValue(new Blob(['x']))

vi.mock('@utils/file-download', () => ({
  buildExportBlob: (...a) => mockBuildExportBlob(...a),
}))
vi.mock('@/modules/reports/components/export-button.vue', () => ({
  default: { template: '<div />', name: 'ExportButton' },
}))

import LocationList from '../location-list.vue'

function mount() {
  return shallowMount(LocationList)
}

describe('LocationList view', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('calls getLocationsApi on setup', async () => {
    mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockGetLocationsApi).toHaveBeenCalled()
  })

  it('calls getTenantPrefrencesApi on setup', async () => {
    mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockGetTenantPrefrencesApi).toHaveBeenCalled()
  })

  it('populates data after fetch', async () => {
    mockGetLocationsApi.mockResolvedValueOnce([{ id: 1 }, { id: 2 }])
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.data).toHaveLength(2)
  })

  it('sets loading to false after fetch', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.loading).toBe(false)
  })

  it('sets tenantData from preferences API', async () => {
    mockGetTenantPrefrencesApi.mockResolvedValueOnce({ barcodeGenerationStrategy: 'location_wise' })
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.tenantData.barcodeGenerationStrategy).toBe('location_wise')
  })

  it('openLocationDrawer sets editingItem and parentItem', () => {
    const wrapper = mount()
    wrapper.vm.openLocationDrawer({ id: 3 }, { id: 0 })
    expect(wrapper.vm.editingItem).toEqual({ id: 3 })
    expect(wrapper.vm.parentItem).toEqual({ id: 0 })
  })

  it('hideLocationDrawer clears editingItem and parentItem', () => {
    const wrapper = mount()
    wrapper.vm.editingItem = { id: 1 }
    wrapper.vm.parentItem = { id: 0 }
    wrapper.vm.hideLocationDrawer()
    expect(wrapper.vm.editingItem).toBeNull()
    expect(wrapper.vm.parentItem).toBeNull()
  })

  it('handleRemoveNode sets archiveItemId', () => {
    const wrapper = mount()
    wrapper.vm.handleRemoveNode({ id: 9 })
    expect(wrapper.vm.archiveItemId).toBe(9)
  })

  it('handleOpenSortDrawer with item sets selectedParentNode', () => {
    const wrapper = mount()
    wrapper.vm.handleOpenSortDrawer({ id: 5, name: 'HQ', children: [] })
    expect(wrapper.vm.selectedParentNode).toMatchObject({ id: 5, name: 'HQ' })
  })

  it('handleHideSortDrawer clears selectedParentNode', () => {
    const wrapper = mount()
    wrapper.vm.selectedParentNode = { id: 1 }
    wrapper.vm.handleHideSortDrawer()
    expect(wrapper.vm.selectedParentNode).toBeNull()
  })

  it('removeFn calls removeLocationApi', async () => {
    mockRemoveLocationApi.mockResolvedValueOnce({ id: 4 })
    const wrapper = mount()
    const result = await wrapper.vm.removeFn(4)
    expect(mockRemoveLocationApi).toHaveBeenCalledWith({ id: 4 })
    expect(result).toEqual({ id: 4 })
  })

  it('handleSearch copies searchText to searchTerm via setTimeout', async () => {
    const wrapper = mount()
    wrapper.vm.searchText = 'IT'
    const ev = { preventDefault: vi.fn(), stopPropagation: vi.fn() }
    wrapper.vm.handleSearch(ev)
    expect(ev.preventDefault).toHaveBeenCalled()
    expect(ev.stopPropagation).toHaveBeenCalled()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.searchTerm).toBe('IT')
  })

  function stubTreeRef(wrapper) {
    const fns = {
      appendChildNode: vi.fn(),
      updateNode: vi.fn(),
      getNodeById: vi.fn(() => ({})),
      replaceNodeChildren: vi.fn(),
      removeAllNodes: vi.fn(),
      addRootNodes: vi.fn(),
      getRootNodes: vi.fn(() => []),
      removeNode: vi.fn(),
    }
    wrapper.vm.$.setupState.infiniteTreeRef = fns
    return fns
  }

  it('handleAddNewItem with parent calls appendChildNode child path', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    const fns = stubTreeRef(wrapper)
    wrapper.vm.handleAddNewItem({ id: 1 }, { id: 0 })
    expect(fns.appendChildNode).toHaveBeenCalled()
  })

  it('handleAddNewItem without parent calls handleAddLocation', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    const fns = stubTreeRef(wrapper)
    wrapper.vm.handleAddNewItem({ id: 1 }, null)
    expect(fns.appendChildNode).toHaveBeenCalled()
  })

  it('handleAddLocation appendChildNode is called', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    const fns = stubTreeRef(wrapper)
    wrapper.vm.handleAddLocation({ id: 1 })
    expect(fns.appendChildNode).toHaveBeenCalled()
  })

  it('handleUpdateNode calls updateNode on tree', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    const fns = stubTreeRef(wrapper)
    wrapper.vm.handleUpdateNode({ id: 9 })
    expect(fns.updateNode).toHaveBeenCalledWith(9, { id: 9 })
  })

  it('handleChangeChildOrder uses getNodeById and replaceNodeChildren', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    const fns = stubTreeRef(wrapper)
    wrapper.vm.handleChangeChildOrder({ id: 1 }, [])
    expect(fns.getNodeById).toHaveBeenCalledWith(1)
    expect(fns.replaceNodeChildren).toHaveBeenCalled()
  })

  it('handleChangeRootOrder removes all and adds new roots', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    const fns = stubTreeRef(wrapper)
    wrapper.vm.handleChangeRootOrder([{ id: 1 }])
    expect(fns.removeAllNodes).toHaveBeenCalled()
    expect(fns.addRootNodes).toHaveBeenCalledWith([{ id: 1 }])
  })

  it('handleOpenSortDrawer without item uses root pattern', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    stubTreeRef(wrapper)
    wrapper.vm.handleOpenSortDrawer()
    expect(wrapper.vm.selectedParentNode.id).toBe('-1')
  })

  it('handleConfirmArchive removes node and clears archiveItemId', async () => {
    mockRemoveLocationApi.mockResolvedValueOnce({ id: 7 })
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    const fns = stubTreeRef(wrapper)
    wrapper.vm.archiveItemId = 7
    wrapper.vm.handleConfirmArchive()
    await new Promise((r) => setTimeout(r, 0))
    await new Promise((r) => setTimeout(r, 0))
    expect(mockRemoveLocationApi).toHaveBeenCalledWith({ id: 7 })
    expect(fns.removeNode).toHaveBeenCalled()
  })

  it('handleTargetChange is callable', () => {
    const wrapper = mount()
    expect(() => wrapper.vm.handleTargetChange()).not.toThrow()
  })
})

describe('LocationList export (ECM_001)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockBuildExportBlob.mockResolvedValue(new Blob(['x']))
  })

  it('offers csv and excel only', () => {
    expect(mount().vm.exportFormatOptions.map((o) => o.value)).toEqual(['csv', 'excel'])
  })

  it('exports name, description, latitude and longitude per level', async () => {
    mockGetLocationsApi.mockResolvedValue([
      {
        name: 'India',
        description: 'HQ',
        latitude: '23.0',
        longitude: '72.5',
        children: [
          { name: 'Ahmedabad', description: '', latitude: null, longitude: null, children: [] },
        ],
      },
    ])

    await mount().vm.handleExport({ exportFormat: 'csv' })

    expect(mockBuildExportBlob).toHaveBeenCalledWith(
      [
        [
          'location (L1)',
          'description (L1)',
          'latitude (L1)',
          'longitude (L1)',
          'location (L2)',
          'description (L2)',
          'latitude (L2)',
          'longitude (L2)',
        ],
        ['India', 'HQ', '23.0', '72.5', '', '', '', ''],
        ['India', 'HQ', '23.0', '72.5', 'Ahmedabad', '', '', ''],
      ],
      'csv'
    )
  })

  // the spec wants every configured record, not whatever search left on screen
  it('re-fetches the whole tree on export rather than reusing the rendered list', async () => {
    mockGetLocationsApi.mockResolvedValue([])
    const wrapper = mount()
    const afterMount = mockGetLocationsApi.mock.calls.length

    await wrapper.vm.handleExport({ exportFormat: 'csv' })

    expect(mockGetLocationsApi.mock.calls.length).toBe(afterMount + 1)
  })

  describe('rendered tree and drawers', () => {
    const tree = {
      appendChildNode: vi.fn(),
      updateNode: vi.fn(),
      getNodeById: vi.fn(() => ({ id: 'node' })),
      replaceNodeChildren: vi.fn(),
      removeAllNodes: vi.fn(),
      addRootNodes: vi.fn(),
      getRootNodes: vi.fn(() => [{ id: 1 }]),
      removeNode: vi.fn(),
    }
    let scope = { item: { id: 1, label: 'HQ', canEdit: true, children: [{}, {}] }, canAdd: true }
    const TreeStub = {
      name: 'InfiniteTree',
      props: ['data', 'searchTerm'],
      emits: ['change'],
      setup(_, { slots, expose }) {
        expose({ ...tree })
        return () => h('div', { class: 'tree' }, slots.default?.(scope))
      },
    }
    const TreeItemStub = {
      name: 'TreeItem',
      props: ['location', 'canAdd'],
      emits: ['remove'],
      setup(_, { slots }) {
        return () =>
          h('div', { class: 'tree-item' }, [
            slots['edit-action']?.(),
            slots['item-add-action']?.(),
            slots['item-short-action']?.(),
          ])
      },
    }
    const slotStubs = {
      AdminPage: { name: 'AdminPage', template: '<div><slot /></div>' },
      InfiniteTree: TreeStub,
      TreeItem: TreeItemStub,
      MTooltip: { name: 'MTooltip', template: '<div><slot name="trigger" /><slot /></div>' },
      ExportButton: { name: 'ExportButton', template: '<div><slot name="trigger" /></div>' },
      FlotoConfirmModal: {
        name: 'FlotoConfirmModal',
        props: ['open', 'processing'],
        template: '<div><slot name="icon" /><slot name="message" /></div>',
      },
    }
    async function mountTree() {
      Object.values(tree).forEach((f) => f.mockClear())
      mockGetLocationsApi.mockResolvedValueOnce([{ id: 1 }])
      const wrapper = shallowMount(LocationList, { global: { stubs: slotStubs } })
      await flushPromises()
      return wrapper
    }
    beforeEach(() => {
      scope = { item: { id: 1, label: 'HQ', canEdit: true, children: [{}, {}] }, canAdd: true }
    })

    it('add-location link opens the drawer for a new root, by click and by keyboard', async () => {
      const wrapper = await mountTree()
      await wrapper.find('#add-location-btn').trigger('click')
      expect(wrapper.vm.editingItem).toEqual({})
      expect(wrapper.vm.parentItem).toBeNull()
      wrapper.vm.hideLocationDrawer()
      await wrapper.find('#add-location-btn').trigger('keydown', { key: 'Enter' })
      expect(wrapper.vm.editingItem).toEqual({})
    })

    it('re-order link opens the sort drawer for the root with the tree roots', async () => {
      const wrapper = await mountTree()
      await wrapper.find('#re-order-btn').trigger('click')
      expect(wrapper.vm.selectedParentNode).toEqual({
        name: 'Root',
        id: '-1',
        children: [{ id: 1 }],
      })
    })

    it('renders the export trigger and search icon slots', async () => {
      const wrapper = await mountTree()
      expect(wrapper.find('#export-btn').exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'InfiniteTree' }).props('data')).toEqual([{ id: 1 }])
    })

    it('edit action opens the drawer for the item, from link and button', async () => {
      const wrapper = await mountTree()
      const editBtn = wrapper.find('#edit-location-1-HQ').element.closest('.stub-MButton')
      editBtn.dispatchEvent(new Event('click'))
      expect(wrapper.vm.editingItem).toMatchObject({ id: 1 })
      expect(wrapper.vm.parentItem).toBeNull()
    })

    it('add-sub-location action opens the drawer under the item', async () => {
      const wrapper = await mountTree()
      wrapper
        .find('#add-sub-location-of-1-HQ')
        .element.closest('.stub-MButton')
        .dispatchEvent(new Event('click'))
      expect(wrapper.vm.editingItem).toEqual({})
      expect(wrapper.vm.parentItem).toMatchObject({ id: 1 })
    })

    it('reorder-sub-location action opens the sort drawer for the item', async () => {
      const wrapper = await mountTree()
      await wrapper.find('#reorder-sub-location').trigger('click')
      expect(wrapper.vm.selectedParentNode).toMatchObject({ id: 1 })
    })

    it('omits edit/add/reorder actions when the item cannot use them', async () => {
      scope = { item: { id: 2, label: 'X', canEdit: false, children: [] }, canAdd: false }
      const wrapper = await mountTree()
      expect(wrapper.find('#edit-location-2-X').exists()).toBe(false)
      expect(wrapper.find('#add-sub-location-of-2-X').exists()).toBe(false)
      expect(wrapper.find('#reorder-sub-location').exists()).toBe(false)
    })

    it('removing from a tree item asks for confirmation, cancel clears it', async () => {
      const wrapper = await mountTree()
      wrapper.findComponent({ name: 'TreeItem' }).vm.$emit('remove', { id: 1 })
      await wrapper.vm.$nextTick()
      const modal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
      expect(modal.props('open')).toBe(true)
      expect(wrapper.text()).toContain('confirm_delete')
      modal.vm.$emit('cancel')
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.archiveItemId).toBeNull()
      expect(modal.props('open')).toBe(false)
    })

    it('confirming the archive removes the node from the tree and refreshes locations', async () => {
      mockRemoveLocationApi.mockResolvedValueOnce({ id: 1 })
      const wrapper = await mountTree()
      wrapper.vm.handleRemoveNode({ id: 1 })
      wrapper.findComponent({ name: 'FlotoConfirmModal' }).vm.$emit('confirm')
      await flushPromises()
      expect(mockRemoveLocationApi).toHaveBeenCalledWith({ id: 1 })
      expect(tree.removeNode).toHaveBeenCalledWith(1)
      expect(wrapper.vm.archiveItemId).toBeNull()
      expect(wrapper.vm.archiveProcessing).toBe(false)
    })

    it('drawer events update the tree', async () => {
      const wrapper = await mountTree()
      const drawer = wrapper.findComponent({ name: 'LocationDrawer' })
      drawer.vm.$emit('add', { id: 5 }, null)
      expect(tree.appendChildNode).toHaveBeenCalledWith({ id: 5 })
      drawer.vm.$emit('update', { id: 5, name: 'n' })
      expect(tree.updateNode).toHaveBeenCalledWith(5, { id: 5, name: 'n' })
      drawer.vm.$emit('hide')
      expect(wrapper.vm.editingItem).toBeNull()
    })

    it('sort drawer events reorder children and root', async () => {
      const wrapper = await mountTree()
      const sort = wrapper.findComponent({ name: 'SortDrawer' })
      sort.vm.$emit('update-children', { id: 3 }, [{ id: 9 }])
      expect(tree.getNodeById).toHaveBeenCalledWith(3)
      expect(tree.replaceNodeChildren).toHaveBeenCalledWith({ id: 'node' }, [{ id: 9 }])
      sort.vm.$emit('update-root', [{ id: 7 }])
      expect(tree.removeAllNodes).toHaveBeenCalled()
      expect(tree.addRootNodes).toHaveBeenCalledWith([{ id: 7 }])
      sort.vm.selectedParentNode
      sort.vm.$emit('hide')
      expect(wrapper.vm.selectedParentNode).toBeNull()
    })

    it('typing in the search box and pressing enter filters the tree', async () => {
      const wrapper = await mountTree()
      const input = wrapper.findComponent({ name: 'MInput' })
      input.vm.$emit('update:modelValue', 'abc')
      input.vm.$emit('enterKey', { preventDefault: vi.fn(), stopPropagation: vi.fn() })
      await new Promise((r) => setTimeout(r, 0))
      await wrapper.vm.$nextTick()
      expect(wrapper.findComponent({ name: 'InfiniteTree' }).props('searchTerm')).toBe('abc')
    })

    it('tree change event is accepted without side effects', async () => {
      const wrapper = await mountTree()
      expect(() =>
        wrapper.findComponent({ name: 'InfiniteTree' }).vm.$emit('change', {})
      ).not.toThrow()
    })
  })
})
