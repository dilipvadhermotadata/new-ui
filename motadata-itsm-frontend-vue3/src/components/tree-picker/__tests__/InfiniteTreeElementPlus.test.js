import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('./VirtualTree.vue', () => ({
  default: {
    name: 'VirtualTree',
    template: '<div class="virtual-tree-stub"></div>',
    props: ['data', 'height', 'itemHeight', 'expandedKeys', 'selectedKeys', 'multiple', 'searchTerm', 'value', 'keyField', 'labelField', 'childrenField', 'autoExpandToSelection', 'disabled'],
    methods: {
      focus: vi.fn(),
      moveFocus: vi.fn(),
      getFocusedItem: vi.fn(() => ({ id: 1 })),
      selectFocusedItem: vi.fn(),
      toggleFocusedItem: vi.fn(),
      handleArrowLeft: vi.fn(),
      handleArrowRight: vi.fn(),
      getNode: vi.fn((id) => ({ id })),
      expandNode: vi.fn(),
      collapseNode: vi.fn(),
      setCurrentKey: vi.fn(),
      getCurrentNode: vi.fn(() => ({ id: 1 })),
      scrollToNode: vi.fn(),
      scrollTo: vi.fn(),
    },
  },
}))

vi.mock('../VirtualTree.vue', () => ({
  default: {
    name: 'VirtualTree',
    template: '<div class="virtual-tree-stub"></div>',
    props: ['data', 'height', 'itemHeight', 'expandedKeys', 'selectedKeys', 'multiple', 'searchTerm', 'value', 'keyField', 'labelField', 'childrenField', 'autoExpandToSelection', 'disabled'],
    methods: {
      focus: vi.fn(),
      moveFocus: vi.fn(),
      getFocusedItem: vi.fn(() => ({ id: 1 })),
      selectFocusedItem: vi.fn(),
      toggleFocusedItem: vi.fn(),
      handleArrowLeft: vi.fn(),
      handleArrowRight: vi.fn(),
      getNode: vi.fn((id) => ({ id })),
      expandNode: vi.fn(),
      collapseNode: vi.fn(),
      setCurrentKey: vi.fn(),
      getCurrentNode: vi.fn(() => ({ id: 1 })),
      scrollToNode: vi.fn(),
      scrollTo: vi.fn(),
    },
  },
}))

vi.mock('lodash-es', () => ({
  debounce: (fn) => fn,
  isEqual: (a, b) => JSON.stringify(a) === JSON.stringify(b),
  uniqBy: (arr, key) => {
    const seen = new Set()
    return arr.filter((item) => {
      const k = typeof key === 'function' ? key(item) : item[key]
      if (seen.has(k)) return false
      seen.add(k)
      return true
    })
  },
}))

import InfiniteTreeElementPlus from '../InfiniteTreeElementPlus.vue'

describe('InfiniteTreeElementPlus', () => {
  const sampleData = [
    {
      id: 1,
      name: 'Root',
      children: [
        { id: 2, name: 'Child 1', children: [] },
        { id: 3, name: 'Child 2', children: [] },
      ],
    },
    { id: 4, name: 'Root2', children: [] },
  ]

  const mountComponent = (props = {}) =>
    shallowMount(InfiniteTreeElementPlus, {
      props: {
        data: sampleData,
        ...props,
      },
      global: {
        renderStubDefaultSlot: false,
      },
    })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('computes normalizedValue from modelValue', () => {
    const wrapper = mountComponent({ modelValue: 1 })
    expect(wrapper.vm.$.setupState.normalizedValue).toBe(1)
  })

  it('computes normalizedValue from value when no modelValue', () => {
    const wrapper = mountComponent({ value: 2 })
    expect(wrapper.vm.$.setupState.normalizedValue).toBe(2)
  })

  it('computes selectedKeys from value', () => {
    const wrapper = mountComponent({ value: 2 })
    expect(wrapper.vm.$.setupState.selectedKeys).toEqual(['2'])
  })

  it('computes selectedKeys as array for multiple values', () => {
    const wrapper = mountComponent({ value: [1, 2], multiple: true })
    expect(wrapper.vm.$.setupState.selectedKeys).toEqual(['1', '2'])
  })

  it('selectedKeys empty when value is null', () => {
    const wrapper = mountComponent({ value: null })
    expect(wrapper.vm.$.setupState.selectedKeys).toEqual([])
  })

  it('filters hidden options', () => {
    const wrapper = mountComponent({
      data: [
        { id: 1, name: 'A', children: [] },
        { id: 2, name: 'B', children: [] },
      ],
      hiddenOptionsKeys: [2],
    })
    const treeData = wrapper.vm.$.setupState.treeData
    expect(treeData).toHaveLength(1)
    expect(treeData[0].id).toBe(1)
  })

  it('filters visible options when visibleOptionsKeys provided', () => {
    const wrapper = mountComponent({
      data: [
        { id: 1, name: 'A', children: [] },
        { id: 2, name: 'B', children: [] },
      ],
      visibleOptionsKeys: [2],
    })
    const treeData = wrapper.vm.$.setupState.treeData
    expect(treeData).toHaveLength(1)
    expect(treeData[0].id).toBe(2)
  })

  it('handleNodeClick does not select non-leaf when onlyLeafNodeSelectable', () => {
    const wrapper = mountComponent({
      onlyLeafNodeSelectable: true,
    })
    const node = { id: 1, name: 'Root', children: [{ id: 2, name: 'Child' }] }
    wrapper.vm.$.setupState.handleNodeClick(node, {})
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()
  })

  it('handleNodeClick emits update:modelValue for leaf', () => {
    const wrapper = mountComponent({ multiple: true, value: [] })
    const node = { id: 2, name: 'Child', children: [] }
    wrapper.vm.$.setupState.handleNodeClick(node, {})
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('handleNodeClick toggles existing selection in multiple mode', () => {
    const wrapper = mountComponent({ multiple: true, value: [2] })
    const node = { id: 2, name: 'Child', children: [] }
    wrapper.vm.$.setupState.handleNodeClick(node, {})
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual([])
  })

  it('handleNodeClick adds to selection in multiple mode', () => {
    const wrapper = mountComponent({ multiple: true, value: [1] })
    const node = { id: 2, name: 'Child', children: [] }
    wrapper.vm.$.setupState.handleNodeClick(node, {})
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual([1, 2])
  })

  it('handleNodeClick single mode sets selectedItem', () => {
    const wrapper = mountComponent({ value: 1 })
    const state = wrapper.vm.$.setupState
    const node = { id: 2, name: 'Other', children: [] }
    state.handleNodeClick(node, {})
    expect(state.selectedItem).toEqual(node)
  })

  it('handleNodeClick deselects when same item clicked again', () => {
    const wrapper = mountComponent({ value: 2 })
    const state = wrapper.vm.$.setupState
    const node = { id: 2, name: 'Same', children: [] }
    state.handleNodeClick(node, {})
    expect(state.selectedItem).toBe(null)
  })

  it('handleNodeClick does nothing without data', () => {
    const wrapper = mountComponent()
    expect(() => wrapper.vm.$.setupState.handleNodeClick(null, {})).not.toThrow()
  })

  it('emits escape on Escape key', async () => {
    const wrapper = mountComponent()
    await wrapper.find('[role="application"]').trigger('keydown', { key: 'Escape' })
    expect(wrapper.emitted('escape')).toBeTruthy()
  })

  it('handleKeyDown ignores other keys', () => {
    const wrapper = mountComponent()
    const event = { key: 'a', preventDefault: vi.fn(), stopPropagation: vi.fn() }
    wrapper.vm.$.setupState.handleKeyDown(event)
    expect(wrapper.emitted('escape')).toBeFalsy()
  })

  it('highlightText wraps matching text in mark tags', () => {
    const wrapper = mountComponent()
    const result = wrapper.vm.$.setupState.highlightText('Hello World', 'World')
    expect(result).toContain('<mark')
    expect(result).toContain('World')
  })

  it('highlightText returns original when no match', () => {
    const wrapper = mountComponent()
    const result = wrapper.vm.$.setupState.highlightText('Hello', 'xyz')
    expect(result).toBe('Hello')
  })

  it('highlightText escapes special chars', () => {
    const wrapper = mountComponent()
    const result = wrapper.vm.$.setupState.highlightText('a.b.c', '.b.')
    expect(result).toContain('<mark')
  })

  it('highlightText handles empty term', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.highlightText('Hello', '')).toBe('Hello')
  })

  it('isItemSelected returns false without value', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.isItemSelected({ id: 1 })).toBe(false)
  })

  it('isItemSelected returns true for matching primitive', () => {
    const wrapper = mountComponent({ value: 5 })
    expect(wrapper.vm.$.setupState.isItemSelected({ id: 5 })).toBe(true)
  })

  it('isItemSelected returns true for matching object', () => {
    const wrapper = mountComponent({ value: { id: 5 } })
    expect(wrapper.vm.$.setupState.isItemSelected({ id: 5 })).toBe(true)
  })

  it('isItemSelected returns true for matching id in multiple array', () => {
    const wrapper = mountComponent({ value: [5, 6], multiple: true })
    expect(wrapper.vm.$.setupState.isItemSelected({ id: 5 })).toBe(true)
  })

  it('isItemSelected returns true for matching object in multiple', () => {
    const wrapper = mountComponent({ value: [{ id: 5 }], multiple: true })
    expect(wrapper.vm.$.setupState.isItemSelected({ id: 5 })).toBe(true)
  })

  it('handleNodeExpand adds key to expandedKeys', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.handleNodeExpand({ id: 7 }, {})
    expect(state.expandedKeys).toContain(7)
  })

  it('handleNodeCollapse removes key from expandedKeys', () => {
    const wrapper = mountComponent({ expandedKeys: [7, 8] })
    const state = wrapper.vm.$.setupState
    state.handleNodeCollapse({ id: 7 }, {})
    expect(state.expandedKeys).not.toContain(7)
  })

  it('handleExpandedKeysUpdate sets expandedKeys', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.handleExpandedKeysUpdate([1, 2, 3])
    expect(state.expandedKeys).toEqual([1, 2, 3])
  })

  it('handleSelectedKeysUpdate emits update:modelValue', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.handleSelectedKeysUpdate(['1'])
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('handleSelectedKeysUpdate emits array for multiple', () => {
    const wrapper = mountComponent({ multiple: true })
    const state = wrapper.vm.$.setupState
    state.handleSelectedKeysUpdate(['1', '4'])
    expect(Array.isArray(wrapper.emitted('update:modelValue')[0][0])).toBe(true)
  })

  it('handleCurrentChange sets selectedItem', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.handleCurrentChange({ id: 9 }, {})
    expect(state.selectedItem).toEqual({ id: 9 })
  })

  it('treeData empty when data is not array', () => {
    const wrapper = mountComponent({ data: null })
    expect(wrapper.vm.$.setupState.treeData).toEqual([])
  })

  it('exposed focus method', () => {
    const wrapper = mountComponent()
    const exposed = wrapper.vm.$.exposed
    expect(() => exposed.focus()).not.toThrow()
  })

  it('exposed moveFocus method', () => {
    const wrapper = mountComponent()
    const exposed = wrapper.vm.$.exposed
    expect(() => exposed.moveFocus('down')).not.toThrow()
  })

  it('exposed selectFocusedItem method', () => {
    const wrapper = mountComponent()
    const exposed = wrapper.vm.$.exposed
    expect(() => exposed.selectFocusedItem()).not.toThrow()
  })

  it('exposed toggleFocusedItem method', () => {
    const wrapper = mountComponent()
    const exposed = wrapper.vm.$.exposed
    expect(() => exposed.toggleFocusedItem()).not.toThrow()
  })

  it('exposed handleArrowLeft method', () => {
    const wrapper = mountComponent()
    const exposed = wrapper.vm.$.exposed
    expect(() => exposed.handleArrowLeft()).not.toThrow()
  })

  it('exposed handleArrowRight method', () => {
    const wrapper = mountComponent()
    const exposed = wrapper.vm.$.exposed
    expect(() => exposed.handleArrowRight()).not.toThrow()
  })

  it('exposed loadData callable', () => {
    const wrapper = mountComponent()
    const exposed = wrapper.vm.$.exposed
    expect(() => exposed.loadData([{ id: 100 }])).not.toThrow()
  })

  it('selectInitialValue updates currentNodeKey', () => {
    const wrapper = mountComponent({ value: { id: 42 } })
    const state = wrapper.vm.$.setupState
    state.selectInitialValue()
    expect(state.currentNodeKey).toBe(42)
  })

  it('watches openIds and updates expandedKeys', async () => {
    const wrapper = mountComponent()
    await wrapper.setProps({ openIds: [1, 2] })
    expect(wrapper.vm.$.setupState.expandedKeys).toEqual([1, 2])
  })

  it('watches value with object value', async () => {
    const wrapper = mountComponent()
    await wrapper.setProps({ value: { id: 99 } })
    expect(wrapper.vm.$.setupState.currentNodeKey).toBe(99)
  })

  it('passes through with onlyLeafNodeSelectable disabled function', () => {
    const wrapper = mountComponent({ onlyLeafNodeSelectable: true })
    expect(wrapper.exists()).toBe(true)
  })
})
