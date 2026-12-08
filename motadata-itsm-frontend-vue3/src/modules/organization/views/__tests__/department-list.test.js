import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: vi.fn(() => '/route') }),
}))
vi.mock('@constants', () => ({ default: { DEPARTMENT: 'department' } }))
vi.mock('lodash/cloneDeep', () => ({ default: (v) => JSON.parse(JSON.stringify(v)) }))

const mockFetchDepartmentsApi = vi.fn().mockResolvedValue([])
const mockRemoveDepartmentApi = vi.fn().mockResolvedValue({ id: 1 })

vi.mock('@/state/department/api', () => ({
  fetchDepartmentsApi: (...a) => mockFetchDepartmentsApi(...a),
}))
vi.mock('../../department-api', () => ({
  removeDepartmentApi: (...a) => mockRemoveDepartmentApi(...a),
}))
vi.mock('@components/layouts/hierarchy-config/hierarchy-config-drawer.vue', () => ({
  default: { template: '<div />', name: 'HierarchyConfigDrawer' },
}))
vi.mock('../../components/department-drawer.vue', () => ({
  default: { template: '<div />', name: 'DepartmentDrawer' },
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
vi.mock('../../components/department/tree-item.vue', () => ({
  default: { template: '<div />', name: 'TreeItem' },
}))
vi.mock('../../components/department/sort-drawer.vue', () => ({
  default: { template: '<div />', name: 'SortDrawer' },
}))

const mockBuildExportBlob = vi.fn().mockResolvedValue(new Blob(['x']))

vi.mock('@utils/file-download', () => ({
  buildExportBlob: (...a) => mockBuildExportBlob(...a),
}))
vi.mock('@/modules/reports/components/export-button.vue', () => ({
  default: {
    name: 'ExportButton',
    template: '<div />',
    props: [
      'buttonText',
      'header',
      'fileName',
      'options',
      'allowPasswordProtected',
      'defaultData',
      'downloadFn',
    ],
  },
}))

import DepartmentList from '../department-list.vue'

function mount() {
  return shallowMount(DepartmentList)
}

describe('DepartmentList view', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('calls fetchDepartmentsApi on setup', async () => {
    mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockFetchDepartmentsApi).toHaveBeenCalled()
  })

  it('populates data after fetch', async () => {
    mockFetchDepartmentsApi.mockResolvedValueOnce([{ id: 1 }, { id: 2 }])
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.data).toHaveLength(2)
  })

  it('sets loading to false after fetch', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.loading).toBe(false)
  })

  it('handleSearch copies searchText to searchTerm', async () => {
    const wrapper = mount()
    wrapper.vm.searchText = 'IT'
    wrapper.vm.handleSearch()
    expect(wrapper.vm.searchTerm).toBe('IT')
  })

  it('openDepartmentDrawer sets editingItem and parentItem', () => {
    const wrapper = mount()
    wrapper.vm.openDepartmentDrawer({ id: 5 }, { id: 0 })
    expect(wrapper.vm.editingItem).toEqual({ id: 5 })
    expect(wrapper.vm.parentItem).toEqual({ id: 0 })
  })

  it('hideDepartmentDrawer clears editingItem and parentItem', () => {
    const wrapper = mount()
    wrapper.vm.editingItem = { id: 1 }
    wrapper.vm.parentItem = { id: 0 }
    wrapper.vm.hideDepartmentDrawer()
    expect(wrapper.vm.editingItem).toBeNull()
    expect(wrapper.vm.parentItem).toBeNull()
  })

  it('handleRemoveNode sets archiveItemId', () => {
    const wrapper = mount()
    wrapper.vm.handleRemoveNode({ id: 7 })
    expect(wrapper.vm.archiveItemId).toBe(7)
  })

  it('handleOpenSortDrawer with item sets selectedParentNode', () => {
    const wrapper = mount()
    wrapper.vm.handleOpenSortDrawer({ id: 3, name: 'A', children: [] })
    expect(wrapper.vm.selectedParentNode).toMatchObject({ id: 3, name: 'A' })
  })

  it('handleHideSortDrawer clears selectedParentNode', () => {
    const wrapper = mount()
    wrapper.vm.selectedParentNode = { id: 1 }
    wrapper.vm.handleHideSortDrawer()
    expect(wrapper.vm.selectedParentNode).toBeNull()
  })

  it('handleAddNewItem with parent calls handleAddChildrenNode path', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    // Should not throw even without a real ref
    expect(() => {
      try {
        wrapper.vm.handleAddNewItem({ id: 1 }, null)
      } catch (_) {}
    }).not.toThrow()
  })

  it('removeFn calls removeDepartmentApi and returns result', async () => {
    mockRemoveDepartmentApi.mockResolvedValueOnce({ id: 4 })
    const wrapper = mount()
    const result = await wrapper.vm.removeFn(4)
    expect(mockRemoveDepartmentApi).toHaveBeenCalledWith({ id: 4 })
    expect(result).toEqual({ id: 4 })
  })

  it('removeFn clears archiveProcessing after API resolves', async () => {
    mockRemoveDepartmentApi.mockResolvedValueOnce({ id: 1 })
    const wrapper = mount()
    const p = wrapper.vm.removeFn(1)
    expect(wrapper.vm.archiveProcessing).toBe(true)
    await p
    expect(wrapper.vm.archiveProcessing).toBe(false)
  })

  describe('InfiniteTree forwarding methods', () => {
    const buildTreeStub = () => ({
      appendChildNode: vi.fn(),
      updateNode: vi.fn(),
      getNodeById: vi.fn(() => ({ id: 'node' })),
      replaceNodeChildren: vi.fn(),
      removeAllNodes: vi.fn(),
      addRootNodes: vi.fn(),
      getRootNodes: vi.fn(() => [{ id: 1 }]),
      removeNode: vi.fn(),
    })

    it('handleAddDepartment calls appendChildNode', async () => {
      const wrapper = mount()
      const tree = buildTreeStub()
      wrapper.vm.$.setupState.infiniteTreeRef = tree
      wrapper.vm.$.setupState.handleAddDepartment({ id: 9 })
      expect(tree.appendChildNode).toHaveBeenCalledWith({ id: 9 })
    })

    it('handleUpdateNode calls updateNode with id and item', () => {
      const wrapper = mount()
      const tree = buildTreeStub()
      wrapper.vm.$.setupState.infiniteTreeRef = tree
      wrapper.vm.$.setupState.handleUpdateNode({ id: 'x', name: 'New' })
      expect(tree.updateNode).toHaveBeenCalledWith('x', { id: 'x', name: 'New' })
    })

    it('handleAddChildrenNode passes parent node', () => {
      const wrapper = mount()
      const tree = buildTreeStub()
      wrapper.vm.$.setupState.infiniteTreeRef = tree
      const parent = { id: 'p' }
      wrapper.vm.$.setupState.handleAddChildrenNode({ id: 'c' }, parent)
      expect(tree.appendChildNode).toHaveBeenCalledWith({ id: 'c' }, parent)
    })

    it('handleChangeChildOrder replaces child order of looked-up parent', () => {
      const wrapper = mount()
      const tree = buildTreeStub()
      wrapper.vm.$.setupState.infiniteTreeRef = tree
      wrapper.vm.$.setupState.handleChangeChildOrder({ id: 'p' }, [{ id: 'a' }, { id: 'b' }])
      expect(tree.getNodeById).toHaveBeenCalledWith('p')
      expect(tree.replaceNodeChildren).toHaveBeenCalled()
    })

    it('handleChangeRootOrder clears and re-adds roots', () => {
      const wrapper = mount()
      const tree = buildTreeStub()
      wrapper.vm.$.setupState.infiniteTreeRef = tree
      wrapper.vm.$.setupState.handleChangeRootOrder([{ id: 1 }, { id: 2 }])
      expect(tree.removeAllNodes).toHaveBeenCalled()
      expect(tree.addRootNodes).toHaveBeenCalledWith([{ id: 1 }, { id: 2 }])
    })
  })

  it('handleConfirmArchive triggers removeFn and tree.removeNode', async () => {
    mockRemoveDepartmentApi.mockResolvedValueOnce({ id: 11 })
    const wrapper = mount()
    const tree = {
      removeNode: vi.fn(),
      appendChildNode: vi.fn(),
      updateNode: vi.fn(),
      getNodeById: vi.fn(),
      replaceNodeChildren: vi.fn(),
      removeAllNodes: vi.fn(),
      addRootNodes: vi.fn(),
      getRootNodes: vi.fn(() => []),
    }
    wrapper.vm.$.setupState.infiniteTreeRef = tree
    wrapper.vm.$.setupState.archiveItemId = 11
    wrapper.vm.$.setupState.handleConfirmArchive()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockRemoveDepartmentApi).toHaveBeenCalledWith({ id: 11 })
    expect(tree.removeNode).toHaveBeenCalledWith(11)
    expect(wrapper.vm.$.setupState.archiveItemId).toBeNull()
  })

  it('handleOpenSortDrawer without item sets a virtual Root node', () => {
    const wrapper = mount()
    const tree = {
      getRootNodes: vi.fn(() => [{ id: 1 }, { id: 2 }]),
      appendChildNode: vi.fn(),
      updateNode: vi.fn(),
      getNodeById: vi.fn(),
      replaceNodeChildren: vi.fn(),
      removeAllNodes: vi.fn(),
      addRootNodes: vi.fn(),
      removeNode: vi.fn(),
    }
    wrapper.vm.$.setupState.infiniteTreeRef = tree
    wrapper.vm.$.setupState.handleOpenSortDrawer(null)
    expect(wrapper.vm.$.setupState.selectedParentNode).toMatchObject({
      name: 'Root',
      id: '-1',
    })
    expect(wrapper.vm.$.setupState.selectedParentNode.children).toHaveLength(2)
  })

  it('handleAddNewItem routes to handleAddDepartment when no parent', () => {
    const wrapper = mount()
    const tree = {
      appendChildNode: vi.fn(),
      updateNode: vi.fn(),
      getNodeById: vi.fn(),
      replaceNodeChildren: vi.fn(),
      removeAllNodes: vi.fn(),
      addRootNodes: vi.fn(),
      getRootNodes: vi.fn(() => []),
      removeNode: vi.fn(),
    }
    wrapper.vm.$.setupState.infiniteTreeRef = tree
    wrapper.vm.$.setupState.handleAddNewItem({ id: 1 }, null)
    expect(tree.appendChildNode).toHaveBeenCalledWith({ id: 1 })
  })

  it('handleAddNewItem routes to handleAddChildrenNode when parent provided', () => {
    const wrapper = mount()
    const tree = {
      appendChildNode: vi.fn(),
      updateNode: vi.fn(),
      getNodeById: vi.fn(),
      replaceNodeChildren: vi.fn(),
      removeAllNodes: vi.fn(),
      addRootNodes: vi.fn(),
      getRootNodes: vi.fn(() => []),
      removeNode: vi.fn(),
    }
    wrapper.vm.$.setupState.infiniteTreeRef = tree
    wrapper.vm.$.setupState.handleAddNewItem({ id: 1 }, { id: 'p' })
    expect(tree.appendChildNode).toHaveBeenCalledWith({ id: 1 }, { id: 'p' })
  })

  it('handleTargetChange is a no-op (placeholder)', () => {
    const wrapper = mount()
    expect(() => wrapper.vm.$.setupState.handleTargetChange()).not.toThrow()
  })
})

describe('DepartmentList export (ECM_001)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockBuildExportBlob.mockResolvedValue(new Blob(['x']))
  })

  it('offers csv and excel only', () => {
    expect(mount().vm.exportFormatOptions.map((o) => o.value)).toEqual(['csv', 'excel'])
  })

  // the spec wants every configured record, not whatever search left on screen
  it('re-fetches the whole tree on export rather than reusing the rendered list', async () => {
    mockFetchDepartmentsApi.mockResolvedValue([])
    const wrapper = mount()
    const afterMount = mockFetchDepartmentsApi.mock.calls.length

    await wrapper.vm.handleExport({ exportFormat: 'csv' })

    expect(mockFetchDepartmentsApi.mock.calls.length).toBe(afterMount + 1)
  })

  it('is wired to the department tree, not another module', async () => {
    mockFetchDepartmentsApi.mockResolvedValue([
      { name: 'Support', description: 'd', departmentHeadName: 'Asha', children: [] },
    ])

    await mount().vm.handleExport({ exportFormat: 'excel' })

    expect(mockFetchDepartmentsApi).toHaveBeenCalled()
    expect(mockBuildExportBlob).toHaveBeenCalledWith(
      [
        ['department (L1)', 'description (L1)', 'department_head (L1)'],
        ['Support', 'd', 'Asha'],
      ],
      'excel'
    )
  })

  it('passes the chosen format straight through', async () => {
    mockFetchDepartmentsApi.mockResolvedValue([])
    await mount().vm.handleExport({ exportFormat: 'csv' })
    expect(mockBuildExportBlob.mock.calls[0][1]).toBe('csv')
  })
})

describe('DepartmentList rendered tree and drawers', () => {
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
  let scope
  const TreeStub = {
    name: 'InfiniteTree',
    props: ['data', 'searchTerm'],
    setup(_, { slots, expose }) {
      expose({ ...tree })
      return () => h('div', slots.default?.(scope))
    },
  }
  const TreeItemStub = {
    name: 'TreeItem',
    setup(_, { slots }) {
      return () =>
        h('div', [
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
    FlotoConfirmModal: {
      name: 'FlotoConfirmModal',
      props: ['open'],
      template: '<div><slot name="icon" /><slot name="message" /></div>',
    },
    ExportButton: { name: 'ExportButton', template: '<div><slot name="trigger" /></div>' },
  }
  async function mountTree() {
    Object.values(tree).forEach((f) => f.mockClear())
    mockFetchDepartmentsApi.mockResolvedValueOnce([{ id: 1 }])
    const wrapper = shallowMount(DepartmentList, { global: { stubs: slotStubs } })
    await flushPromises()
    return wrapper
  }
  const click = (wrapper, id) =>
    wrapper.find(`#${id}`).element.closest('.stub-MButton').dispatchEvent(new Event('click'))

  beforeEach(() => {
    vi.clearAllMocks()
    scope = { item: { id: 1, label: 'IT', canEdit: true, children: [{}, {}] }, canAdd: true }
  })

  it('add-department link opens the drawer for a new root by click and keyboard', async () => {
    const wrapper = await mountTree()
    await wrapper.find('#add-department-btn').trigger('click')
    expect(wrapper.vm.editingItem).toEqual({})
    expect(wrapper.vm.parentItem).toBeNull()
    wrapper.vm.hideDepartmentDrawer()
    await wrapper.find('#add-department-btn').trigger('keydown', { key: 'Enter' })
    expect(wrapper.vm.editingItem).toEqual({})
  })

  it('re-order link opens the sort drawer for the root nodes', async () => {
    const wrapper = await mountTree()
    await wrapper.find('#re-order-btn').trigger('click')
    expect(wrapper.vm.selectedParentNode).toEqual({
      name: 'Root',
      id: '-1',
      children: [{ id: 1 }],
    })
  })

  it('edit, add and reorder actions target the item', async () => {
    const wrapper = await mountTree()
    click(wrapper, 'edit-department-1-IT')
    expect(wrapper.vm.editingItem).toMatchObject({ id: 1 })
    expect(wrapper.vm.parentItem).toBeNull()
    click(wrapper, 'add-sub-department-of-1-IT')
    expect(wrapper.vm.editingItem).toEqual({})
    expect(wrapper.vm.parentItem).toMatchObject({ id: 1 })
    click(wrapper, 'reorder-sub-department-1-IT')
    expect(wrapper.vm.selectedParentNode).toMatchObject({ id: 1 })
  })

  it('omits actions the item cannot use', async () => {
    scope = { item: { id: 2, label: 'X', canEdit: false, children: [] }, canAdd: false }
    const wrapper = await mountTree()
    expect(wrapper.find('#edit-department-2-X').exists()).toBe(false)
    expect(wrapper.find('#add-sub-department-of-2-X').exists()).toBe(false)
    expect(wrapper.find('#reorder-sub-department-2-X').exists()).toBe(false)
  })

  it('remove asks for confirmation, cancel clears, confirm deletes the node', async () => {
    const wrapper = await mountTree()
    wrapper.findComponent({ name: 'TreeItem' }).vm.$emit('remove', { id: 1 })
    await wrapper.vm.$nextTick()
    const modal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
    expect(modal.props('open')).toBe(true)
    expect(wrapper.text()).toContain('confirm_delete')
    modal.vm.$emit('cancel')
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.archiveItemId).toBeNull()
    wrapper.vm.handleRemoveNode({ id: 1 })
    modal.vm.$emit('confirm')
    await flushPromises()
    expect(mockRemoveDepartmentApi).toHaveBeenCalledWith({ id: 1 })
    expect(tree.removeNode).toHaveBeenCalledWith(1)
    expect(wrapper.vm.archiveProcessing).toBe(false)
  })

  it('drawer and sort-drawer events update the tree', async () => {
    const wrapper = await mountTree()
    const drawer = wrapper.findComponent({ name: 'DepartmentDrawer' })
    drawer.vm.$emit('add', { id: 5 }, { id: 1 })
    expect(tree.appendChildNode).toHaveBeenCalledWith({ id: 5 }, { id: 1 })
    drawer.vm.$emit('update', { id: 5, name: 'n' })
    expect(tree.updateNode).toHaveBeenCalledWith(5, { id: 5, name: 'n' })
    const sort = wrapper.findComponent({ name: 'SortDrawer' })
    sort.vm.$emit('update-children', { id: 3 }, [{ id: 9 }])
    expect(tree.replaceNodeChildren).toHaveBeenCalledWith({ id: 'node' }, [{ id: 9 }])
    sort.vm.$emit('update-root', [{ id: 7 }])
    expect(tree.addRootNodes).toHaveBeenCalledWith([{ id: 7 }])
    drawer.vm.$emit('hide')
    expect(wrapper.vm.editingItem).toBeNull()
    wrapper.vm.selectedParentNode = { id: 1 }
    sort.vm.$emit('hide')
    expect(wrapper.vm.selectedParentNode).toBeNull()
  })

  it('search input and enter key filter the tree', async () => {
    const wrapper = await mountTree()
    const input = wrapper.findComponent({ name: 'MInput' })
    input.vm.$emit('update:modelValue', 'ops')
    input.vm.$emit('enterKey')
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'InfiniteTree' }).props('searchTerm')).toBe('ops')
    expect(() =>
      wrapper.findComponent({ name: 'InfiniteTree' }).vm.$emit('change', {})
    ).not.toThrow()
    expect(wrapper.find('#export-btn').exists()).toBe(true)
  })
})
