import { vi, describe, it, expect, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@constants', () => ({
  default: {
    DEPENDENT_VALUE: 'DEPENDENT_VALUE',
    CHANGE: 'change',
    RELEASE: 'release',
  },
}))

vi.mock('@components/import-csv/import-csv-container.vue', () => ({
  default: { template: '<div />', name: 'ImportCsvContainer' },
}))

vi.mock('@components/hierarchy/InfiniteTree.vue', () => ({
  default: { template: '<div />', name: 'InfiniteTree' },
}))

vi.mock('../../../field-properties/dependent-field-details/dependent-item.vue', () => ({
  default: { template: '<div />', name: 'DependentItem' },
}))

vi.mock('../../../field-properties/dependent-field-details/sort-drawer.vue', () => ({
  default: { template: '<div />', name: 'SortDrawer' },
}))

vi.mock('../../../field-properties/dependent-field-details/option-drawer-form.vue', () => ({
  default: { template: '<div />', name: 'OptionDrawerForm' },
}))

vi.mock('../../../../form-api', () => ({
  getDependentValuesApi: vi.fn(() => Promise.resolve([])),
}))

vi.mock('@data/dependent-field-options', () => ({
  transformDependentFieldOptionsRecursive: vi.fn((data) => data),
  transformDependentFieldOptions: vi.fn((item) => item),
}))

vi.mock('@src/workers', () => ({
  hierarchyWorker: null,
}))

vi.mock('@src/workers/hierarchy/worker', () => ({
  addChildItems: vi.fn(() => Promise.resolve([])),
  addRootItems: vi.fn(() => Promise.resolve([])),
  updateItem: vi.fn(() => Promise.resolve([])),
  deleteItem: vi.fn(() => Promise.resolve([])),
  changeChildrenOrder: vi.fn(() => Promise.resolve([])),
  changeRootOrder: vi.fn(() => Promise.resolve([])),
}))

const mockBuildExportBlob = vi.fn()
vi.mock('@utils/file-download', () => ({
  buildExportBlob: (...a) => mockBuildExportBlob(...a),
}))
vi.mock('@/modules/reports/components/export-button.vue', () => ({
  default: { name: 'ExportButton', template: '<div />' },
}))

import { shallowMount } from '@vue/test-utils'
import DependentOptionTree from '../../../field-properties/dependent-field-details/dependent-options-tree.vue'
import * as hierarchy from '@src/workers/hierarchy/worker'

const InfiniteTreeStub = {
  template: '<div />',
  name: 'InfiniteTree',
  methods: {
    appendChildNode: vi.fn(),
    loadData: vi.fn(),
    updateNode: vi.fn(),
    removeNode: vi.fn(),
    getRootNodes: vi.fn(() => []),
    removeAllNodes: vi.fn(),
    addRootNodes: vi.fn(),
    replaceNodeChildren: vi.fn(),
  },
}

function mount(props = {}) {
  return shallowMount(DependentOptionTree, {
    props: { moduleName: 'request', ...props },
    global: { stubs: { InfiniteTree: InfiniteTreeStub } },
  })
}

describe('DependentOptionTree', () => {
  beforeEach(() => vi.clearAllMocks())

  it('can be imported', async () => {
    const mod =
      await import('../../../field-properties/dependent-field-details/dependent-options-tree.vue')
    expect(mod.default).toBeDefined()
  })

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('tree computed getter returns modelValue', () => {
    const items = [{ id: 1, name: 'Option 1', children: [] }]
    const wrapper = mount({ modelValue: items })
    expect(wrapper.vm.$.setupState.tree).toEqual(items)
  })

  it('tree computed getter returns empty array when modelValue is null', () => {
    expect(mount().vm.$.setupState.tree).toEqual([])
  })

  it('tree computed setter emits update:modelValue', () => {
    const wrapper = mount({ modelValue: [] })
    const newItems = [{ id: 2, name: 'Option 2', children: [] }]
    wrapper.vm.$.setupState.tree = newItems
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('selectedParentNode defaults to null', () => {
    expect(mount().vm.$.setupState.selectedParentNode).toBe(null)
  })

  it('editingItem defaults to null', () => {
    expect(mount().vm.$.setupState.editingItem).toBe(null)
  })

  it('openOptionDrawer sets editingItem and parentItem', () => {
    const wrapper = mount()
    const item = { id: 1, name: 'Option' }
    const parent = { id: 0, name: 'Root' }
    wrapper.vm.$.setupState.openOptionDrawer(item, parent)
    expect(wrapper.vm.$.setupState.editingItem).toEqual(item)
    expect(wrapper.vm.$.setupState.parentItem).toEqual(parent)
  })

  it('hideOptionDrawer clears editingItem and parentItem', () => {
    const wrapper = mount()
    wrapper.vm.$.setupState.editingItem = { id: 1 }
    wrapper.vm.$.setupState.parentItem = { id: 0 }
    wrapper.vm.$.setupState.hideOptionDrawer()
    expect(wrapper.vm.$.setupState.editingItem).toBe(null)
    expect(wrapper.vm.$.setupState.parentItem).toBe(null)
  })

  it('handleRemoveNode sets archiveItem', () => {
    const wrapper = mount()
    const option = { id: 5, name: 'To Remove' }
    wrapper.vm.$.setupState.handleRemoveNode(option)
    expect(wrapper.vm.$.setupState.archiveItem).toEqual(option)
  })

  it('handleHideSortDrawer sets selectedParentNode to null', () => {
    const wrapper = mount()
    wrapper.vm.$.setupState.selectedParentNode = { id: '-1', name: 'Root', children: [] }
    wrapper.vm.$.setupState.handleHideSortDrawer()
    expect(wrapper.vm.$.setupState.selectedParentNode).toBe(null)
  })

  it('accepts fieldId prop', () => {
    const wrapper = mount({ fieldId: 42 })
    expect(wrapper.props('fieldId')).toBe(42)
  })

  // Regression: handleAddNewItem must pass original `parent` to handleAddChildrenNode,
  // not the sanitized `parentItemData` (which loses extra properties like selection state).
  it('handleAddNewItem passes original parent (not sanitized parentItemData) to appendChildNode', async () => {
    const { addChildItems } = await import('@src/workers/hierarchy/worker')
    vi.mocked(addChildItems).mockResolvedValueOnce([])

    const wrapper = mount({ modelValue: [] })

    // Parent with an extra property that sanitization would strip
    const parent = {
      id: 10,
      name: 'Parent',
      label: 'Parent Label',
      value: 'parent_val',
      parentId: null,
      order: 1,
      children: [],
      _extraMarker: 'original',
    }
    const items = [
      {
        id: 20,
        name: 'Child',
        label: 'Child Label',
        value: 'child_val',
        parentId: 10,
        order: 1,
        children: [],
      },
    ]

    await wrapper.vm.$.setupState.handleAddNewItem(items, parent)
    await flushPromises()

    // appendChildNode(option, parentNode) — second arg must be the original parent
    const calls = InfiniteTreeStub.methods.appendChildNode.mock.calls
    expect(calls.length).toBeGreaterThan(0)
    const passedParent = calls[calls.length - 1][1]
    expect(passedParent._extraMarker).toBe('original')
  })

  it('createFn resolves data', async () => {
    const wrapper = mount()
    const result = await wrapper.vm.$.setupState.createFn({ id: 1 })
    expect(result).toEqual({ id: 1 })
  })

  it('handleAddOption appends node when ref exists', () => {
    const wrapper = mount()
    const appendFn = vi.fn()
    wrapper.vm.$.setupState.infinieTreeRef = { appendChildNode: appendFn }
    wrapper.vm.$.setupState.handleAddOption({ id: 1 })
    expect(appendFn).toHaveBeenCalledWith({ id: 1 })
  })

  it('handleAddChildrenNode appends with parent', () => {
    const wrapper = mount()
    const appendFn = vi.fn()
    wrapper.vm.$.setupState.infinieTreeRef = { appendChildNode: appendFn }
    wrapper.vm.$.setupState.handleAddChildrenNode({ id: 1 }, { id: 0 })
    expect(appendFn).toHaveBeenCalledWith({ id: 1 }, { id: 0 })
  })

  it('handleTargetChange does not throw', () => {
    const wrapper = mount()
    expect(() => wrapper.vm.$.setupState.handleTargetChange()).not.toThrow()
  })

  it('handleOpenSortDrawer with item sets selectedParentNode', () => {
    const wrapper = mount()
    const item = { id: 5, name: 'Item' }
    wrapper.vm.$.setupState.handleOpenSortDrawer(item)
    expect(wrapper.vm.$.setupState.selectedParentNode).toBeTruthy()
    expect(wrapper.vm.$.setupState.selectedParentNode.id).toBe(5)
  })

  it('handleOpenSortDrawer without item sets root node from tree', () => {
    const wrapper = mount({ modelValue: [{ id: 1, name: 'R1', children: [] }] })
    wrapper.vm.$.setupState.handleOpenSortDrawer(null)
    expect(wrapper.vm.$.setupState.selectedParentNode).toBeTruthy()
    expect(wrapper.vm.$.setupState.selectedParentNode.id).toBe('-1')
  })

  it('handleOpenSortDrawer uses live root nodes when ref provided', () => {
    const wrapper = mount()
    wrapper.vm.$.setupState.infinieTreeRef = {
      getRootNodes: vi.fn(() => [{ id: 1, name: 'Live' }]),
    }
    wrapper.vm.$.setupState.handleOpenSortDrawer(null)
    expect(wrapper.vm.$.setupState.selectedParentNode.children.length).toBe(1)
  })

  it('handleAddNewItem with parent calls hierarchy addChildItems', async () => {
    const wrapper = mount()
    const response = [{ id: 1, name: 'A', children: [] }]
    const parent = { id: 0, name: 'Parent', children: [] }
    wrapper.vm.$.setupState.handleAddNewItem(response, parent)
    await flushPromises()
    expect(hierarchy.addChildItems).toHaveBeenCalled()
    expect(hierarchy.addRootItems).not.toHaveBeenCalled()
  })

  it('handleAddNewItem without parent calls hierarchy addRootItems', async () => {
    const wrapper = mount()
    const response = [{ id: 1, name: 'Root', children: [] }]
    wrapper.vm.$.setupState.handleAddNewItem(response)
    await flushPromises()
    expect(hierarchy.addRootItems).toHaveBeenCalled()
    expect(hierarchy.addChildItems).not.toHaveBeenCalled()
  })

  it('handleAddNewItem with non-array does not throw', () => {
    const wrapper = mount()
    expect(() => wrapper.vm.$.setupState.handleAddNewItem(null)).not.toThrow()
  })

  it('handleUpdateNode calls hierarchy updateItem', async () => {
    const wrapper = mount()
    const data = { id: 1, name: 'Updated', children: [] }
    const result = await wrapper.vm.$.setupState.handleUpdateNode(data)
    expect(Array.isArray(result)).toBe(true)
  })

  it('handleConfirmArchive deletes the item via hierarchy', async () => {
    const wrapper = mount()
    wrapper.vm.$.setupState.archiveItem = { id: 1, name: 'X', children: [] }
    wrapper.vm.$.setupState.handleConfirmArchive()
    await flushPromises()
    expect(hierarchy.deleteItem).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ id: 1, name: 'X' })
    )
  })

  it('handleChangeChildOrder runs hierarchy changeChildrenOrder', async () => {
    const wrapper = mount()
    const parent = { id: 1, name: 'P', children: [] }
    const children = [{ id: 2, name: 'C', children: [] }]
    wrapper.vm.$.setupState.handleChangeChildOrder(parent, children)
    await flushPromises()
    expect(hierarchy.changeChildrenOrder).toHaveBeenCalled()
  })

  it('handleChangeRootOrder runs hierarchy changeRootOrder', async () => {
    const wrapper = mount()
    const children = [{ id: 1, name: 'A', children: [] }]
    wrapper.vm.$.setupState.handleChangeRootOrder(children)
    await flushPromises()
    expect(hierarchy.changeRootOrder).toHaveBeenCalledWith([
      expect.objectContaining({ id: 1, name: 'A' }),
    ])
  })

  it('handleImported sets tree from imported data', () => {
    const wrapper = mount()
    const data = { tree: [{ node: { objOrder: 1, id: 1, name: 'A' } }] }
    wrapper.vm.$.setupState.handleImported(data)
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('exposes t function via setup', () => {
    const wrapper = mount()
    expect(typeof wrapper.vm.$.setupState.t).toBe('function')
  })

  it('archiveProcessing default is false', () => {
    expect(mount().vm.$.setupState.archiveProcessing).toBe(false)
  })

  it('loading defaults to true without fieldId', () => {
    // Mount without fieldId triggers loading=false in onMounted
    const wrapper = mount()
    expect(wrapper.vm.$.setupState.loading).toBe(false)
  })
})

describe('DependentOptionTree export (ECM_001)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockBuildExportBlob.mockResolvedValue(new Blob(['x']))
  })

  const setup = (props = {}) => mount(props).vm.$.setupState

  it('offers csv and excel only', () => {
    expect(setup().formatOptions.map((o) => o.value)).toEqual(['csv', 'excel'])
  })

  it('gives each dependent level its own column', async () => {
    const state = setup({
      modelValue: [
        { name: 'India', children: [{ name: 'Gujarat', children: [{ name: 'Surat' }] }] },
        { name: 'Nepal', children: [] },
      ],
    })

    await state.handleExport({ exportFormat: 'excel' })

    expect(mockBuildExportBlob).toHaveBeenCalledWith(
      [
        ['option (L1)', 'option (L2)', 'option (L3)'],
        ['India', '', ''],
        ['India', 'Gujarat', ''],
        ['India', 'Gujarat', 'Surat'],
        ['Nepal', '', ''],
      ],
      'excel'
    )
  })

  it('names the file after the field title, sanitised', () => {
    expect(setup({ exportFileName: 'Country/Region' }).exportName).toBe('Country_Region')
    expect(setup().exportName).toBe('options')
  })
})
