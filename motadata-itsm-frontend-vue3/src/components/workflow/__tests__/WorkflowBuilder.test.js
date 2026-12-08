import { describe, it, expect, vi, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { ref, reactive } from 'vue'

// Vue Flow pulls in CSS + a heavy core. Stub the bits WorkflowBuilder imports so
// the component mounts in jsdom without the real canvas engine.
// WorkflowBuilder statically imports WorkflowNode/LoopNode/WorkflowEdge, so their
// own @vue-flow/core imports (Position, Handle, useVueFlow, ...) must resolve too,
// even though those child components are stubbed out at mount time below.
vi.mock('@vue-flow/core', () => ({
  VueFlow: { name: 'VueFlow', template: '<div class="stub-vueflow"><slot /></div>' },
  ConnectionMode: { Strict: 'strict' },
  ConnectionLineType: { SmoothStep: 'smoothstep' },
  Position: { Left: 'left', Right: 'right', Top: 'top', Bottom: 'bottom' },
  Handle: {
    name: 'Handle',
    template: '<div class="stub-Handle" />',
    props: ['type', 'position', 'id'],
  },
  useVueFlow: () => ({ onEdgeMouseEnter: vi.fn(), onEdgeMouseLeave: vi.fn() }),
  BaseEdge: { name: 'BaseEdge', template: '<path />' },
  EdgeLabelRenderer: { name: 'EdgeLabelRenderer', template: '<div><slot /></div>' },
  getSmoothStepPath: vi.fn(() => ['M0,0 L1,1', 0, 0, 0, 0]),
}))
vi.mock('@vue-flow/core/dist/style.css', () => ({}))
vi.mock('@vue-flow/core/dist/theme-default.css', () => ({}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useRoute: () => ({ params: {} }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('lodash/isEqual', () => ({ default: (a, b) => JSON.stringify(a) === JSON.stringify(b) }))

import WorkflowBuilder from '../WorkflowBuilder.vue'

// canvasContext is injected and read during setup (seed watcher, pickerOpen, etc).
// Provide the full surface the current Vue-Flow-based component touches.
function makeCanvasContext(overrides = {}) {
  return {
    // seed sources read by the structural-sync watcher
    vueFlowNodes: [],
    vueFlowEdges: [],
    stateVersion: 0,
    // graph data
    nodes: [],
    connections: [],
    selectedNode: null,
    // reactive side-pane flags (refs)
    pickerOpen: { value: false },
    flowDetailsOpen: { value: false },
    pendingLabelSelection: { value: null },
    // methods used by event handlers
    setSelectedNode: vi.fn(),
    clearSelection: vi.fn(),
    deleteNode: vi.fn(),
    updateNode: vi.fn(),
    removeConnection: vi.fn(),
    handleAddNodeAt: vi.fn(),
    handleAddInnerLoopNode: vi.fn(),
    handleAddInnerLoopNodeAfter: vi.fn(),
    handleConnectionEnd: vi.fn(),
    handleDrop: vi.fn(),
    handleUndo: vi.fn(),
    handleRedo: vi.fn(),
    handleKeyDown: vi.fn(),
    handleKeyUp: vi.fn(),
    setZoom: vi.fn(),
    setMeasureFn: vi.fn(),
    getAllNodes: vi.fn(() => []),
    finalizeLabelSelection: vi.fn(),
    cancelLabelSelection: vi.fn(),
    ...overrides,
  }
}

function createWrapper(canvasCtxOverrides = {}, propsOverrides = {}) {
  const canvasContext = makeCanvasContext(canvasCtxOverrides)
  const wrapper = shallowMount(WorkflowBuilder, {
    props: { viewMode: false, ...propsOverrides },
    global: {
      provide: { canvasContext },
      stubs: {
        VueFlow: { name: 'VueFlow', template: '<div class="stub-vueflow"><slot /></div>' },
        WorkflowToolbar: { template: '<div class="mock-toolbar" />' },
        WorkflowNode: { template: '<div class="mock-node" />' },
        LoopNode: { template: '<div class="mock-loop" />' },
        WorkflowEdge: { template: '<div class="mock-edge" />' },
        NodeEditDrawer: { template: '<div class="mock-drawer" />' },
      },
    },
  })
  return { wrapper, canvasContext }
}

function setup(wrapper) {
  return wrapper.vm.$.setupState
}

describe('WorkflowBuilder', () => {
  afterEach(() => vi.restoreAllMocks())

  // ─── rendering ──────────────────────────────────────────────────────────

  it('renders the workflow-builder container', () => {
    const { wrapper } = createWrapper()
    expect(wrapper.find('.workflow-builder').exists()).toBe(true)
  })

  it('has the correct component name', () => {
    expect(WorkflowBuilder.name || WorkflowBuilder.__name).toMatch(/WorkflowBuilder/i)
  })

  it('renders the canvas pane and toolbar', () => {
    const { wrapper } = createWrapper()
    expect(wrapper.find('.wf-canvas-pane').exists()).toBe(true)
    expect(wrapper.find('.mock-toolbar').exists()).toBe(true)
  })

  it('renders the inline side pane host', () => {
    const { wrapper } = createWrapper()
    expect(wrapper.find('.wf-side-pane').exists()).toBe(true)
  })

  it('does not show NodeEditDrawer by default', () => {
    const { wrapper } = createWrapper()
    expect(wrapper.find('.mock-drawer').exists()).toBe(false)
  })

  it('accepts viewMode prop', () => {
    const { wrapper } = createWrapper({}, { viewMode: true })
    expect(wrapper.props('viewMode')).toBe(true)
  })

  // ─── key listeners ──────────────────────────────────────────────────────

  it('registers keydown/keyup listeners on mount', () => {
    const addSpy = vi.spyOn(window, 'addEventListener')
    createWrapper()
    expect(addSpy).toHaveBeenCalledWith('keydown', expect.any(Function))
    expect(addSpy).toHaveBeenCalledWith('keyup', expect.any(Function))
  })

  it('removes keydown/keyup listeners on unmount', () => {
    const removeSpy = vi.spyOn(window, 'removeEventListener')
    const { wrapper } = createWrapper()
    wrapper.unmount()
    expect(removeSpy).toHaveBeenCalledWith('keydown', expect.any(Function))
    expect(removeSpy).toHaveBeenCalledWith('keyup', expect.any(Function))
  })

  // ─── handleEditNode ─────────────────────────────────────────────────────

  describe('handleEditNode', () => {
    it('sets the selected node and opens the edit drawer', () => {
      const setSelectedNode = vi.fn()
      const { wrapper } = createWrapper({ setSelectedNode })
      const node = { id: 'n1', type: 'action' }
      setup(wrapper).handleEditNode(node)
      expect(setSelectedNode).toHaveBeenCalledWith(node)
      expect(setup(wrapper).isEditDrawerOpen).toBe(true)
    })
  })

  // ─── onNodeClick ────────────────────────────────────────────────────────

  describe('onNodeClick', () => {
    it('selects the node data and opens the drawer', () => {
      const setSelectedNode = vi.fn()
      const { wrapper } = createWrapper({ setSelectedNode })
      const data = { id: 'n1', type: 'action' }
      setup(wrapper).onNodeClick({ event: {}, node: { data } })
      expect(setSelectedNode).toHaveBeenCalledWith(data)
      expect(setup(wrapper).isEditDrawerOpen).toBe(true)
    })

    it('does nothing when node has no data', () => {
      const setSelectedNode = vi.fn()
      const { wrapper } = createWrapper({ setSelectedNode })
      setup(wrapper).onNodeClick({ event: {}, node: {} })
      expect(setSelectedNode).not.toHaveBeenCalled()
      expect(setup(wrapper).isEditDrawerOpen).toBe(false)
    })
  })

  // ─── handleDeleteNode ───────────────────────────────────────────────────

  describe('handleDeleteNode', () => {
    it('asks the context to delete the node by id', () => {
      const deleteNode = vi.fn()
      const { wrapper } = createWrapper({ deleteNode })
      setup(wrapper).handleDeleteNode({ id: 'n9' })
      expect(deleteNode).toHaveBeenCalledWith('n9')
    })
  })

  // ─── handleNodeEditCancel ───────────────────────────────────────────────

  describe('handleNodeEditCancel', () => {
    it('closes the drawer and clears selection', () => {
      const clearSelection = vi.fn()
      const { wrapper } = createWrapper({ clearSelection })
      setup(wrapper).handleEditNode({ id: 'n1', type: 'action' })
      expect(setup(wrapper).isEditDrawerOpen).toBe(true)
      setup(wrapper).handleNodeEditCancel()
      expect(setup(wrapper).isEditDrawerOpen).toBe(false)
      expect(clearSelection).toHaveBeenCalled()
    })
  })

  // ─── handlePaneClick ────────────────────────────────────────────────────

  describe('handlePaneClick', () => {
    it('clears selection when no panel is open', () => {
      const clearSelection = vi.fn()
      const { wrapper } = createWrapper({ clearSelection })
      setup(wrapper).handlePaneClick()
      expect(clearSelection).toHaveBeenCalled()
    })

    it('does NOT clear selection while the edit drawer is open', () => {
      const clearSelection = vi.fn()
      const { wrapper } = createWrapper({ clearSelection })
      setup(wrapper).handleEditNode({ id: 'n1', type: 'action' })
      clearSelection.mockClear()
      setup(wrapper).handlePaneClick()
      expect(clearSelection).not.toHaveBeenCalled()
    })
  })

  // ─── handleNodeEditSubmit ───────────────────────────────────────────────

  describe('handleNodeEditSubmit', () => {
    it('updates the node when changes are detected, then closes the drawer', () => {
      const updateNode = vi.fn()
      const clearSelection = vi.fn()
      const selectedNode = {
        id: 'n1',
        type: 'action',
        title: 'Old Title',
        description: 'old desc',
        executionNodeIdentifier: '',
        configuration: { actions: [] },
        output: {},
        isConfigured: true,
      }
      const { wrapper } = createWrapper({ updateNode, clearSelection, selectedNode })
      setup(wrapper).handleEditNode(selectedNode)
      setup(wrapper).handleNodeEditSubmit({
        title: 'New Title',
        description: 'new desc',
        executionNodeIdentifier: '',
        configuration: { actions: [{ key: 'statusId' }] },
        output: {},
      })
      expect(updateNode).toHaveBeenCalled()
      expect(setup(wrapper).isEditDrawerOpen).toBe(false)
      expect(clearSelection).toHaveBeenCalled()
    })

    it('does not update when data is unchanged and node is already configured', () => {
      const updateNode = vi.fn()
      const selectedNode = {
        id: 'n1',
        type: 'action',
        title: 'Same Title',
        description: 'same desc',
        executionNodeIdentifier: 'eni',
        configuration: { actions: [] },
        output: {},
        isConfigured: true,
      }
      const { wrapper } = createWrapper({ updateNode, selectedNode })
      setup(wrapper).handleEditNode(selectedNode)
      setup(wrapper).handleNodeEditSubmit({
        title: 'Same Title',
        description: 'same desc',
        executionNodeIdentifier: 'eni',
        configuration: { actions: [] },
        output: {},
      })
      expect(updateNode).not.toHaveBeenCalled()
    })
  })

  // ─── handleGoToNode ─────────────────────────────────────────────────────

  describe('handleGoToNode', () => {
    it('reselects the source node and keeps the drawer open', () => {
      const setSelectedNode = vi.fn()
      const target = { id: 'src', type: 'trigger' }
      const { wrapper } = createWrapper({
        setSelectedNode,
        getAllNodes: vi.fn(() => [target]),
      })
      setup(wrapper).handleGoToNode('src')
      expect(setSelectedNode).toHaveBeenCalledWith(target)
      expect(setup(wrapper).isEditDrawerOpen).toBe(true)
    })
  })

  // ─── handleDeleteFromDrawer ─────────────────────────────────────────────

  describe('handleDeleteFromDrawer', () => {
    it('deletes the node, closes the drawer and clears selection', () => {
      const deleteNode = vi.fn()
      const clearSelection = vi.fn()
      const { wrapper } = createWrapper({ deleteNode, clearSelection })
      setup(wrapper).handleEditNode({ id: 'n1', type: 'action' })
      setup(wrapper).handleDeleteFromDrawer('n1')
      expect(deleteNode).toHaveBeenCalledWith('n1')
      expect(setup(wrapper).isEditDrawerOpen).toBe(false)
      expect(clearSelection).toHaveBeenCalled()
    })
  })

  // ─── emits ──────────────────────────────────────────────────────────────

  describe('emits', () => {
    it('emits mounted on nextTick after mount', async () => {
      const { wrapper } = createWrapper()
      await wrapper.vm.$nextTick()
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('mounted')).toBeTruthy()
    })

    it('emits canvas-mounted after mount', async () => {
      const { wrapper } = createWrapper()
      await wrapper.vm.$nextTick()
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('canvas-mounted')).toBeTruthy()
    })
  })

  describe('openEditPanel', () => {
    it('installs canvasContext.openEditPanel and opens the edit drawer when called', async () => {
      const { wrapper, canvasContext } = createWrapper()
      await wrapper.vm.$nextTick()

      expect(typeof canvasContext.openEditPanel).toBe('function')
      expect(wrapper.vm.$.setupState.isEditDrawerOpen).toBe(false)

      canvasContext.openEditPanel()
      await wrapper.vm.$nextTick()

      expect(wrapper.vm.$.setupState.isEditDrawerOpen).toBe(true)
      expect(wrapper.find('.mock-drawer').exists()).toBe(true)
    })
  })

  // ─── resizable side pane ──────────────────────────────────────────────────
  describe('resizable side pane', () => {
    afterEach(() => localStorage.clear())

    it('defaults paneWidth to 550', () => {
      localStorage.clear()
      const { wrapper } = createWrapper()
      expect(setup(wrapper).paneWidth).toBe(550)
    })

    it('startPaneResize widens as the cursor drags left and clamps to [400, 650]', () => {
      localStorage.clear()
      const { wrapper } = createWrapper()
      const s = setup(wrapper)

      s.startPaneResize({ preventDefault: vi.fn(), clientX: 1000 })
      // drag left 50px → +50 width (from the 550 default)
      window.dispatchEvent(new MouseEvent('mousemove', { clientX: 950 }))
      expect(s.paneWidth).toBe(600)
      // drag far left → clamp to the 650 max
      window.dispatchEvent(new MouseEvent('mousemove', { clientX: 0 }))
      expect(s.paneWidth).toBe(650)
      // drag right past the start → clamp to the 400 min
      window.dispatchEvent(new MouseEvent('mousemove', { clientX: 2000 }))
      expect(s.paneWidth).toBe(400)
      window.dispatchEvent(new MouseEvent('mouseup'))
    })

    it('paneStyle applies the pane width only while the pane is open', async () => {
      localStorage.clear()
      const { wrapper } = createWrapper()
      const s = setup(wrapper)
      expect(s.paneStyle).toEqual({})
      s.isEditDrawerOpen = true
      await wrapper.vm.$nextTick()
      expect(s.paneStyle).toEqual({ flexBasis: '550px', width: '550px' })
    })
  })

  // ─── close drawer when its node is deleted ────────────────────────────────
  // Covers every delete path (node button, drawer header, keyboard Delete): the drawer
  // closes once its node no longer exists in the graph — incl. an inner node whose parent
  // loop was deleted (findNodeById walks the flattened tree).
  describe('drawer auto-close on node deletion', () => {
    it('closes the drawer once its node disappears from the graph', async () => {
      const nodeExists = ref(true)
      const { wrapper } = createWrapper({
        selectedNode: { id: 'n1', title: 'X', type: 'action' },
        findNodeById: (id) => (nodeExists.value ? { id } : null),
      })
      const s = setup(wrapper)

      s.isEditDrawerOpen = true
      await wrapper.vm.$nextTick() // drawerNodeId records 'n1'
      expect(s.isEditDrawerOpen).toBe(true)

      nodeExists.value = false // node (or its parent loop) deleted
      await wrapper.vm.$nextTick()
      expect(s.isEditDrawerOpen).toBe(false)
    })

    it('keeps the drawer open while its node still exists', async () => {
      const { wrapper, canvasContext } = createWrapper({
        selectedNode: { id: 'n1', title: 'X', type: 'action' },
        findNodeById: (id) => ({ id }),
      })
      const s = setup(wrapper)
      s.isEditDrawerOpen = true
      await wrapper.vm.$nextTick()
      expect(s.isEditDrawerOpen).toBe(true)
      expect(canvasContext.clearSelection).not.toHaveBeenCalled()
    })
  })

  // ─── canvas seeding ─────────────────────────────────────────────────────
  //
  // Vue Flow draws edges from handle bounds it MEASURES in the DOM. A node seeded in
  // the same pass as its edge can still be unmeasured, leaving the edge with no anchor
  // to paint to — inner-loop children hit this hardest, since they resolve against a
  // parent loop box that is itself still settling. Dragging a node forces that
  // re-measure, which is why a missing edge pops in the moment you move something.
  // The seed does it up front instead.
  describe('canvas seeding', () => {
    // A VueFlow stub that exposes the two store methods the seed watcher calls. The
    // file-level stub has neither, which is why the existing specs exercise only the
    // optional-chaining guards.
    function flowStubWith(spies) {
      return {
        name: 'VueFlow',
        template: '<div class="stub-vueflow"><slot /></div>',
        methods: spies,
      }
    }

    function mountWithFlowStore(spies, ctxOverrides = {}) {
      const canvasContext = reactive(makeCanvasContext(ctxOverrides))
      const wrapper = shallowMount(WorkflowBuilder, {
        props: { viewMode: false },
        global: {
          provide: { canvasContext },
          stubs: {
            VueFlow: flowStubWith(spies),
            WorkflowToolbar: { template: '<div class="mock-toolbar" />' },
            WorkflowNode: { template: '<div class="mock-node" />' },
            LoopNode: { template: '<div class="mock-loop" />' },
            WorkflowEdge: { template: '<div class="mock-edge" />' },
            NodeEditDrawer: { template: '<div class="mock-drawer" />' },
          },
        },
      })
      return { wrapper, canvasContext }
    }

    async function settle(wrapper) {
      await wrapper.vm.$nextTick()
      await wrapper.vm.$nextTick()
      await wrapper.vm.$nextTick()
    }

    const seedGraph = {
      vueFlowNodes: [{ id: 'loop-1' }, { id: 'inner-a' }, { id: 'inner-b' }],
      vueFlowEdges: [{ id: 'c1', source: 'inner-a', target: 'inner-b' }],
    }

    it('re-measures node internals after seeding edges', async () => {
      const spies = { setEdges: vi.fn(), updateNodeInternals: vi.fn() }
      const { wrapper } = mountWithFlowStore(spies, seedGraph)
      await settle(wrapper)

      expect(spies.setEdges).toHaveBeenCalledWith([
        expect.objectContaining({ id: 'c1', source: 'inner-a', target: 'inner-b' }),
      ])
      expect(spies.updateNodeInternals).toHaveBeenCalled()
    })

    it('re-measures AFTER the edges are set, never before', async () => {
      const order = []
      const spies = {
        setEdges: vi.fn(() => order.push('setEdges')),
        updateNodeInternals: vi.fn(() => order.push('updateNodeInternals')),
      }
      const { wrapper } = mountWithFlowStore(spies, seedGraph)
      await settle(wrapper)

      // Measuring before the edges exist would leave them unanchored — the exact bug.
      expect(order).toEqual(['setEdges', 'updateNodeInternals'])
    })

    it('re-measures with no node ids, so every node is covered', async () => {
      const spies = { setEdges: vi.fn(), updateNodeInternals: vi.fn() }
      const { wrapper } = mountWithFlowStore(spies, seedGraph)
      await settle(wrapper)

      // Inner-loop children are the ones that go unmeasured; passing no ids updates all
      // nodes, so they are covered without the seed having to know which are nested.
      expect(spies.updateNodeInternals).toHaveBeenCalledWith()
    })

    it('re-seeds and re-measures when the graph structure changes', async () => {
      const spies = { setEdges: vi.fn(), updateNodeInternals: vi.fn() }
      const { wrapper, canvasContext } = mountWithFlowStore(spies, seedGraph)
      await settle(wrapper)
      spies.setEdges.mockClear()
      spies.updateNodeInternals.mockClear()

      canvasContext.vueFlowNodes = [...seedGraph.vueFlowNodes, { id: 'inner-c' }]
      canvasContext.vueFlowEdges = [
        ...seedGraph.vueFlowEdges,
        { id: 'c2', source: 'inner-b', target: 'inner-c' },
      ]
      await settle(wrapper)

      expect(spies.setEdges).toHaveBeenCalledTimes(1)
      expect(spies.updateNodeInternals).toHaveBeenCalledTimes(1)
    })

    it('skips the re-measure when nothing changed', async () => {
      const spies = { setEdges: vi.fn(), updateNodeInternals: vi.fn() }
      const { wrapper, canvasContext } = mountWithFlowStore(spies, seedGraph)
      await settle(wrapper)
      spies.setEdges.mockClear()
      spies.updateNodeInternals.mockClear()

      // New array identities, identical ids and stateVersion — the watcher fires but
      // must early-return, so re-measuring stays tied to real changes.
      canvasContext.vueFlowNodes = [...seedGraph.vueFlowNodes]
      canvasContext.vueFlowEdges = [...seedGraph.vueFlowEdges]
      await settle(wrapper)

      expect(spies.setEdges).not.toHaveBeenCalled()
      expect(spies.updateNodeInternals).not.toHaveBeenCalled()
    })

    it('re-measures on an in-place mutation signalled by stateVersion', async () => {
      const spies = { setEdges: vi.fn(), updateNodeInternals: vi.fn() }
      const { wrapper, canvasContext } = mountWithFlowStore(spies, seedGraph)
      await settle(wrapper)
      spies.updateNodeInternals.mockClear()

      // Same node/edge ids — only content changed (e.g. a node grew after an edit),
      // which shifts handle positions just as much as a structural change.
      canvasContext.stateVersion = 1
      await settle(wrapper)

      expect(spies.updateNodeInternals).toHaveBeenCalledTimes(1)
    })

    it('does not throw when the flow store exposes neither method', async () => {
      // Guards the optional chaining: an unmounted/partial ref must not break seeding.
      const { wrapper } = mountWithFlowStore({}, seedGraph)
      await expect(settle(wrapper)).resolves.toBeUndefined()
      expect(wrapper.find('.workflow-builder').exists()).toBe(true)
    })

    it('does not throw when the store can set edges but cannot re-measure', async () => {
      const spies = { setEdges: vi.fn() }
      const { wrapper } = mountWithFlowStore(spies, seedGraph)
      await settle(wrapper)
      expect(spies.setEdges).toHaveBeenCalled()
      expect(wrapper.find('.workflow-builder').exists()).toBe(true)
    })
  })
})
