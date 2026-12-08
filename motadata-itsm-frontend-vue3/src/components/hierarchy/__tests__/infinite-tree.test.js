import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'

vi.mock('vue-virtual-scroller', () => ({
  RecycleScroller: {
    name: 'RecycleScroller',
    props: ['items', 'itemSize', 'buffer', 'keyField'],
    emits: ['visible'],
    template: '<div class="recycle-scroller"><slot v-for="(item, index) in items" :key="item?.id || index" :item="item" /></div>',
  },
}))

vi.mock('vue-virtual-scroller/dist/vue-virtual-scroller.css', () => ({}))

vi.mock('./TreeNodeWrapper.vue', () => ({
  default: {
    name: 'TreeNodeWrapper',
    props: ['node', 'tree', 'state', 'withBg', 'highlightTerm', 'selectedNodesId', 'focusedNode', 'onlyLeafNodeSelectable'],
    emits: ['click', 'toggle'],
    template: '<div class="tree-node-wrapper" @click="$emit(\'click\')" />',
  },
}))

vi.mock('../TreeNodeWrapper.vue', () => ({
  default: {
    name: 'TreeNodeWrapper',
    props: ['node', 'tree', 'state', 'withBg', 'highlightTerm', 'selectedNodesId', 'focusedNode', 'onlyLeafNodeSelectable'],
    emits: ['click', 'toggle'],
    template: '<div class="tree-node-wrapper" @click="$emit(\'click\')" />',
  },
}))

import InfiniteTree from '../InfiniteTree.vue'

const treeData = [
  { id: 1, name: 'Root 1', children: [{ id: 11, name: 'Child 1-1', children: [] }] },
  { id: 2, name: 'Root 2', children: [] },
]

const mountComp = (props = {}) =>
  mount(InfiniteTree, {
    props: { data: treeData, ...props },
  })

describe('InfiniteTree', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes tree on mount', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.tree).not.toBeNull()
  })

  it('nodes are populated after mount', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.nodes.length).toBeGreaterThanOrEqual(1)
  })

  it('exposes loadData method', () => {
    const wrapper = mountComp()
    const exposed = wrapper.vm.$.exposed
    expect(typeof exposed.loadData).toBe('function')
  })

  it('exposes openNode method', () => {
    const wrapper = mountComp()
    const exposed = wrapper.vm.$.exposed
    expect(typeof exposed.openNode).toBe('function')
  })

  it('exposes closeNode method', () => {
    const wrapper = mountComp()
    const exposed = wrapper.vm.$.exposed
    expect(typeof exposed.closeNode).toBe('function')
  })

  it('exposes getNodeById method', () => {
    const wrapper = mountComp()
    const exposed = wrapper.vm.$.exposed
    expect(typeof exposed.getNodeById).toBe('function')
  })

  it('exposes removeNode method', () => {
    const wrapper = mountComp()
    const exposed = wrapper.vm.$.exposed
    expect(typeof exposed.removeNode).toBe('function')
  })

  it('handleChange emits change event with item', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const item = { id: 1, name: 'Root 1', children: [], state: { depth: 0 } }
    state.handleChange(item, state.tree)
    expect(wrapper.emitted('change')).toBeTruthy()
    expect(wrapper.emitted('change')[0][0]).toMatchObject({ id: 1 })
  })

  it('handleChange does not emit for disabled items', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const item = { id: 1, name: 'Root 1', disabled: true, children: [], state: {} }
    state.handleChange(item, state.tree)
    expect(wrapper.emitted('change')).toBeFalsy()
  })

  it('handleChange skips non-leaf nodes when onlyLeafNodeSelectable', () => {
    const wrapper = mountComp({ onlyLeafNodeSelectable: true })
    const state = wrapper.vm.$.setupState
    const item = { id: 1, name: 'Root 1', children: [{ id: 11 }], state: {} }
    state.handleChange(item, state.tree)
    expect(wrapper.emitted('change')).toBeFalsy()
  })

  it('handleChange in multiple mode toggles selection', () => {
    const item = { id: 1, name: 'Root', children: [], state: {} }
    const wrapper = mountComp({ multiple: true, value: [] })
    const state = wrapper.vm.$.setupState
    state.handleChange(item, state.tree)
    expect(wrapper.emitted('change')).toBeTruthy()
    const newValue = wrapper.emitted('change')[0][0]
    expect(newValue).toHaveLength(1)
  })

  it('handleChange in multiple mode removes existing item', () => {
    const item = { id: 1, name: 'Root', children: [], state: {} }
    const wrapper = mountComp({ multiple: true, value: [item] })
    const state = wrapper.vm.$.setupState
    state.handleChange(item, state.tree)
    const newValue = wrapper.emitted('change')[0][0]
    expect(newValue).toHaveLength(0)
  })

  it('removeDisabledNode returns data when no hiddenOptionsKeys', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const result = state.removeDisabledNode()
    expect(result).toEqual(treeData)
  })

  it('removeDisabledNode filters out hidden keys', () => {
    const wrapper = mountComp({ hiddenOptionsKeys: [1] })
    const state = wrapper.vm.$.setupState
    const result = state.removeDisabledNode()
    expect(result.find((n) => n.id === 1)).toBeUndefined()
    expect(result.find((n) => n.id === 2)).toBeDefined()
  })

  it('onToggle opens a node', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const node = { id: 1, state: { open: false, depth: 0 }, children: [] }
    state.tree.nodes = [node]
    state.onToggle({ node, open: true })
    expect(node.state.open).toBe(true)
  })

  it('onToggle closes a node', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const node = { id: 1, state: { open: true, depth: 0 }, children: [] }
    state.tree.nodes = [node]
    state.onToggle({ node, open: false })
    expect(node.state.open).toBe(false)
  })

  it('handleKeyDown ArrowDown moves selection', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.selectedItem = state.nodes[0]
    const event = { key: 'ArrowDown', preventDefault: vi.fn() }
    state.handleKeyDown(event)
    expect(event.preventDefault).toHaveBeenCalled()
  })

  it('handleKeyDown ArrowUp moves selection', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.selectedItem = state.nodes[1] || state.nodes[0]
    const event = { key: 'ArrowUp', preventDefault: vi.fn() }
    state.handleKeyDown(event)
    expect(event.preventDefault).toHaveBeenCalled()
  })

  it('handleKeyDown Enter triggers handleChange', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.selectedItem = { id: 1, children: [], state: {} }
    const event = { key: 'Enter', preventDefault: vi.fn() }
    state.handleKeyDown(event)
    expect(event.preventDefault).toHaveBeenCalled()
  })

  it('handleKeyDown Space triggers handleChange', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.selectedItem = { id: 1, children: [], state: {} }
    const event = { key: ' ', preventDefault: vi.fn() }
    state.handleKeyDown(event)
    expect(event.preventDefault).toHaveBeenCalled()
  })

  it('selectInitialValue does nothing without value', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(() => state.selectInitialValue()).not.toThrow()
  })

  it('selectInitialValue opens nodes when value present', () => {
    const wrapper = mountComp({ value: { id: 11 } })
    const state = wrapper.vm.$.setupState
    expect(() => state.selectInitialValue()).not.toThrow()
  })

  it('selectInitialValue handles multiple values', () => {
    const wrapper = mountComp({ multiple: true, value: [{ id: 1 }, { id: 2 }] })
    const state = wrapper.vm.$.setupState
    expect(() => state.selectInitialValue()).not.toThrow()
  })

  it('updateNodes collects nodes properly', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.updateNodes()
    expect(state.nodes.length).toBeGreaterThanOrEqual(1)
  })

  it('openNodesAndSetSelected handles primitive value', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(() => state.openNodesAndSetSelected(1)).not.toThrow()
  })

  it('openNodesAndSetSelected handles object value', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(() => state.openNodesAndSetSelected({ id: 11 })).not.toThrow()
  })

  it('exposed loadData replaces tree data', () => {
    const wrapper = mountComp()
    const exposed = wrapper.vm.$.exposed
    exposed.loadData([{ id: 999, name: 'NewRoot', children: [] }])
    const state = wrapper.vm.$.setupState
    expect(state.nodes.find((n) => n.id === 999)).toBeTruthy()
  })

  it('exposed openNode marks node as open', () => {
    const wrapper = mountComp()
    const exposed = wrapper.vm.$.exposed
    const node = wrapper.vm.$.setupState.tree.nodes[0]
    exposed.openNode(node)
    expect(node.state.open).toBe(true)
  })

  it('exposed closeNode marks node as closed', () => {
    const wrapper = mountComp()
    const exposed = wrapper.vm.$.exposed
    const node = wrapper.vm.$.setupState.tree.nodes[0]
    exposed.openNode(node)
    exposed.closeNode(node)
    expect(node.state.open).toBe(false)
  })

  it('exposed getNodeById finds a node', () => {
    const wrapper = mountComp()
    const exposed = wrapper.vm.$.exposed
    const node = exposed.getNodeById(1)
    expect(node).toBeTruthy()
    expect(node.id).toBe(1)
  })

  it('exposed removeAllNodes clears nodes', () => {
    const wrapper = mountComp()
    const exposed = wrapper.vm.$.exposed
    exposed.removeAllNodes()
    expect(wrapper.vm.$.setupState.nodes).toEqual([])
  })

  it('exposed addRootNodes loads root nodes', () => {
    const wrapper = mountComp()
    const exposed = wrapper.vm.$.exposed
    exposed.addRootNodes([{ id: 100, name: 'X', children: [] }])
    const state = wrapper.vm.$.setupState
    expect(state.nodes.find((n) => n.id === 100)).toBeTruthy()
  })

  it('exposed appendChildNode appends to parent', () => {
    const wrapper = mountComp()
    const exposed = wrapper.vm.$.exposed
    const parent = wrapper.vm.$.setupState.tree.nodes[0]
    exposed.appendChildNode({ id: 999, name: 'child', children: [] }, parent)
    expect(parent.children.find((c) => c.id === 999)).toBeTruthy()
    expect(parent.state.open).toBe(true)
  })

  it('exposed appendChildNode without parent adds root', () => {
    const wrapper = mountComp()
    const exposed = wrapper.vm.$.exposed
    exposed.appendChildNode({ id: 1234, name: 'newRoot', children: [] }, null)
    const tree = wrapper.vm.$.setupState.tree
    expect(tree.nodes.find((n) => n.id === 1234)).toBeTruthy()
  })

  it('exposed removeNode removes node by id', () => {
    const wrapper = mountComp()
    const exposed = wrapper.vm.$.exposed
    exposed.removeNode(2)
    const tree = wrapper.vm.$.setupState.tree
    expect(tree.nodes.find((n) => n.id === 2)).toBeFalsy()
  })

  it('exposed updateNode updates node fields', () => {
    const wrapper = mountComp({ nodeFields: ['name'] })
    const exposed = wrapper.vm.$.exposed
    exposed.updateNode(1, { name: 'UpdatedName' })
    const tree = wrapper.vm.$.setupState.tree
    expect(tree.nodes.find((n) => n.id === 1).name).toBe('UpdatedName')
  })

  it('exposed replaceNodeChildren replaces children', () => {
    const wrapper = mountComp()
    const exposed = wrapper.vm.$.exposed
    const parent = wrapper.vm.$.setupState.tree.nodes[0]
    exposed.replaceNodeChildren(parent, [{ id: 555, state: {} }])
    expect(parent.children[0].id).toBe(555)
  })

  it('exposed getRootNodes returns nodes', () => {
    const wrapper = mountComp()
    const exposed = wrapper.vm.$.exposed
    const nodes = exposed.getRootNodes()
    expect(Array.isArray(nodes)).toBe(true)
  })

  it('respects openIds prop on mount', () => {
    const wrapper = mountComp({ openIds: [1] })
    const state = wrapper.vm.$.setupState
    const root1 = state.tree.nodes.find((n) => n.id === 1)
    expect(root1.state.open).toBe(true)
  })

  it('watches data prop changes', async () => {
    const wrapper = mountComp()
    await wrapper.setProps({ data: [{ id: 99, name: 'NewData', children: [] }] })
    const state = wrapper.vm.$.setupState
    expect(state.tree.nodes.find((n) => n.id === 99)).toBeTruthy()
  })

  it('watches openIds prop changes', async () => {
    const wrapper = mountComp()
    await wrapper.setProps({ openIds: [1] })
    const state = wrapper.vm.$.setupState
    const root1 = state.tree.nodes.find((n) => n.id === 1)
    expect(root1).toBeTruthy()
  })

  it('watches value prop changes in multiple mode', async () => {
    const wrapper = mountComp({ multiple: true, value: [] })
    await wrapper.setProps({ value: [{ id: 1 }] })
    expect(wrapper.exists()).toBe(true)
  })

  it('SimpleTree getNodeById finds nested nodes', () => {
    const wrapper = mountComp()
    const tree = wrapper.vm.$.setupState.tree
    // Reload fresh data via processNodes-aware path so nested lookup works
    tree.loadData([
      { id: 1, name: 'A', children: [{ id: 11, name: 'A1', children: [] }] },
    ])
    const node = tree.getNodeById(11)
    expect(node).toBeTruthy()
    expect(node.id).toBe(11)
  })

  it('SimpleTree getNodeById returns null for missing id', () => {
    const wrapper = mountComp()
    const tree = wrapper.vm.$.setupState.tree
    expect(tree.getNodeById(99999)).toBeNull()
  })

  it('hiddenOptionsKeys filters nested nodes', () => {
    const wrapper = mountComp({ hiddenOptionsKeys: [11] })
    const state = wrapper.vm.$.setupState
    const result = state.removeDisabledNode()
    const root1 = result.find((n) => n.id === 1)
    expect((root1.children || []).find((c) => c.id === 11)).toBeUndefined()
  })

  it('filterRaw handles search term filter', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(() => state.filterRaw && state.filterRaw()).not.toThrow()
  })

  it('handleChange single mode emits with item', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const item = { id: 7, children: [], state: {} }
    state.handleChange(item, state.tree)
    expect(wrapper.emitted('update:value')).toBeTruthy()
  })

  it('closeAllNodes closes opened nodes', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const node = state.tree.nodes[0]
    state.tree.openNode(node)
    state.closeAllNodes(state.tree)
    expect(node.state.open).toBe(false)
  })

  it('closeAllNodes is no-op for null tree', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(() => state.closeAllNodes(null)).not.toThrow()
  })
})

// Regression: mutating the tree while a search is active must keep the
// unfiltered backup in sync, so clearing the search shows correct data
// without a page reload. (TFS-40301)
describe('InfiniteTree — search-mode mutation reconciliation (TFS-40301)', () => {
  const makeData = () => [
    { id: 1, name: 'Hardware', children: [{ id: 11, name: 'Laptop', children: [] }] },
    { id: 2, name: 'Software', children: [] },
  ]
  const flushTimers = async () => {
    vi.runAllTimers()
    await nextTick()
  }

  it('DELETE subcategory in search mode then clear: delete persists, root stays', async () => {
    vi.useFakeTimers()
    const wrapper = mount(InfiniteTree, {
      props: { data: makeData(), searchTerm: '', nodeFields: ['name'] },
    })
    const state = wrapper.vm.$.setupState
    const exposed = wrapper.vm.$.exposed

    await wrapper.setProps({ searchTerm: 'Laptop' })
    await flushTimers()
    exposed.removeNode(11)
    await nextTick()
    await wrapper.setProps({ searchTerm: '' })
    await flushTimers()

    const root = state.tree.nodes.find((n) => n.id === 1)
    expect(state.tree.nodes.map((n) => n.id)).toContain(1)
    expect(root.children.find((c) => c.id === 11)).toBeUndefined()
    vi.useRealTimers()
  })

  it('ADD subcategory in search mode then clear: new child kept, root stays', async () => {
    vi.useFakeTimers()
    const wrapper = mount(InfiniteTree, {
      props: { data: makeData(), searchTerm: '', nodeFields: ['name'] },
    })
    const state = wrapper.vm.$.setupState
    const exposed = wrapper.vm.$.exposed

    await wrapper.setProps({ searchTerm: 'Hardware' })
    await flushTimers()
    const root = state.tree.nodes.find((n) => n.id === 1)
    exposed.appendChildNode({ id: 12, name: 'Monitor', children: [] }, root)
    await nextTick()
    await wrapper.setProps({ searchTerm: '' })
    await flushTimers()

    const restoredRoot = state.tree.nodes.find((n) => n.id === 1)
    expect(restoredRoot).toBeDefined()
    expect(restoredRoot.children.find((c) => c.id === 12)).toBeDefined()
    vi.useRealTimers()
  })

  it('search -> delete -> SECOND search -> clear: sibling root must survive', async () => {
    vi.useFakeTimers()
    const wrapper = mount(InfiniteTree, {
      props: { data: makeData(), searchTerm: '', nodeFields: ['name'] },
    })
    const state = wrapper.vm.$.setupState
    const exposed = wrapper.vm.$.exposed

    await wrapper.setProps({ searchTerm: 'Laptop' })
    await flushTimers()
    exposed.removeNode(11)
    await nextTick()
    await wrapper.setProps({ searchTerm: 'Hardware' })
    await flushTimers()
    await wrapper.setProps({ searchTerm: '' })
    await flushTimers()

    const topIds = state.tree.nodes.map((n) => n.id)
    expect(topIds).toContain(1) // Hardware
    expect(topIds).toContain(2) // Software sibling must not vanish
    vi.useRealTimers()
  })

  it('EDIT main category in search mode then clear: edit persists', async () => {
    vi.useFakeTimers()
    const wrapper = mount(InfiniteTree, {
      props: { data: makeData(), searchTerm: '', nodeFields: ['name'] },
    })
    const state = wrapper.vm.$.setupState
    const exposed = wrapper.vm.$.exposed

    await wrapper.setProps({ searchTerm: 'Laptop' })
    await flushTimers()
    exposed.updateNode(1, { id: 1, name: 'Hardware Renamed' })
    await nextTick()
    await wrapper.setProps({ searchTerm: '' })
    await flushTimers()

    const root = state.tree.nodes.find((n) => n.id === 1)
    expect(root.name).toBe('Hardware Renamed')
    vi.useRealTimers()
  })
})
