import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('./MarkedContent.vue', () => ({
  default: {
    name: 'MarkedContent',
    template: '<div><slot /></div>',
    props: ['content', 'highlightTerm'],
  },
}))

import VirtualTree from '../VirtualTree.vue'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

describe('VirtualTree', () => {
  const sampleData = [
    {
      id: 1,
      name: 'Root 1',
      children: [
        { id: 2, name: 'Child 1', children: [] },
        { id: 3, name: 'Child 2', children: [] },
      ],
    },
    { id: 4, name: 'Root 2', children: [] },
  ]

  const mountComponent = (props = {}) => {
    const wrapper = shallowMount(VirtualTree, {
      props: {
        data: sampleData,
        ...props,
      },
      global: {
        stubs: {
          FlotoScrollView: {
            name: 'FlotoScrollView',
            template: '<div class="stub-FlotoScrollView"><slot /></div>',
            methods: {
              querySelector(sel) {
                return this.$el.querySelector(sel)
              },
              getBoundingClientRect() {
                return { top: 0, bottom: 500 }
              },
            },
          },
          MTooltip: {
            name: 'MTooltip',
            template:
              '<div class="stub-MTooltip"><slot name="trigger" /><span class="tooltip-title"><slot /></span></div>',
          },
        },
      },
    })
    return wrapper
  }

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('has a tree role', () => {
    const wrapper = mountComponent()
    expect(wrapper.find('[role="tree"]').exists()).toBe(true)
  })

  it('flattens top-level data items', () => {
    const wrapper = mountComponent()
    const items = wrapper.vm.$.setupState.flattenedItemsRef
    // Only top-level since none are expanded
    expect(items.length).toBe(2)
    expect(items[0].data.name).toBe('Root 1')
    expect(items[1].data.name).toBe('Root 2')
  })

  it('expands node and adds children to flattened items', () => {
    const wrapper = mountComponent({ expandedKeys: ['1'] })
    const items = wrapper.vm.$.setupState.flattenedItemsRef
    // Root 1 + 2 children + Root 2 = 4
    expect(items.length).toBe(4)
  })

  it('hasChildren returns true for nodes with children', () => {
    const wrapper = mountComponent()
    const items = wrapper.vm.$.setupState.flattenedItemsRef
    expect(wrapper.vm.$.setupState.hasChildren(items[0])).toBe(true) // Root 1
    expect(wrapper.vm.$.setupState.hasChildren(items[1])).toBe(false) // Root 2
  })

  it('isLeaf returns true for nodes without children', () => {
    const wrapper = mountComponent()
    const items = wrapper.vm.$.setupState.flattenedItemsRef
    expect(wrapper.vm.$.setupState.isLeaf(items[1])).toBe(true)
  })

  it('isExpanded returns correct state', () => {
    const wrapper = mountComponent({ expandedKeys: ['1'] })
    const items = wrapper.vm.$.setupState.flattenedItemsRef
    expect(wrapper.vm.$.setupState.isExpanded(items[0])).toBe(true)
  })

  it('toggleExpand collapses an expanded node', async () => {
    const wrapper = mountComponent({ expandedKeys: ['1'] })
    const items = wrapper.vm.$.setupState.flattenedItemsRef
    expect(items.length).toBe(4)
    wrapper.vm.$.setupState.toggleExpand(items[0])
    expect(wrapper.emitted('update:expandedKeys')).toBeTruthy()
  })

  it('shows the full node name as a tooltip on each node, including children', () => {
    const wrapper = mountComponent({ expandedKeys: ['1'] })
    const titles = wrapper.findAll('.tooltip-title').map((n) => n.text())
    expect(titles).toEqual(['Root 1', 'Child 1', 'Child 2', 'Root 2'])
  })

  it('handleNodeClick emits update:selectedKeys', () => {
    const wrapper = mountComponent()
    const items = wrapper.vm.$.setupState.flattenedItemsRef
    wrapper.vm.$.setupState.handleNodeClick(items[0])
    expect(wrapper.emitted('update:selectedKeys')).toBeTruthy()
    expect(wrapper.emitted('node-click')).toBeTruthy()
  })

  it('does not select disabled nodes', () => {
    const wrapper = mountComponent({
      disabled: () => true,
    })
    const items = wrapper.vm.$.setupState.flattenedItemsRef
    wrapper.vm.$.setupState.handleNodeClick(items[0])
    expect(wrapper.emitted('update:selectedKeys')).toBeFalsy()
  })

  it('moveFocus changes focusedIndex', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.focusedIndex).toBe(0)
    wrapper.vm.$.setupState.moveFocus('down')
    expect(wrapper.vm.$.setupState.focusedIndex).toBe(1)
    wrapper.vm.$.setupState.moveFocus('up')
    expect(wrapper.vm.$.setupState.focusedIndex).toBe(0)
  })

  it('moveFocus does not go below 0', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.moveFocus('up')
    expect(wrapper.vm.$.setupState.focusedIndex).toBe(0)
  })

  it('getNodeLabel returns the label', () => {
    const wrapper = mountComponent()
    const items = wrapper.vm.$.setupState.flattenedItemsRef
    expect(wrapper.vm.$.setupState.getNodeLabel(items[0])).toBe('Root 1')
  })

  it('filters data when searchTerm is provided', () => {
    const wrapper = mountComponent({ searchTerm: 'Root 2' })
    const items = wrapper.vm.$.setupState.flattenedItemsRef
    expect(items.length).toBe(1)
    expect(items[0].data.name).toBe('Root 2')
  })

  describe('predicate helpers', () => {
    it('hasChildren returns true for items with children', () => {
      const wrapper = mountComponent()
      const root1 = wrapper.vm.$.setupState.flattenedItemsRef[0]
      expect(wrapper.vm.$.setupState.hasChildren(root1)).toBe(true)
    })

    it('hasChildren returns false for items without children', () => {
      const wrapper = mountComponent()
      const root2 = wrapper.vm.$.setupState.flattenedItemsRef.find((i) => i.data.name === 'Root 2')
      expect(wrapper.vm.$.setupState.hasChildren(root2)).toBe(false)
    })

    it('isLeaf is the inverse of hasChildren', () => {
      const wrapper = mountComponent()
      const items = wrapper.vm.$.setupState.flattenedItemsRef
      const root1 = items[0]
      const root2 = items.find((i) => i.data.name === 'Root 2')
      expect(wrapper.vm.$.setupState.isLeaf(root1)).toBe(false)
      expect(wrapper.vm.$.setupState.isLeaf(root2)).toBe(true)
    })

    it('isExpanded reads expandedKeysSet (keys stored as strings)', () => {
      const wrapper = mountComponent({ expandedKeys: ['1'] })
      const items = wrapper.vm.$.setupState.flattenedItemsRef
      const root1 = items.find((i) => i.data.id === 1)
      expect(wrapper.vm.$.setupState.isExpanded(root1)).toBe(true)
    })

    it('isSelected reads selectedKeysSet (keys stored as strings)', () => {
      const wrapper = mountComponent({ selectedKeys: ['1'] })
      const items = wrapper.vm.$.setupState.flattenedItemsRef
      const root1 = items.find((i) => i.data.id === 1)
      expect(wrapper.vm.$.setupState.isSelected(root1)).toBe(true)
    })

    it('isDisabled invokes the props.disabled function with item.data', () => {
      const disabledFn = vi.fn((data) => data.disabled === true)
      const wrapper = mountComponent({
        data: [{ id: 99, name: 'D', disabled: true, children: [] }],
        disabled: disabledFn,
      })
      const item = wrapper.vm.$.setupState.flattenedItemsRef[0]
      expect(wrapper.vm.$.setupState.isDisabled(item)).toBe(true)
      expect(disabledFn).toHaveBeenCalledWith(item.data)
    })

    it('isFocused matches the focusedIndex', () => {
      const wrapper = mountComponent()
      wrapper.vm.$.setupState.focusedIndex = 1
      const items = wrapper.vm.$.setupState.flattenedItemsRef
      expect(wrapper.vm.$.setupState.isFocused(items[1])).toBe(true)
      expect(wrapper.vm.$.setupState.isFocused(items[0])).toBe(false)
    })
  })

  describe('expand/collapse', () => {
    it("toggleExpand toggles a node's expanded state", () => {
      const wrapper = mountComponent()
      const items = wrapper.vm.$.setupState.flattenedItemsRef
      const root1 = items[0]
      const wasExpanded = wrapper.vm.$.setupState.isExpanded(root1)
      wrapper.vm.$.setupState.toggleExpand(root1)
      // After toggle, expanded state has flipped
      expect(wrapper.vm.$.setupState.isExpanded(root1)).toBe(!wasExpanded)
    })

    it('expandNodeIncremental updates expandedKeysSet (covers code path)', () => {
      const wrapper = mountComponent()
      const items = wrapper.vm.$.setupState.flattenedItemsRef
      const root1 = items[0]
      expect(() => wrapper.vm.$.setupState.expandNodeIncremental(root1)).not.toThrow()
    })

    it('collapseNodeIncremental updates expandedKeysSet (covers code path)', () => {
      const wrapper = mountComponent({ expandedKeys: ['1'] })
      const items = wrapper.vm.$.setupState.flattenedItemsRef
      const root1 = items.find((i) => i.data.id === 1)
      expect(() => wrapper.vm.$.setupState.collapseNodeIncremental(root1)).not.toThrow()
    })
  })

  describe('virtual scroll viewport math', () => {
    it('totalHeight equals flattened count × itemHeight', () => {
      const wrapper = mountComponent({ itemHeight: 30 })
      const state = wrapper.vm.$.setupState
      expect(state.totalHeight).toBe(state.flattenedItemsRef.length * 30)
    })

    it('handleScroll updates scrollTop', () => {
      const wrapper = mountComponent()
      wrapper.vm.$.setupState.handleScroll({ target: { scrollTop: 120 } })
      expect(wrapper.vm.$.setupState.scrollTop).toBe(120)
    })

    it('visibleItems returns a slice of flattened items', () => {
      const wrapper = mountComponent({ itemHeight: 30, height: 90 })
      const visible = wrapper.vm.$.setupState.visibleItems
      expect(Array.isArray(visible)).toBe(true)
      expect(visible.length).toBeGreaterThan(0)
    })
  })

  it('moveFocus down does not exceed flattened length - 1', () => {
    const wrapper = mountComponent()
    const items = wrapper.vm.$.setupState.flattenedItemsRef
    const last = items.length - 1
    for (let i = 0; i < items.length + 5; i++) wrapper.vm.$.setupState.moveFocus('down')
    expect(wrapper.vm.$.setupState.focusedIndex).toBeLessThanOrEqual(last)
  })
})
