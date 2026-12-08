import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'

vi.mock('../WorkflowNode.vue', () => ({
  default: {
    name: 'WorkflowNode',
    template: '<div class="mock-workflow-node" />',
    props: ['node', 'isSelected', 'viewMode'],
  },
}))
vi.mock('../LoopNode.vue', () => ({
  default: {
    name: 'LoopNode',
    template: '<div class="mock-loop-node" />',
    props: ['node', 'isSelected', 'viewMode'],
    methods: { updateNestedNode: vi.fn() },
  },
}))

import WorkflowNodesContainer from '../WorkflowNodesContainer.vue'

function createWrapper(contextOverrides = {}, props = {}) {
  const defaultCtx = {
    nodes: [
      { id: 'n1', type: 'trigger', title: 'Trigger', position: { x: 0, y: 0 }, configuration: {} },
      {
        id: 'n2',
        type: 'action',
        title: 'Action',
        position: { x: 100, y: 100 },
        configuration: {},
      },
    ],
    connections: [{ id: 'c1', from: 'n1', to: 'n2', label: '', type: 'default' }],
    selectedNode: {},
    activeConnection: null,
    canvasPosition: { x: 0, y: 0 },
    zoom: 1,
    handleNodeDrag: vi.fn(),
    handleNodeDragEnd: vi.fn(),
    handleNodePositionUpdate: vi.fn(),
    handleConnectionStart: vi.fn(),
    handleConnectionEnd: vi.fn(),
    handleNodeHover: vi.fn(),
    handleNodeLeave: vi.fn(),
    handleAddNodeAt: vi.fn(),
    handleCanvasPositionUpdate: vi.fn(),
    handleLoopResize: vi.fn(),
    saveToHistory: vi.fn(),
    cleanupDanglingExecutionReferences: vi.fn(),
    canvasEl: document.createElement('div'),
    ...contextOverrides,
  }

  return shallowMount(WorkflowNodesContainer, {
    props: {
      viewMode: false,
      ...props,
    },
    global: {
      provide: {
        canvasContext: defaultCtx,
      },
      stubs: {
        WorkflowNode: {
          name: 'WorkflowNode',
          template: '<div class="mock-workflow-node" />',
          props: ['node', 'isSelected', 'viewMode'],
        },
        LoopNode: {
          name: 'LoopNode',
          template: '<div class="mock-loop-node" />',
          props: ['node', 'isSelected', 'viewMode'],
          methods: { updateNestedNode: vi.fn() },
        },
      },
    },
  })
}

describe('WorkflowNodesContainer', () => {
  it('renders container with position transform', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.nodes-container').exists()).toBe(true)
    expect(wrapper.find('.nodes-container').element.style.transform).toBe('translate(0px, 0px)')
  })

  it('renders nodes', () => {
    const wrapper = createWrapper()
    // Should render 2 nodes
    const nodes = wrapper.findAll('.mock-workflow-node')
    expect(nodes.length).toBe(2)
  })

  it('computes nodesWithConnections correctly', () => {
    const wrapper = createWrapper()
    const nodesWithConns = wrapper.vm.nodesWithConnections
    expect(nodesWithConns).toHaveLength(2)
    // n2 should have hasInputConnection=true (from c1)
    expect(nodesWithConns[1].hasInputConnection).toBe(true)
    // n1 (trigger) should not have input connection
    expect(nodesWithConns[0].hasInputConnection).toBe(false)
  })

  it('handleNodeDrag calls canvasContext.handleNodeDrag', () => {
    const handleNodeDrag = vi.fn()
    const wrapper = createWrapper({ handleNodeDrag })
    wrapper.vm.handleNodeDrag('n1', { x: 50, y: 50 })
    expect(handleNodeDrag).toHaveBeenCalledWith('n1', { x: 50, y: 50 })
  })

  it('handleNodeDragEnd calls canvasContext.handleNodeDragEnd', () => {
    const handleNodeDragEnd = vi.fn()
    const wrapper = createWrapper({ handleNodeDragEnd })
    wrapper.vm.handleNodeDragEnd('n1', { x: 50, y: 50 })
    expect(handleNodeDragEnd).toHaveBeenCalledWith('n1', { x: 50, y: 50 })
  })

  it('handleNodePositionUpdate calls canvasContext.handleNodePositionUpdate', () => {
    const handleNodePositionUpdate = vi.fn()
    const wrapper = createWrapper({ handleNodePositionUpdate })
    wrapper.vm.handleNodePositionUpdate('n1', { x: 50, y: 50 })
    expect(handleNodePositionUpdate).toHaveBeenCalledWith('n1', { x: 50, y: 50 })
  })

  it('handleNodeHover sets hoveredNodeId and calls context', () => {
    const handleNodeHover = vi.fn()
    const wrapper = createWrapper({ handleNodeHover })
    wrapper.vm.handleNodeHover('n1')
    expect(handleNodeHover).toHaveBeenCalledWith('n1')
  })

  it('handleNodeLeave clears hoveredNodeId and calls context', () => {
    const handleNodeLeave = vi.fn()
    const wrapper = createWrapper({ handleNodeLeave })
    wrapper.vm.handleNodeHover('n1')
    wrapper.vm.handleNodeLeave('n1')
    expect(handleNodeLeave).toHaveBeenCalledWith('n1')
  })

  it('handleAddNodeAfter calls handleAddNodeAt', async () => {
    const handleAddNodeAt = vi.fn()
    const wrapper = createWrapper({ handleAddNodeAt })
    wrapper.vm.handleAddNodeAfter({ type: 'action', title: 'New' }, 'n1')
    expect(handleAddNodeAt).toHaveBeenCalledWith(expect.objectContaining({ type: 'action' }), 'n1')
  })

  it('handleAddNodeAfter passes connectionLabel', () => {
    const handleAddNodeAt = vi.fn()
    const wrapper = createWrapper({ handleAddNodeAt })
    wrapper.vm.handleAddNodeAfter({ type: 'action', connectionLabel: 'true' }, 'n1')
    expect(handleAddNodeAt).toHaveBeenCalledWith(
      expect.objectContaining({ connectionLabel: 'true' }),
      'n1',
      'true'
    )
  })

  it('handleDeleteNode removes node and connections', () => {
    const nodes = [
      { id: 'n1', type: 'trigger', position: { x: 0, y: 0 } },
      { id: 'n2', type: 'action', position: { x: 100, y: 100 } },
      { id: 'n3', type: 'action', position: { x: 200, y: 200 } },
    ]
    const connections = [
      { id: 'c1', from: 'n1', to: 'n2', type: 'default', label: '' },
      { id: 'c2', from: 'n2', to: 'n3', type: 'default', label: '' },
    ]
    const wrapper = createWrapper({ nodes, connections })
    wrapper.vm.handleDeleteNode({ id: 'n2' })
    // n2 removed, reconnected n1->n3
    expect(nodes.findIndex((n) => n.id === 'n2')).toBe(-1)
  })

  it('onEditNode emits edit-node', () => {
    const wrapper = createWrapper()
    wrapper.vm.onEditNode({ id: 'n1' })
    expect(wrapper.emitted('edit-node')).toHaveLength(1)
  })

  it('onViewNode emits view-node', () => {
    const wrapper = createWrapper()
    wrapper.vm.onViewNode({ id: 'n1' })
    expect(wrapper.emitted('view-node')).toHaveLength(1)
  })

  it('handleLoopResize delegates to canvasContext', () => {
    const handleLoopResize = vi.fn()
    const wrapper = createWrapper({ handleLoopResize, isEditMode: true })
    wrapper.vm.handleLoopResize({ nodeId: 'loop1', width: 800, height: 400 })
    expect(handleLoopResize).toHaveBeenCalledWith(
      expect.objectContaining({ nodeId: 'loop1', isEditMode: true })
    )
  })

  it('getNodeConnectionPoint returns output coordinates', () => {
    const wrapper = createWrapper()
    const point = wrapper.vm.getNodeConnectionPoint({ position: { x: 100, y: 200 } }, 'output')
    expect(point.x).toBe(340) // 100 + 240
    expect(point.y).toBe(232.5) // 200 + 65/2
  })

  it('getNodeConnectionPoint returns input coordinates', () => {
    const wrapper = createWrapper()
    const point = wrapper.vm.getNodeConnectionPoint({ position: { x: 100, y: 200 } }, 'input')
    expect(point.x).toBe(100)
    expect(point.y).toBe(232.5)
  })

  it('shouldShowPicker returns true when node is selected', () => {
    const wrapper = createWrapper({ selectedNode: { n1: true } })
    expect(wrapper.vm.shouldShowPicker({ id: 'n1' })).toBe(true)
  })

  it('shouldShowPicker returns false when node is not selected or hovered', () => {
    const wrapper = createWrapper({ selectedNode: {} })
    expect(wrapper.vm.shouldShowPicker({ id: 'n1' })).toBe(false)
  })

  it('exposes updateNestedNode method', () => {
    const wrapper = createWrapper()
    expect(typeof wrapper.vm.updateNestedNode).toBe('function')
  })

  it('nodesWithConnections sets isConnectionTarget when activeConnection exists', () => {
    const wrapper = createWrapper({
      activeConnection: { sourceNodeId: 'n1' },
    })
    const nodesWithConns = wrapper.vm.nodesWithConnections
    // n2 should be connection target (source is n1)
    expect(nodesWithConns[1].isConnectionTarget).toBe(true)
    // n1 is the source, so isConnectionTarget should be false
    expect(nodesWithConns[0].isConnectionTarget).toBe(false)
  })

  // ─── ensureNodeVisibility ─────────────────────────────────────────────

  describe('ensureNodeVisibility', () => {
    it('does nothing when canvasEl is null', () => {
      const handleCanvasPositionUpdate = vi.fn()
      const wrapper = createWrapper({ handleCanvasPositionUpdate, canvasEl: null })
      // Access private method via setupState
      wrapper.vm.$.setupState.ensureNodeVisibility({ position: { x: 5000, y: 5000 } })
      expect(handleCanvasPositionUpdate).not.toHaveBeenCalled()
    })

    it('adjusts canvas position when node is outside right edge', () => {
      const handleCanvasPositionUpdate = vi.fn()
      const canvasEl = document.createElement('div')
      Object.defineProperty(canvasEl, 'getBoundingClientRect', {
        value: () => ({ width: 800, height: 600 }),
      })
      const wrapper = createWrapper({
        handleCanvasPositionUpdate,
        canvasEl,
        canvasPosition: { x: 0, y: 0 },
        zoom: 1,
      })
      wrapper.vm.$.setupState.ensureNodeVisibility({ position: { x: 900, y: 100 } })
      expect(handleCanvasPositionUpdate).toHaveBeenCalled()
    })

    it('adjusts canvas position when node is outside bottom edge', () => {
      const handleCanvasPositionUpdate = vi.fn()
      const canvasEl = document.createElement('div')
      Object.defineProperty(canvasEl, 'getBoundingClientRect', {
        value: () => ({ width: 800, height: 600 }),
      })
      const wrapper = createWrapper({
        handleCanvasPositionUpdate,
        canvasEl,
        canvasPosition: { x: 0, y: 0 },
        zoom: 1,
      })
      wrapper.vm.$.setupState.ensureNodeVisibility({ position: { x: 100, y: 700 } })
      expect(handleCanvasPositionUpdate).toHaveBeenCalled()
    })

    it('adjusts canvas position when node is outside left edge', () => {
      const handleCanvasPositionUpdate = vi.fn()
      const canvasEl = document.createElement('div')
      Object.defineProperty(canvasEl, 'getBoundingClientRect', {
        value: () => ({ width: 800, height: 600 }),
      })
      const wrapper = createWrapper({
        handleCanvasPositionUpdate,
        canvasEl,
        canvasPosition: { x: 500, y: 0 },
        zoom: 1,
      })
      wrapper.vm.$.setupState.ensureNodeVisibility({ position: { x: 50, y: 300 } })
      expect(handleCanvasPositionUpdate).toHaveBeenCalled()
    })
  })

  // ─── handleDeleteNode with reconnect ──────────────────────────────────

  describe('handleDeleteNode reconnect', () => {
    it('does not reconnect when deleting node with no connections', () => {
      const nodes = [
        { id: 'n1', type: 'trigger', position: { x: 0, y: 0 } },
        { id: 'n2', type: 'action', position: { x: 100, y: 100 } },
      ]
      const connections = []
      const wrapper = createWrapper({ nodes, connections })
      wrapper.vm.handleDeleteNode({ id: 'n2' })
      expect(nodes.length).toBe(1)
      expect(connections.length).toBe(0)
    })

    it('does nothing for a node that does not exist', () => {
      const nodes = [{ id: 'n1', type: 'trigger', position: { x: 0, y: 0 } }]
      const connections = []
      const wrapper = createWrapper({ nodes, connections })
      wrapper.vm.handleDeleteNode({ id: 'nonexistent' })
      expect(nodes.length).toBe(1)
    })

    it('preserves branchId from incoming connection during reconnect', () => {
      const nodes = [
        { id: 'n1', type: 'trigger', position: { x: 0, y: 0 } },
        { id: 'n2', type: 'action', position: { x: 100, y: 100 } },
        { id: 'n3', type: 'action', position: { x: 200, y: 200 } },
      ]
      const connections = [
        { id: 'c1', from: 'n1', to: 'n2', type: 'default', label: '', branchId: 'b1' },
        { id: 'c2', from: 'n2', to: 'n3', type: 'default', label: '' },
      ]
      const wrapper = createWrapper({ nodes, connections })
      wrapper.vm.handleDeleteNode({ id: 'n2' })
      const reconnected = connections.find((c) => c.from === 'n1' && c.to === 'n3')
      expect(reconnected).toBeTruthy()
      expect(reconnected.branchId).toBe('b1')
    })

    it('calls cleanupDanglingExecutionReferences after delete', () => {
      const cleanupDanglingExecutionReferences = vi.fn()
      const nodes = [
        { id: 'n1', type: 'trigger', position: { x: 0, y: 0 } },
        { id: 'n2', type: 'action', position: { x: 100, y: 100 } },
      ]
      const connections = []
      const wrapper = createWrapper({ nodes, connections, cleanupDanglingExecutionReferences })
      wrapper.vm.handleDeleteNode({ id: 'n2' })
      expect(cleanupDanglingExecutionReferences).toHaveBeenCalled()
    })
  })

  // ─── handleLoopResize ─────────────────────────────────────────────────

  describe('handleLoopResize edge cases', () => {
    it('does nothing when canvasContext has no handleLoopResize', () => {
      const wrapper = createWrapper({ handleLoopResize: undefined })
      expect(() => {
        wrapper.vm.handleLoopResize({ nodeId: 'loop1', width: 500, height: 300 })
      }).not.toThrow()
    })
  })

  // ─── pickerStyle ──────────────────────────────────────────────────────

  describe('pickerStyle', () => {
    it('returns absolute positioned style based on node output point', () => {
      const wrapper = createWrapper()
      const style = wrapper.vm.pickerStyle({ position: { x: 100, y: 200 } })
      expect(style.position).toBe('absolute')
      // output x = 100 + 240 = 340, left = 340 - 24 = 316
      expect(style.left).toBe('316px')
      // output y = 200 + 65/2 = 232.5, top = 232.5 - 36 = 196.5
      expect(style.top).toBe('196.5px')
      expect(style.zIndex).toBe(20)
      expect(style.pointerEvents).toBe('auto')
    })
  })

  // ─── shouldShowPicker with hover ──────────────────────────────────────

  describe('shouldShowPicker with hover', () => {
    it('returns true when node is hovered', () => {
      const handleNodeHover = vi.fn()
      const handleNodeLeave = vi.fn()
      const wrapper = createWrapper({ selectedNode: {}, handleNodeHover, handleNodeLeave })
      wrapper.vm.handleNodeHover('n1')
      expect(wrapper.vm.shouldShowPicker({ id: 'n1' })).toBe(true)
    })

    it('returns false after node leave', () => {
      const handleNodeHover = vi.fn()
      const handleNodeLeave = vi.fn()
      const wrapper = createWrapper({ selectedNode: {}, handleNodeHover, handleNodeLeave })
      wrapper.vm.handleNodeHover('n1')
      wrapper.vm.handleNodeLeave('n1')
      expect(wrapper.vm.shouldShowPicker({ id: 'n1' })).toBe(false)
    })
  })
})
