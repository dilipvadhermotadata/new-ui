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

import TreeNodeWrapper from '../TreeNodeWrapper.vue'

const makeNode = (overrides = {}) => ({
  id: 1,
  name: 'Node 1',
  children: [],
  state: { depth: 0, open: false, selected: false },
  ...overrides,
})

const defaultTree = { nodes: [] }

const mountComp = (props = {}, slotContent = '') =>
  mount(TreeNodeWrapper, {
    props: {
      node: makeNode(),
      tree: defaultTree,
      ...props,
    },
    slots: slotContent ? { default: slotContent } : {},
  })

describe('TreeNodeWrapper', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.type.__name || wrapper.vm.$.type.name).toBe('TreeNodeWrapper')
  })

  // --- Props ---
  it('requires node prop', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.props.node).toBeDefined()
  })

  it('requires tree prop', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.props.tree).toBeDefined()
  })

  it('defaults state to empty object', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.props.state).toEqual({})
  })

  // --- Child components ---
  it('renders TreeNode child component', () => {
    const wrapper = mountComp()
    const treeNode = wrapper.findComponent({ name: 'TreeNode' })
    expect(treeNode.exists()).toBe(true)
  })

  it('renders TreeNodeToggler child component', () => {
    const wrapper = mountComp()
    const toggler = wrapper.findComponent({ name: 'TreeNodeToggle' })
    expect(toggler.exists()).toBe(true)
  })

  it('passes node prop to TreeNode', () => {
    const node = makeNode({ id: 42, name: 'Custom' })
    const wrapper = mountComp({ node })
    const treeNode = wrapper.findComponent({ name: 'TreeNode' })
    expect(treeNode.props('node').id).toBe(42)
  })

  it('passes tree prop to TreeNode', () => {
    const tree = { nodes: [{ id: 1 }] }
    const wrapper = mountComp({ tree })
    const treeNode = wrapper.findComponent({ name: 'TreeNode' })
    expect(treeNode.props('tree')).toStrictEqual(tree)
  })

  it('passes selected prop to TreeNode based on node state', () => {
    const node = makeNode({ state: { depth: 0, open: false, selected: true } })
    const wrapper = mountComp({ node })
    const treeNode = wrapper.findComponent({ name: 'TreeNode' })
    expect(treeNode.props('selected')).toBe(true)
  })

  it('passes selected as true when node.isActive is true', () => {
    const node = makeNode({ isActive: true })
    const wrapper = mountComp({ node })
    const treeNode = wrapper.findComponent({ name: 'TreeNode' })
    expect(treeNode.props('selected')).toBe(true)
  })

  // --- Computed: toggleState ---
  it('toggleState is "closed" when node has children and is not open', () => {
    const node = makeNode({
      children: [{ id: 2, name: 'Child' }],
      state: { depth: 0, open: false, selected: false },
    })
    const wrapper = mountComp({ node })
    const state = wrapper.vm.$.setupState
    expect(state.toggleState).toBe('closed')
  })

  it('toggleState is "opened" when node has children and is open', () => {
    const node = makeNode({
      children: [{ id: 2, name: 'Child' }],
      state: { depth: 0, open: true, selected: false },
    })
    const wrapper = mountComp({ node })
    const state = wrapper.vm.$.setupState
    expect(state.toggleState).toBe('opened')
  })

  it('toggleState is undefined when node has no children and no loadOnDemand', () => {
    const node = makeNode({ children: [], state: { depth: 0, open: false } })
    const wrapper = mountComp({ node })
    const state = wrapper.vm.$.setupState
    expect(state.toggleState).toBeUndefined()
  })

  it('toggleState is "closed" when node has loadOnDemand and no children', () => {
    const node = makeNode({
      children: [],
      loadOnDemand: true,
      state: { depth: 0, open: false },
    })
    const wrapper = mountComp({ node })
    const state = wrapper.vm.$.setupState
    expect(state.toggleState).toBe('closed')
  })

  it('toggleState uses hasChildren() if available', () => {
    const node = makeNode({
      children: [{ id: 2 }],
      state: { depth: 0, open: false },
    })
    node.hasChildren = () => true
    const wrapper = mountComp({ node })
    const state = wrapper.vm.$.setupState
    expect(state.toggleState).toBe('closed')
  })

  // --- Emits ---
  it('emits toggle with open=true when toggler is clicked and state is closed', () => {
    const node = makeNode({
      children: [{ id: 2, name: 'Child' }],
      state: { depth: 0, open: false, selected: false },
    })
    const wrapper = mountComp({ node })
    const state = wrapper.vm.$.setupState
    state.handleToggleNode()
    expect(wrapper.emitted('toggle')).toBeTruthy()
    expect(wrapper.emitted('toggle')[0][0]).toEqual({
      node,
      open: true,
    })
  })

  it('emits toggle with open=false when toggler is clicked and state is opened', () => {
    const node = makeNode({
      children: [{ id: 2, name: 'Child' }],
      state: { depth: 0, open: true, selected: false },
    })
    const wrapper = mountComp({ node })
    const state = wrapper.vm.$.setupState
    state.handleToggleNode()
    expect(wrapper.emitted('toggle')).toBeTruthy()
    expect(wrapper.emitted('toggle')[0][0]).toEqual({
      node,
      open: false,
    })
  })

  // --- Slots ---
  it('renders default slot content', () => {
    const wrapper = mountComp({}, '<span class="custom-slot">Hello</span>')
    expect(wrapper.find('.custom-slot').exists()).toBe(true)
    expect(wrapper.find('.custom-slot').text()).toBe('Hello')
  })

  // --- toggleState passes to TreeNodeToggler ---
  it('passes toggleState to TreeNodeToggler state prop', () => {
    const node = makeNode({
      children: [{ id: 2 }],
      state: { depth: 0, open: true, selected: false },
    })
    const wrapper = mountComp({ node })
    const toggler = wrapper.findComponent({ name: 'TreeNodeToggle' })
    expect(toggler.props('state')).toBe('opened')
  })
})
