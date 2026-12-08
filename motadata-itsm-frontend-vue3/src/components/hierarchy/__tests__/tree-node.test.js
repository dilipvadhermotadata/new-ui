import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/modules/admin/components/marked-content.vue', () => ({
  default: {
    name: 'MarkedContent',
    props: ['text'],
    template: '<div class="marked-content"><slot /></div>',
    methods: {
      markText: vi.fn(),
    },
  },
}))

import TreeNode from '../TreeNode.vue'

const defaultNode = {
  id: 1,
  name: 'Test Node',
  children: [],
  state: { depth: 0, open: false, selected: false },
}

const defaultTree = { nodes: [defaultNode] }

const mountComp = (props = {}) =>
  mount(TreeNode, {
    props: {
      node: defaultNode,
      tree: defaultTree,
      ...props,
    },
    slots: {
      default: '<span class="slot-content">Slot Content</span>',
    },
  })

describe('TreeNode', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.type.__name || wrapper.vm.$.type.name).toBe('TreeNode')
  })

  // --- Props ---
  it('accepts node prop', () => {
    const node = { id: 42, name: 'Custom', children: [], state: { depth: 2 } }
    const wrapper = mountComp({ node })
    expect(wrapper.vm.$.props.node.id).toBe(42)
  })

  it('accepts tree prop', () => {
    const tree = { nodes: [] }
    const wrapper = mountComp({ tree })
    expect(wrapper.vm.$.props.tree).toStrictEqual(tree)
  })

  it('defaults withBg to true', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.props.withBg).toBe(true)
  })

  it('defaults marginLevel to 20', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.props.marginLevel).toBe(20)
  })

  it('defaults onlyLeafNodeSelectable to false', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.props.onlyLeafNodeSelectable).toBe(false)
  })

  it('defaults highlightTerm to empty string', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.props.highlightTerm).toBe('')
  })

  // --- Computed: style / depth ---
  it('computes depth from node.state.depth', () => {
    const node = { id: 1, name: 'Deep', children: [], state: { depth: 3 } }
    const wrapper = mountComp({ node })
    const state = wrapper.vm.$.setupState
    expect(state.depth).toBe(3)
  })

  it('depth defaults to 0 when node.state is missing', () => {
    const node = { id: 1, name: 'No State', children: [] }
    const wrapper = mountComp({ node })
    const state = wrapper.vm.$.setupState
    expect(state.depth).toBe(0)
  })

  it('computes marginLeft based on depth and marginLevel', () => {
    const node = { id: 1, name: 'Deep', children: [], state: { depth: 2 } }
    const wrapper = mountComp({ node, marginLevel: 15 })
    const state = wrapper.vm.$.setupState
    expect(state.style).toEqual({ marginLeft: '30px' })
  })

  it('marginLeft is 0px at depth 0', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.style).toEqual({ marginLeft: '0px' })
  })

  // --- Computed: isNodeFocused ---
  it('isNodeFocused is true when focusedNode matches node id', () => {
    const wrapper = mountComp({ focusedNode: { id: 1 } })
    const state = wrapper.vm.$.setupState
    expect(state.isNodeFocused).toBe(true)
  })

  it('isNodeFocused is false when focusedNode has different id', () => {
    const wrapper = mountComp({ focusedNode: { id: 999 } })
    const state = wrapper.vm.$.setupState
    expect(state.isNodeFocused).toBe(false)
  })

  it('isNodeFocused is false when focusedNode is empty', () => {
    const wrapper = mountComp({ focusedNode: {} })
    const state = wrapper.vm.$.setupState
    expect(state.isNodeFocused).toBe(false)
  })

  // --- CSS classes ---
  it('applies active class when node id is in selectedNodesId', () => {
    const wrapper = mountComp({ selectedNodesId: [1] })
    expect(wrapper.find('.tree-node-item').classes()).toContain('active')
  })

  it('applies active class when node is focused', () => {
    const wrapper = mountComp({ focusedNode: { id: 1 } })
    expect(wrapper.find('.tree-node-item').classes()).toContain('active')
  })

  it('does not apply active class when node is neither selected nor focused', () => {
    const wrapper = mountComp({ selectedNodesId: [], focusedNode: { id: 999 } })
    expect(wrapper.find('.tree-node-item').classes()).not.toContain('active')
  })

  it('applies cursor-not-allowed when node is disabled', () => {
    const node = { id: 1, name: 'Disabled', disabled: true, children: [], state: { depth: 0 } }
    const wrapper = mountComp({ node })
    expect(wrapper.find('.tree-node-item').classes()).toContain('cursor-not-allowed')
  })

  it('applies cursor-not-allowed for non-leaf when onlyLeafNodeSelectable', () => {
    const node = { id: 1, name: 'Parent', children: [{ id: 2 }], state: { depth: 0 } }
    const wrapper = mountComp({ node, onlyLeafNodeSelectable: true })
    expect(wrapper.find('.tree-node-item').classes()).toContain('cursor-not-allowed')
  })

  it('does not apply cursor-not-allowed for leaf when onlyLeafNodeSelectable', () => {
    const node = { id: 1, name: 'Leaf', children: [], state: { depth: 0 } }
    const wrapper = mountComp({ node, onlyLeafNodeSelectable: true })
    expect(wrapper.find('.tree-node-item').classes()).not.toContain('cursor-not-allowed')
  })

  // --- with-bg class ---
  it('applies with-bg class when withBg is true', () => {
    const wrapper = mountComp({ withBg: true })
    expect(wrapper.find('.title-container').classes()).toContain('with-bg')
  })

  it('does not apply with-bg class when withBg is false', () => {
    const wrapper = mountComp({ withBg: false })
    expect(wrapper.find('.title-container').classes()).not.toContain('with-bg')
  })

  // --- Slots ---
  it('renders default slot content', () => {
    const wrapper = mountComp()
    expect(wrapper.find('.slot-content').exists()).toBe(true)
    expect(wrapper.find('.slot-content').text()).toBe('Slot Content')
  })

  // --- MarkedContent ---
  it('passes highlightTerm to MarkedContent text prop', () => {
    const wrapper = mountComp({ highlightTerm: 'search' })
    const marked = wrapper.findComponent({ name: 'MarkedContent' })
    expect(marked.exists()).toBe(true)
    expect(marked.props('text')).toBe('search')
  })

  // --- Inline style ---
  it('applies marginLeft via inline style', () => {
    const node = { id: 1, name: 'N', children: [], state: { depth: 2 } }
    const wrapper = mountComp({ node, marginLevel: 20 })
    const el = wrapper.find('.tree-node-item')
    expect(el.attributes('style')).toContain('margin-left: 40px')
  })
})
