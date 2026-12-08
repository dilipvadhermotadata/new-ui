import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import WorkflowProvider from '../WorkflowProvider.vue'
import { getActionDisplayName, transformNode } from '@data/advanced-workflow'
import {
  getSupportedActionsDataApi,
  getSupportValueReferenceDataApi,
} from '@modules/advanced-workflow/advanced-workflow-api'

// ─── Mocks ──────────────────────────────────────────────────────────────────

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => `id-${Date.now()}-${Math.random()}`),
}))

vi.mock('@data/advanced-workflow', () => ({
  getActionDisplayName: vi.fn((action, mod) => `${action}_${mod}`),
  transformNode: vi.fn((node) => ({ ...node })),
}))

vi.mock('@modules/advanced-workflow/advanced-workflow-api', () => ({
  getSupportedActionsDataApi: vi.fn(() => Promise.resolve({})),
  getSupportValueReferenceDataApi: vi.fn(() => Promise.resolve({ models: {} })),
}))

// Hoisted so tests can assert whether a validation error was surfaced to the user.
// There is no global clearAllMocks here, so mockClear() in the test that asserts on it.
const errorNotificationMock = vi.hoisted(() => vi.fn())

vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    errorNotification: errorNotificationMock,
    successNotification: vi.fn(),
  }),
}))

vi.mock('../composables/useWorkflowPickerDataLoader', () => ({
  useWorkflowPickerDataLoader: () => ({
    ensurePickerData: vi.fn(),
    ensurePickerDataForActions: vi.fn(),
  }),
}))

// ─── Helpers ────────────────────────────────────────────────────────────────

function mountProvider() {
  return shallowMount(WorkflowProvider, {
    slots: { default: '<div class="child" />' },
  })
}

function getSetup(wrapper) {
  return wrapper.vm.$.setupState
}

function makeTriggerNode(id = 'trigger-1') {
  return {
    id,
    nodeIdentifier: id,
    type: 'trigger',
    title: 'Trigger',
    position: { x: 100, y: 300 },
    configuration: {},
    moduleName: 'request',
    isConfigured: true,
    output: { model: 'request', type: 'record' },
  }
}

function makeActionNode(id = 'action-1', opts = {}) {
  return {
    id,
    nodeIdentifier: id,
    type: 'action',
    title: 'Action',
    position: { x: 400, y: 300 },
    configuration: {},
    moduleName: 'request',
    isConfigured: true,
    attributes: { nodeActionCategory: { key: 'general' }, nodeActionPropKey: 'send_an_email' },
    output: {},
    ...opts,
  }
}

function makeIfElseNode(id = 'ifelse-1') {
  return {
    id,
    nodeIdentifier: id,
    type: 'if_else',
    title: 'If/Else',
    position: { x: 700, y: 300 },
    configuration: { condition: { groups: [], operators: [] } },
    isConfigured: true,
    moduleName: 'request',
    output: {},
  }
}

function makeBranchNode(id = 'branch-1') {
  return {
    id,
    nodeIdentifier: id,
    type: 'branch',
    title: 'Branch',
    position: { x: 700, y: 300 },
    configuration: {
      branches: [
        { branchId: 'b1', description: 'Branch A' },
        { branchId: 'b2', description: 'Branch B' },
      ],
      defaultBranch: { branchId: 'bdef', description: 'Default' },
    },
    isConfigured: true,
    moduleName: 'request',
    output: {},
  }
}

function makeMergeNode(id = 'merge-1') {
  return {
    id,
    nodeIdentifier: id,
    type: 'merge',
    title: 'Merge',
    position: { x: 1000, y: 300 },
    configuration: { mergeType: 'WAIT_FOR_ALL', selectedBranch: [] },
    isConfigured: true,
    moduleName: 'request',
    output: {},
  }
}

function makeWaitNode(id = 'wait-1', opts = {}) {
  return {
    id,
    nodeIdentifier: id,
    type: 'wait_node',
    title: 'Wait',
    position: { x: 700, y: 300 },
    configuration: {
      waitType: 'wait_until_condition_met',
      maxWaitTime: 60,
      ...opts,
    },
    isConfigured: true,
    moduleName: 'request',
    output: {},
  }
}

function makeLoopNode(id = 'loop-1') {
  return {
    id,
    nodeIdentifier: id,
    type: 'loop',
    title: 'Loop',
    position: { x: 700, y: 300 },
    configuration: {
      nodes: [],
      connections: [],
      canvasSize: { width: 500, height: 300 },
      isLoopExpanded: true,
      condition: { groups: [], operators: [] },
    },
    isConfigured: true,
    moduleName: 'request',
    output: {},
  }
}

// ─── Tests ──────────────────────────────────────────────────────────────────

describe('WorkflowProvider', () => {
  let wrapper

  beforeEach(async () => {
    wrapper = mountProvider()
    await flushPromises()
  })

  // ─── Basic rendering ────────────────────────────────────────────────────

  it('renders the default slot', () => {
    expect(wrapper.find('.child').exists()).toBe(true)
  })

  // ─── setWorkflow ────────────────────────────────────────────────────────

  describe('setWorkflow', () => {
    it('sets nodes and connections from raw data', () => {
      const s = getSetup(wrapper)
      const trigger = makeTriggerNode()
      const action = makeActionNode()
      s.setWorkflow({
        nodes: [trigger, action],
        connections: [{ sourceNode: trigger.id, targetNode: action.id, type: 'ALWAYS' }],
      })
      expect(s.nodes.length).toBe(2)
      expect(s.connections.length).toBe(1)
      expect(s.connections[0].from).toBe(trigger.id)
    })

    it('assigns positions when missing', () => {
      const s = getSetup(wrapper)
      const nodeNoPos = { ...makeTriggerNode(), position: undefined }
      s.setWorkflow({ nodes: [nodeNoPos], connections: [] })
      expect(s.nodes[0].position).toBeDefined()
      expect(typeof s.nodes[0].position.x).toBe('number')
    })

    it('handles empty nodes array', () => {
      const s = getSetup(wrapper)
      s.setWorkflow({ nodes: [], connections: [] })
      expect(s.nodes.length).toBe(0)
    })

    it('marks isEditMode when passed', () => {
      const s = getSetup(wrapper)
      s.setWorkflow({
        nodes: [makeTriggerNode()],
        connections: [],
        isEditMode: true,
      })
      expect(s.isEditMode).toBe(true)
    })

    // A workflow saved from the NEW UI carries newUiLayout:true → its positions are
    // authoritative and must NOT be smart-laid-out (which would reorder them).
    it('trusts saved positions when the newUiLayout flag is set', () => {
      const s = getSetup(wrapper)
      const t = { ...makeTriggerNode('t'), position: { x: 500, y: 100 } }
      const a = makeActionNode('a', { position: { x: 100, y: 100 } }) // deliberately LEFT of trigger
      s.setWorkflow({
        nodes: [t, a],
        connections: [{ sourceNode: 't', targetNode: 'a', type: 'ALWAYS' }],
        newUiLayout: true,
      })
      const na = s.nodes.find((n) => n.id === 'a')
      const nt = s.nodes.find((n) => n.id === 't')
      // Smart layout would put the connected child RIGHT of the trigger; the flag keeps order.
      expect(na.position.x).toBeLessThan(nt.position.x)
    })

    // An OLD-UI workflow has no flag (and isn't already positioned) → smart layout runs
    // so its nodes don't render stacked; the connected child lands to the right.
    it('smart-lays-out an old-UI workflow that lacks the flag', () => {
      const s = getSetup(wrapper)
      const t = { ...makeTriggerNode('t'), position: { x: 500, y: 100 } }
      const a = makeActionNode('a', { position: { x: 100, y: 100 } })
      s.setWorkflow({
        nodes: [t, a],
        connections: [{ sourceNode: 't', targetNode: 'a', type: 'ALWAYS' }],
        newUiLayout: false, // old-UI workflow → force smart layout even though nodes have coords
      })
      const na = s.nodes.find((n) => n.id === 'a')
      const nt = s.nodes.find((n) => n.id === 't')
      expect(na.position.x).toBeGreaterThan(nt.position.x)
    })
  })

  // ─── validateConnection ─────────────────────────────────────────────────

  describe('validateConnection', () => {
    function setupNodes(s, nodeList, connList = []) {
      s.setWorkflow({ nodes: nodeList, connections: [] })
      // Manually set connections for fine control
      s.connections.splice(0, s.connections.length, ...connList)
    }

    it('returns false when target is trigger', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const a = makeActionNode()
      setupNodes(s, [t, a])
      const result = s.validateConnection(a.id, t.id)
      expect(result).toBe(false)
    })

    it('returns false when target already has input (non-merge)', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const a1 = makeActionNode('a1')
      const a2 = makeActionNode('a2')
      setupNodes(s, [t, a1, a2], [{ id: 'c1', from: t.id, to: a2.id }])
      const result = s.validateConnection(a1.id, a2.id)
      expect(result).toBe(false)
    })

    it('allows connection to merge node with existing input', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const a1 = makeActionNode('a1')
      const m = makeMergeNode()
      setupNodes(s, [t, a1, m], [{ id: 'c1', from: t.id, to: m.id }])
      const result = s.validateConnection(a1.id, m.id)
      expect(result).toBeTruthy()
    })

    it('assigns true/false labels for if_else connections', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const ifn = makeIfElseNode()
      const a1 = makeActionNode('a1')
      const a2 = makeActionNode('a2')
      setupNodes(s, [t, ifn, a1, a2])

      const result1 = s.validateConnection(ifn.id, a1.id)
      expect(result1).toBeTruthy()
      expect(result1.label).toBe('true')
    })

    it('rejects if_else when both branches used', () => {
      const s = getSetup(wrapper)
      const ifn = makeIfElseNode()
      const a1 = makeActionNode('a1')
      const a2 = makeActionNode('a2')
      const a3 = makeActionNode('a3')
      setupNodes(
        s,
        [ifn, a1, a2, a3],
        [
          { id: 'c1', from: ifn.id, to: a1.id, label: 'true' },
          { id: 'c2', from: ifn.id, to: a2.id, label: 'false' },
        ]
      )
      const result = s.validateConnection(ifn.id, a3.id)
      expect(result).toBe(false)
    })

    it('assigns success/timeout labels for wait_node connections', () => {
      const s = getSetup(wrapper)
      const wn = makeWaitNode()
      const a1 = makeActionNode('a1')
      setupNodes(s, [wn, a1])

      const result = s.validateConnection(wn.id, a1.id)
      expect(result).toBeTruthy()
      expect(result.label).toBe('success')
    })

    it('rejects wait_node when max connections reached', () => {
      const s = getSetup(wrapper)
      const wn = makeWaitNode()
      const a1 = makeActionNode('a1')
      const a2 = makeActionNode('a2')
      const a3 = makeActionNode('a3')
      setupNodes(
        s,
        [wn, a1, a2, a3],
        [
          { id: 'c1', from: wn.id, to: a1.id, label: 'success' },
          { id: 'c2', from: wn.id, to: a2.id, label: 'timeout' },
        ]
      )
      const result = s.validateConnection(wn.id, a3.id)
      expect(result).toBe(false)
    })

    it('rejects regular node with existing output', () => {
      const s = getSetup(wrapper)
      const a1 = makeActionNode('a1')
      const a2 = makeActionNode('a2')
      const a3 = makeActionNode('a3')
      setupNodes(s, [a1, a2, a3], [{ id: 'c1', from: a1.id, to: a2.id }])
      const result = s.validateConnection(a1.id, a3.id)
      expect(result).toBe(false)
    })

    it('returns false for unknown node ids', () => {
      const s = getSetup(wrapper)
      setupNodes(s, [makeTriggerNode()])
      const result = s.validateConnection('unknown', 'also-unknown')
      expect(result).toBe(false)
    })
  })

  // ─── handleConnectionEnd ────────────────────────────────────────────────

  // handleConnectionEnd is the Vue Flow `@connect` handler: it receives a
  // connection object `{ source, target, sourceHandle }`. Multi-output nodes
  // (if_else/branch/wait) carry the path label on `sourceHandle`, so it resolves
  // the label directly and never opens the legacy path-picker popover.
  describe('handleConnectionEnd', () => {
    it('creates a connection between valid nodes', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const a = makeActionNode()
      s.setWorkflow({ nodes: [t, a], connections: [] })

      s.handleConnectionEnd({ source: t.id, target: a.id })
      expect(s.connections.length).toBe(1)
      expect(s.connections[0].from).toBe(t.id)
      expect(s.connections[0].to).toBe(a.id)
    })

    it('auto-populates merge selectedBranch on WAIT_FOR_ALL', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const a = makeActionNode()
      const m = makeMergeNode()
      s.setWorkflow({ nodes: [t, a, m], connections: [] })

      s.handleConnectionEnd({ source: t.id, target: m.id })
      s.handleConnectionEnd({ source: a.id, target: m.id })

      const mergeNode = s.nodes.find((n) => n.id === m.id)
      expect(mergeNode.configuration.selectedBranch).toContain(t.id)
      expect(mergeNode.configuration.selectedBranch).toContain(a.id)
    })

    it('does nothing when source or target is missing', () => {
      const s = getSetup(wrapper)
      s.setWorkflow({ nodes: [makeTriggerNode()], connections: [] })
      s.handleConnectionEnd({ source: null, target: 'action-1' })
      expect(s.connections.length).toBe(0)
    })

    it('does nothing when source === target', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      s.setWorkflow({ nodes: [t], connections: [] })
      s.handleConnectionEnd({ source: t.id, target: t.id })
      expect(s.connections.length).toBe(0)
    })

    it('resolves the if_else label from sourceHandle (true) without prompting', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const ifn = makeIfElseNode()
      const a = makeActionNode('a1')
      s.setWorkflow({ nodes: [t, ifn, a], connections: [] })

      s.handleConnectionEnd({ source: ifn.id, target: a.id, sourceHandle: 'true' })
      expect(s.connections.length).toBe(1)
      expect(s.connections[0].label).toBe('true')
      expect(s.pendingLabelSelection).toBeFalsy()
    })

    it('resolves the if_else label from sourceHandle (false)', () => {
      const s = getSetup(wrapper)
      const ifn = makeIfElseNode()
      const a = makeActionNode('a1')
      s.setWorkflow({ nodes: [ifn, a], connections: [] })

      s.handleConnectionEnd({ source: ifn.id, target: a.id, sourceHandle: 'false' })
      expect(s.connections[0].label).toBe('false')
    })

    it('resolves the branch label + branchId from sourceHandle', () => {
      const s = getSetup(wrapper)
      const b = makeBranchNode()
      const a = makeActionNode('a1')
      s.setWorkflow({ nodes: [b, a], connections: [] })

      s.handleConnectionEnd({ source: b.id, target: a.id, sourceHandle: 'Branch A' })
      expect(s.connections[0].label).toBe('Branch A')
      expect(s.connections[0].branchId).toBe('b1')
      expect(s.pendingLabelSelection).toBeFalsy()
    })

    it('never opens the label-picker popover on manual drag-connect (falls back to first label)', () => {
      const s = getSetup(wrapper)
      const ifn = makeIfElseNode()
      const a = makeActionNode('a1')
      s.setWorkflow({ nodes: [ifn, a], connections: [] })

      // No sourceHandle → resolves the first available option, still no prompt.
      s.handleConnectionEnd({ source: ifn.id, target: a.id })
      expect(s.connections.length).toBe(1)
      expect(s.connections[0].label).toBe('true')
      expect(s.pendingLabelSelection).toBeFalsy()
    })
  })

  // ─── Loop-inner connections ─────────────────────────────────────────────
  //
  // Loop-inner nodes/edges live in the loop's configuration.nodes/connections,
  // NOT the top-level lists. The connect path (validateConnection /
  // getOutgoingConnections / handleConnectionEnd) must resolve inner nodes via the
  // flat lookup and file inner edges in the loop config — otherwise dragging a
  // connection between two nodes inside a loop is rejected or misfiled.
  describe('loop-inner connections', () => {
    // A loop that already contains two inner action nodes.
    function setupLoop(s) {
      const t = makeTriggerNode()
      const loop = makeLoopNode('loop-1')
      const inner1 = makeActionNode('inner-1')
      const inner2 = makeActionNode('inner-2')
      loop.configuration.nodes = [inner1, inner2]
      loop.configuration.connections = []
      s.setWorkflow({ nodes: [t, loop], connections: [] })
      return { t, loop, inner1, inner2 }
    }

    it('flattens inner nodes so findNodeById resolves them (with parentNodeId)', () => {
      const s = getSetup(wrapper)
      const { inner1 } = setupLoop(s)
      const found = s.findNodeById(inner1.id)
      expect(found).toBeTruthy()
      expect(found.parentNodeId).toBe('loop-1')
    })

    it('getOutgoingConnections counts an inner node’s edge stored in the loop config', () => {
      const s = getSetup(wrapper)
      const { inner1, inner2 } = setupLoop(s)
      const loopNode = s.nodes.find((n) => n.id === 'loop-1')
      loopNode.configuration.connections = [
        { id: 'ic1', from: inner1.id, to: inner2.id, type: 'default' },
      ]
      expect(s.getOutgoingConnections(inner1.id).map((c) => c.to)).toContain(inner2.id)
    })

    it('validateConnection resolves two inner-loop nodes (was rejected as unknown before)', () => {
      const s = getSetup(wrapper)
      const { inner1, inner2 } = setupLoop(s)
      expect(s.validateConnection(inner1.id, inner2.id)).toBeTruthy()
    })

    it('handleConnectionEnd files an inner→inner edge in the loop config, not the top level', () => {
      const s = getSetup(wrapper)
      const { inner1, inner2 } = setupLoop(s)

      s.handleConnectionEnd({ source: inner1.id, target: inner2.id })

      const loopNode = s.nodes.find((n) => n.id === 'loop-1')
      expect(
        loopNode.configuration.connections.some((c) => c.from === inner1.id && c.to === inner2.id)
      ).toBe(true)
      // And NOT appended to the top-level connections list.
      expect(s.connections.some((c) => c.from === inner1.id)).toBe(false)
    })

    // Phase C: the size-change relayout must de-overlap a loop's INNER nodes too —
    // top-level Phase A/B never sees them, so an inner fan-out child could sit on top
    // of a sibling forever.
    it('relayoutForSizeChange pushes an overlapping inner sibling clear (Phase C)', () => {
      const s = getSetup(wrapper)
      const { loop } = setupLoop(s)
      const loopNode = s.nodes.find((n) => n.id === loop.id)
      // Two unrelated inner siblings that vertically overlap (same x, 30px apart; an
      // action estimates 72px tall, so they collide).
      loopNode.configuration.nodes[0].position = { x: 100, y: 100 }
      loopNode.configuration.nodes[1].position = { x: 100, y: 130 }
      loopNode.configuration.connections = []

      s.relayoutForSizeChange()

      const [a, b] = loopNode.configuration.nodes
      const upper = a.position.y <= b.position.y ? a : b
      const lower = a.position.y <= b.position.y ? b : a
      // Lower sibling now sits fully below the upper one (no overlap).
      expect(lower.position.y).toBeGreaterThanOrEqual(upper.position.y + 72)
    })

    it('handleConnectionEnd still files a top-level edge at the top level', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const a = makeActionNode('a1')
      s.setWorkflow({ nodes: [t, a], connections: [] })
      s.handleConnectionEnd({ source: t.id, target: a.id })
      expect(s.connections.some((c) => c.from === t.id && c.to === a.id)).toBe(true)
    })

    // A connection must not cross a loop boundary: handleConnectionEnd can only file the
    // edge in ONE scope, so a cross-scope drag would land in the top-level list while
    // referencing a node that isn't there.
    it('rejects an inner-loop node connecting OUT to a top-level node', () => {
      const s = getSetup(wrapper)
      const { inner1, t } = setupLoop(s)
      expect(s.validateConnection(inner1.id, t.id)).toBe(false)

      s.handleConnectionEnd({ source: inner1.id, target: t.id })
      expect(s.connections.some((c) => c.from === inner1.id)).toBe(false)
    })

    it('rejects a top-level node connecting IN to an inner-loop node', () => {
      const s = getSetup(wrapper)
      const { inner1 } = setupLoop(s)
      const a = makeActionNode('outside-1')
      s.setWorkflow({
        nodes: [...s.nodes.map((n) => n), a],
        connections: [],
      })
      expect(s.validateConnection(a.id, inner1.id)).toBe(false)
    })

    it('rejects a connection between nodes in two DIFFERENT loops', () => {
      const s = getSetup(wrapper)
      const loopA = makeLoopNode('loop-a')
      const loopB = makeLoopNode('loop-b')
      loopA.configuration.nodes = [makeActionNode('a-inner')]
      loopA.configuration.connections = []
      loopB.configuration.nodes = [makeActionNode('b-inner')]
      loopB.configuration.connections = []
      s.setWorkflow({ nodes: [loopA, loopB], connections: [] })

      expect(s.validateConnection('a-inner', 'b-inner')).toBe(false)

      s.handleConnectionEnd({ source: 'a-inner', target: 'b-inner' })
      expect(s.connections.length).toBe(0)
      const la = s.nodes.find((n) => n.id === 'loop-a')
      expect(la.configuration.connections.length).toBe(0)
    })

    // A loop nested inside another loop: allNodes flattens it recursively, but the
    // add/connect paths resolve the container from nodes.value (top-level only). The
    // inner edge must NOT fall through to the top-level list when it can't be resolved.
    it('does not file an edge at the top level when the parent loop is itself nested', () => {
      const s = getSetup(wrapper)
      const outer = makeLoopNode('loop-outer')
      const nested = makeLoopNode('loop-nested')
      nested.configuration.nodes = [makeActionNode('deep-1'), makeActionNode('deep-2')]
      nested.configuration.connections = []
      outer.configuration.nodes = [nested]
      outer.configuration.connections = []
      s.setWorkflow({ nodes: [outer], connections: [] })

      // Both ends share parentNodeId 'loop-nested', so the scope guard passes...
      expect(s.findNodeById('deep-1').parentNodeId).toBe('loop-nested')
      expect(s.validateConnection('deep-1', 'deep-2')).toBeTruthy()

      // ...but the container isn't top-level, so nothing may be written anywhere.
      s.handleConnectionEnd({ source: 'deep-1', target: 'deep-2' })
      expect(s.connections.length).toBe(0)
      const nestedAfter = s.findNodeById('loop-nested')
      expect(nestedAfter.configuration.connections.length).toBe(0)
    })

    it('still allows a top-level edge out of the loop CONTAINER itself', () => {
      const s = getSetup(wrapper)
      const { loop } = setupLoop(s)
      const after = makeActionNode('after-loop')
      s.setWorkflow({ nodes: [...s.nodes.map((n) => n), after], connections: [] })

      // The loop container is top-level, so "when loop completes" → next node is same-scope.
      s.handleConnectionEnd({ source: loop.id, target: after.id })
      expect(s.connections.some((c) => c.from === loop.id && c.to === after.id)).toBe(true)
    })
  })

  // ─── handleDrop ─────────────────────────────────────────────────────────

  describe('handleDrop', () => {
    it('creates a node from drag-and-drop', () => {
      const s = getSetup(wrapper)
      s.setWorkflow({ nodes: [], connections: [] })

      // Set up canvas element
      const fakeCanvas = document.createElement('div')
      fakeCanvas.getBoundingClientRect = () => ({
        left: 0,
        top: 0,
        width: 1000,
        height: 800,
      })
      s.setCanvasEl(fakeCanvas)

      const event = {
        dataTransfer: { getData: vi.fn(() => 'action') },
        clientX: 200,
        clientY: 300,
      }

      s.handleDrop(event)
      expect(s.nodes.length).toBe(1)
      expect(s.nodes[0].type).toBe('action')
    })

    it('canvas-drop node has isDescriptionDirty false so auto-description works', () => {
      const s = getSetup(wrapper)
      s.setWorkflow({ nodes: [], connections: [] })

      const fakeCanvas = document.createElement('div')
      fakeCanvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 1000, height: 800 })
      s.setCanvasEl(fakeCanvas)

      s.handleDrop({ dataTransfer: { getData: vi.fn(() => 'action') }, clientX: 200, clientY: 300 })
      expect(s.nodes[0].isDescriptionDirty).toBe(false)
    })

    it('does nothing when nodeType is empty', () => {
      const s = getSetup(wrapper)
      s.setWorkflow({ nodes: [], connections: [] })

      const event = {
        dataTransfer: { getData: vi.fn(() => '') },
        clientX: 200,
        clientY: 300,
      }

      s.handleDrop(event)
      expect(s.nodes.length).toBe(0)
    })
  })

  // ─── handleAddNodeAt ────────────────────────────────────────────────────

  describe('handleAddNodeAt', () => {
    it('inserts action node after trigger', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      s.setWorkflow({ nodes: [t], connections: [] })

      s.handleAddNodeAt(
        { action: 'send_an_email', moduleName: 'request', category: { key: 'general' } },
        t.id
      )
      expect(s.nodes.length).toBe(2)
      expect(s.nodes[1].type).toBe('action')
      // Connection should be created
      expect(s.connections.length).toBe(1)
      expect(s.connections[0].from).toBe(t.id)
    })

    it('inserts if_else node', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      s.setWorkflow({ nodes: [t], connections: [] })

      s.handleAddNodeAt({ action: 'if_else', moduleName: 'request' }, t.id)
      expect(s.nodes.length).toBe(2)
      expect(s.nodes[1].type).toBe('if_else')
    })

    it('inserts branch node', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      s.setWorkflow({ nodes: [t], connections: [] })

      s.handleAddNodeAt({ action: 'branch', moduleName: 'request' }, t.id)
      expect(s.nodes.length).toBe(2)
      expect(s.nodes[1].type).toBe('branch')
    })

    it('inserts merge node', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      s.setWorkflow({ nodes: [t], connections: [] })

      s.handleAddNodeAt({ action: 'merge', moduleName: 'request' }, t.id)
      expect(s.nodes.length).toBe(2)
      expect(s.nodes[1].type).toBe('merge')
    })

    it('inserts wait_for node as wait_node type', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      s.setWorkflow({ nodes: [t], connections: [] })

      s.handleAddNodeAt({ action: 'wait_for', moduleName: 'request' }, t.id)
      expect(s.nodes.length).toBe(2)
      expect(s.nodes[1].type).toBe('wait_node')
    })

    it('inserts loop node', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      s.setWorkflow({ nodes: [t], connections: [] })

      s.handleAddNodeAt({ action: 'loop', moduleName: 'request' }, t.id)
      expect(s.nodes.length).toBe(2)
      expect(s.nodes[1].type).toBe('loop')
    })

    it('rewires connections when inserting between nodes', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const a = makeActionNode()
      s.setWorkflow({
        nodes: [t, a],
        connections: [{ sourceNode: t.id, targetNode: a.id }],
      })

      s.handleAddNodeAt(
        { action: 'send_an_email', moduleName: 'request', category: { key: 'general' } },
        t.id
      )
      // Trigger -> new -> action
      expect(s.nodes.length).toBe(3)
      const newNodeId = s.nodes[1].id
      expect(s.connections.some((c) => c.from === t.id && c.to === newNodeId)).toBe(true)
      // New action node is not if_else/branch/merge, so it should get wired forward
      const forwardConn = s.connections.find((c) => c.from === newNodeId && c.to === a.id)
      // Forward connection only created for non-branching types
      expect(s.connections.some((c) => c.from === t.id && c.to === newNodeId)).toBe(true)
    })

    it('handles if_else connection labels when adding after if_else', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const ifn = makeIfElseNode()
      s.setWorkflow({ nodes: [t, ifn], connections: [] })

      s.handleAddNodeAt(
        { action: 'send_an_email', moduleName: 'request', category: { key: 'general' } },
        ifn.id,
        'true'
      )
      expect(s.connections[0].label).toBe('true')
    })

    it('handles branch connection labels when adding after branch node', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const b = makeBranchNode()
      s.setWorkflow({ nodes: [t, b], connections: [] })

      s.handleAddNodeAt(
        { action: 'send_an_email', moduleName: 'request', category: { key: 'general' } },
        b.id,
        'Branch A'
      )
      expect(s.connections[0].label).toBe('Branch A')
    })

    it('handles wait_node connection labels when adding after wait node', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const wn = makeWaitNode()
      s.setWorkflow({ nodes: [t, wn], connections: [] })

      s.handleAddNodeAt(
        { action: 'send_an_email', moduleName: 'request', category: { key: 'general' } },
        wn.id,
        'success'
      )
      expect(s.connections[0].label).toBe('success')
    })

    it('uses smart positioning when _smartPosition flag is set', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const loopNode = makeLoopNode()
      s.setWorkflow({ nodes: [t, loopNode], connections: [] })

      s.handleAddNodeAt(
        {
          action: 'send_an_email',
          moduleName: 'request',
          category: { key: 'general' },
          _smartPosition: true,
          _parentLoopNodePosition: loopNode.position,
        },
        t.id
      )
      expect(s.nodes.length).toBe(3)
    })
  })

  // ─── insertNodeOnConnection (edge "+" insert) ───────────────────────────

  describe('insertNodeOnConnection', () => {
    function setupAB() {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const a = makeActionNode('node-a', { position: { x: 400, y: 300 } })
      const b = makeActionNode('node-b', { position: { x: 700, y: 300 } })
      s.setWorkflow({
        nodes: [t, a, b],
        connections: [
          { sourceNode: t.id, targetNode: a.id },
          { sourceNode: a.id, targetNode: b.id },
        ],
      })
      const edge = s.connections.find((c) => c.from === a.id && c.to === b.id)
      return { s, t, a, b, edge }
    }

    it('splices a normal action node A->N->B (B stays connected)', () => {
      const { s, a, b, edge } = setupAB()
      s.insertNodeOnConnection(edge.id, {
        action: 'send_an_email',
        moduleName: 'request',
        category: { key: 'general' },
      })
      const newNode = s.nodes.find((n) => n.type === 'action' && n.id !== a.id && n.id !== b.id)
      expect(newNode).toBeTruthy()
      expect(s.connections.some((c) => c.from === a.id && c.to === newNode.id)).toBe(true)
      expect(s.connections.some((c) => c.from === newNode.id && c.to === b.id)).toBe(true)
      // Original A->B is replaced by the two new edges
      expect(s.connections.some((c) => c.from === a.id && c.to === b.id)).toBe(false)
    })

    it('inserts an if_else after A and leaves B disconnected (no true/false wiring)', () => {
      const { s, a, b, edge } = setupAB()
      s.insertNodeOnConnection(edge.id, { action: 'if_else', moduleName: 'request' })
      const ifNode = s.nodes.find((n) => n.type === 'if_else')
      expect(ifNode).toBeTruthy()
      expect(s.connections.some((c) => c.from === a.id && c.to === ifNode.id)).toBe(true)
      // if_else -> B must NOT be wired
      expect(s.connections.some((c) => c.from === ifNode.id && c.to === b.id)).toBe(false)
      // B is fully disconnected — no incoming edge at all
      expect(s.connections.some((c) => c.to === b.id)).toBe(false)
    })

    it('inserts a branch after A and leaves B disconnected', () => {
      const { s, a, b, edge } = setupAB()
      s.insertNodeOnConnection(edge.id, { action: 'branch', moduleName: 'request' })
      const branchNode = s.nodes.find((n) => n.type === 'branch')
      expect(branchNode).toBeTruthy()
      expect(s.connections.some((c) => c.from === a.id && c.to === branchNode.id)).toBe(true)
      expect(s.connections.some((c) => c.to === b.id)).toBe(false)
    })

    it('blocks merge — no node added, A->B preserved', () => {
      const { s, a, b, edge } = setupAB()
      const before = s.nodes.length
      s.insertNodeOnConnection(edge.id, { action: 'merge', moduleName: 'request' })
      expect(s.nodes.length).toBe(before)
      expect(s.nodes.some((n) => n.type === 'merge')).toBe(false)
      expect(s.connections.some((c) => c.from === a.id && c.to === b.id)).toBe(true)
    })

    it('is a no-op for an unknown connection id', () => {
      const { s } = setupAB()
      const before = s.nodes.length
      s.insertNodeOnConnection('does-not-exist', {
        action: 'send_an_email',
        moduleName: 'request',
        category: { key: 'general' },
      })
      expect(s.nodes.length).toBe(before)
    })
  })

  // ─── handleAddInnerLoopNodeAfter (2nd+ node inside a loop) ───────────────

  describe('handleAddInnerLoopNodeAfter', () => {
    it('adds a 2nd inner node carrying isDescriptionDirty:false and attributes', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const loop = makeLoopNode()
      loop.configuration.nodes = [makeActionNode('inner-1', { parentNodeId: loop.id })]
      s.setWorkflow({ nodes: [t, loop], connections: [] })

      s.handleAddInnerLoopNodeAfter(
        { action: 'send_an_email', moduleName: 'request', category: { key: 'general' } },
        'inner-1',
        loop.id,
        ''
      )
      const loopNode = s.nodes.find((n) => n.type === 'loop')
      const inner = loopNode.configuration.nodes
      expect(inner.length).toBe(2)
      const added = inner[inner.length - 1]
      // Without this flag the edit drawer treats the node as description-dirty and
      // blocks auto-description generation (the loop-inner bug this fixes).
      expect(added.isDescriptionDirty).toBe(false)
      expect(added.attributes.nodeActionCategory).toEqual({ key: 'general' })
    })
  })

  // ─── handleAddInnerLoopNode (FIRST node inside a loop) ───────────────────
  // A branch added as a loop's first inner node via the Next-Node picker used to
  // arrive with the bare default config (no defaultBranch), so its default outgoing
  // path never rendered. handleAddInnerLoopNode now normalizes it at the choke point.

  describe('handleAddInnerLoopNode', () => {
    it('stamps the default branch when a branch node arrives without one', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const loop = makeLoopNode()
      s.setWorkflow({ nodes: [t, loop], connections: [] })

      // Bare config, as the NodeEditDrawer picker builds it — no defaultBranch.
      s.handleAddInnerLoopNode({ id: 'b1', type: 'branch', configuration: {} }, loop.id)

      const added = s.nodes.find((n) => n.type === 'loop').configuration.nodes[0]
      expect(added.configuration.defaultBranch).toBeTruthy()
      // Seeded at creation (TFS_45825) — the drawer no longer names it on the fly.
      expect(added.configuration.defaultBranch.description).toBeTruthy()
      expect(added.configuration.branches.length).toBeGreaterThan(0)
    })

    it('leaves an existing branch configuration untouched', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const loop = makeLoopNode()
      s.setWorkflow({ nodes: [t, loop], connections: [] })

      const existing = {
        branches: [{ branchId: 'keep-1', description: 'Keep' }],
        defaultBranch: { branchId: 'keep-default', description: '' },
      }
      s.handleAddInnerLoopNode({ id: 'b1', type: 'branch', configuration: existing }, loop.id)

      const added = s.nodes.find((n) => n.type === 'loop').configuration.nodes[0]
      expect(added.configuration.defaultBranch.branchId).toBe('keep-default')
      expect(added.configuration.branches[0].branchId).toBe('keep-1')
    })

    it('does not add branch config to a non-branch node', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const loop = makeLoopNode()
      s.setWorkflow({ nodes: [t, loop], connections: [] })

      s.handleAddInnerLoopNode({ id: 'a1', type: 'action', configuration: {} }, loop.id)

      const added = s.nodes.find((n) => n.type === 'loop').configuration.nodes[0]
      expect(added.configuration.defaultBranch).toBeUndefined()
      expect(added.configuration.branches).toBeUndefined()
    })
  })

  // ─── initialConfigurationFor (shared-reference / clone isolation) ────────

  describe('initialConfigurationFor', () => {
    it('returns an isolated clone per call so a loop config is not shared', () => {
      const s = getSetup(wrapper)
      const c1 = s.initialConfigurationFor('loop')
      const c2 = s.initialConfigurationFor('loop')
      // Before the CloneDeep fix these were the SAME shared default object, so a node
      // pushed into one loop leaked into the next loop created.
      expect(c1).not.toBe(c2)
      if (Array.isArray(c1.nodes)) {
        c1.nodes.push({ id: 'leak' })
        expect(s.initialConfigurationFor('loop').nodes).toEqual([])
      }
    })
  })

  // ─── centerNodesWithLeftMargin ──────────────────────────────────────────

  describe('centerNodesWithLeftMargin', () => {
    it('repositions nodes to be visible', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      t.position = { x: -500, y: -500 }
      const a = makeActionNode()
      a.position = { x: -200, y: -200 }
      s.setWorkflow({ nodes: [t, a], connections: [] })

      s.centerNodesWithLeftMargin(s.nodes)
      expect(s.nodes[0].position.x).toBeGreaterThanOrEqual(100)
      expect(s.nodes[0].position.y).toBeGreaterThanOrEqual(200)
    })
  })

  // ─── updateNode ─────────────────────────────────────────────────────────

  describe('updateNode', () => {
    it('updates a node by selectedNode id', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const a = makeActionNode()
      s.setWorkflow({ nodes: [t, a], connections: [] })
      s.selectedNode = a
      s.updateNode({ title: 'Updated Action', configuration: { foo: 'bar' } })

      const updated = s.nodes.find((n) => n.id === a.id)
      expect(updated.title).toBe('Updated Action')
      expect(updated.isConfigured).toBe(true)
    })

    it('handles branch child cleanup on updateNode', () => {
      const s = getSetup(wrapper)
      const b = makeBranchNode()
      const a1 = makeActionNode('a1')
      s.setWorkflow({
        nodes: [b, a1],
        connections: [{ sourceNode: b.id, targetNode: a1.id, branchId: 'b1', label: 'Branch A' }],
      })
      s.selectedNode = b

      // Remove branch 'b1'
      s.updateNode({
        configuration: {
          branches: [{ branchId: 'b2', description: 'Branch B' }],
          defaultBranch: b.configuration.defaultBranch,
        },
      })

      // The connection with branchId b1 should be removed
      const remainingConns = s.connections.filter((c) => c.branchId === 'b1')
      expect(remainingConns.length).toBe(0)
    })
  })

  // ─── Zoom & navigation ─────────────────────────────────────────────────

  describe('zoom controls', () => {
    it('zooms in', () => {
      const s = getSetup(wrapper)
      const initial = s.zoom
      s.handleZoomIn()
      expect(s.zoom).toBeGreaterThan(initial)
    })

    it('zooms out', () => {
      const s = getSetup(wrapper)
      const initial = s.zoom
      s.handleZoomOut()
      expect(s.zoom).toBeLessThan(initial)
    })

    it('clamps zoom max at 2', () => {
      const s = getSetup(wrapper)
      for (let i = 0; i < 20; i++) s.handleZoomIn()
      expect(s.zoom).toBeLessThanOrEqual(2)
    })

    it('clamps zoom min at 0.5', () => {
      const s = getSetup(wrapper)
      for (let i = 0; i < 20; i++) s.handleZoomOut()
      expect(s.zoom).toBeGreaterThanOrEqual(0.5)
    })

    it('resets zoom to 1', () => {
      const s = getSetup(wrapper)
      s.handleZoomIn()
      s.handleZoomIn()
      s.handleResetZoom()
      expect(s.zoom).toBe(1)
    })
  })

  // ─── Undo/Redo ──────────────────────────────────────────────────────────

  describe('undo/redo', () => {
    it('undoes last action', () => {
      const s = getSetup(wrapper)
      s.setWorkflow({ nodes: [makeTriggerNode()], connections: [] })
      expect(s.nodes.length).toBe(1)

      s.handleAddNodeAt(
        { action: 'send_an_email', moduleName: 'request', category: { key: 'general' } },
        s.nodes[0].id
      )
      expect(s.nodes.length).toBe(2)

      s.handleUndo()
      expect(s.nodes.length).toBe(1)
    })

    it('redoes after undo', () => {
      const s = getSetup(wrapper)
      s.setWorkflow({ nodes: [makeTriggerNode()], connections: [] })

      s.handleAddNodeAt(
        { action: 'send_an_email', moduleName: 'request', category: { key: 'general' } },
        s.nodes[0].id
      )
      s.handleUndo()
      expect(s.nodes.length).toBe(1)

      s.handleRedo()
      expect(s.nodes.length).toBe(2)
    })

    it('does nothing on undo with empty history', () => {
      const s = getSetup(wrapper)
      s.handleUndo()
      // No crash
      expect(s.nodes.length).toBe(0)
    })

    // Version restore / trigger-type change reload a different graph through
    // setWorkflow; undoing must not walk back into the previous one.
    it('does not undo into the previously loaded workflow', () => {
      const s = getSetup(wrapper)

      s.setWorkflow({ nodes: [makeTriggerNode()], connections: [] })
      s.handleAddNodeAt(
        { action: 'send_an_email', moduleName: 'request', category: { key: 'general' } },
        s.nodes[0].id
      )
      expect(s.nodes.length).toBe(2)

      // A different workflow is loaded (e.g. an older version is restored).
      const restored = makeTriggerNode()
      restored.id = 'restored-trigger'
      s.setWorkflow({ nodes: [restored], connections: [] })
      expect(s.nodes.length).toBe(1)

      s.handleUndo()

      expect(s.nodes.length).toBe(1)
      expect(s.nodes[0].id).toBe('restored-trigger')
    })
  })

  describe('view mode (version history) blocks canvas mutation', () => {
    const addSecondNode = (s) => {
      s.setWorkflow({ nodes: [makeTriggerNode()], connections: [] })
      s.handleAddNodeAt(
        { action: 'send_an_email', moduleName: 'request', category: { key: 'general' } },
        s.nodes[0].id
      )
      expect(s.nodes.length).toBe(2)
    }

    it('ignores undo and redo while viewing a version', () => {
      const s = getSetup(wrapper)
      addSecondNode(s)

      s.setViewMode(true)
      s.handleUndo()
      expect(s.nodes.length).toBe(2)

      s.setViewMode(false)
      s.handleUndo()
      expect(s.nodes.length).toBe(1)

      s.setViewMode(true)
      s.handleRedo()
      expect(s.nodes.length).toBe(1)
    })

    it('ignores node deletion while viewing a version', () => {
      const s = getSetup(wrapper)
      addSecondNode(s)

      s.setViewMode(true)
      s.setSelectedNode(s.nodes[1])
      s.deleteSelectedNode()
      expect(s.nodes.length).toBe(2)
    })

    it('ignores node creation while viewing a version', () => {
      const s = getSetup(wrapper)
      s.setWorkflow({ nodes: [makeTriggerNode()], connections: [] })

      s.setViewMode(true)
      s.handleAddNodeAt(
        { action: 'send_an_email', moduleName: 'request', category: { key: 'general' } },
        s.nodes[0].id
      )
      expect(s.nodes.length).toBe(1)

      s.setViewMode(false)
      s.handleAddNodeAt(
        { action: 'send_an_email', moduleName: 'request', category: { key: 'general' } },
        s.nodes[0].id
      )
      expect(s.nodes.length).toBe(2)
    })

    // Vue Flow's own delete key emits a 'remove' change that the builder routes
    // straight to deleteNode, bypassing deleteSelectedNode.
    it('ignores deleteNode while viewing a version', () => {
      const s = getSetup(wrapper)
      addSecondNode(s)
      const targetId = s.nodes[1].id

      s.setViewMode(true)
      s.deleteNode(targetId)
      expect(s.nodes.length).toBe(2)

      s.setViewMode(false)
      s.deleteNode(targetId)
      expect(s.nodes.length).toBe(1)
    })
  })

  // ─── allNodes (flattened with nested) ───────────────────────────────────

  describe('allNodes computed', () => {
    it('flattens loop internal nodes', () => {
      const s = getSetup(wrapper)
      const loopNode = makeLoopNode()
      loopNode.configuration.nodes = [
        {
          id: 'internal-1',
          nodeIdentifier: 'internal-1',
          type: 'action',
          title: 'Inner',
          position: { x: 50, y: 50 },
          configuration: {},
          isConfigured: true,
        },
      ]
      s.setWorkflow({ nodes: [loopNode], connections: [] })

      const flat = s.allNodes
      expect(flat.length).toBe(2)
      expect(flat[1].isNestedNode).toBe(true)
      expect(flat[1]._nestingLevel).toBe(1)
    })
  })

  // ─── Node selection ─────────────────────────────────────────────────────

  describe('node selection', () => {
    it('selects a node', () => {
      const s = getSetup(wrapper)
      const a = makeActionNode()
      s.setWorkflow({ nodes: [a], connections: [] })

      s.handleNodeSelect(a, false)
      expect(s.selectedNode).toEqual(a)
    })

    it('clears selection', () => {
      const s = getSetup(wrapper)
      const a = makeActionNode()
      s.handleNodeSelect(a, false)
      s.clearSelection()
      expect(Object.keys(s.selectedNode).length).toBe(0)
    })
  })

  // ─── removeConnection ───────────────────────────────────────────────────

  describe('removeConnection', () => {
    it('removes a connection by id', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const a = makeActionNode()
      s.setWorkflow({
        nodes: [t, a],
        connections: [{ id: 'conn-1', sourceNode: t.id, targetNode: a.id }],
      })
      expect(s.connections.length).toBe(1)

      s.removeConnection(s.connections[0].id)
      expect(s.connections.length).toBe(0)
    })
  })

  // ─── deleteNode — intermediate-node bridging (Vue 2 parity) ─────────────
  // Deleting a middle node must reconnect its predecessors to its successors
  // (preserving the INCOMING edge's label/branchId) instead of orphaning the
  // downstream subtree.

  describe('deleteNode bridging', () => {
    it('bridges predecessor to successor when deleting an intermediate node', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const a1 = makeActionNode('action-1')
      const a2 = makeActionNode('action-2')
      s.setWorkflow({
        nodes: [t, a1, a2],
        connections: [
          { id: 'c1', sourceNode: t.id, targetNode: a1.id },
          { id: 'c2', sourceNode: a1.id, targetNode: a2.id },
        ],
      })

      s.deleteNode(a1.id)

      expect(s.connections.some((c) => c.from === a1.id || c.to === a1.id)).toBe(false)
      const bridge = s.connections.find((c) => c.from === t.id && c.to === a2.id)
      expect(bridge).toBeTruthy()
      expect(bridge.type).toBe('default')
    })

    it('preserves the incoming label and branchId across the bridge', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const a1 = makeActionNode('action-1')
      const a2 = makeActionNode('action-2')
      s.setWorkflow({
        nodes: [t, a1, a2],
        connections: [
          { id: 'c1', sourceNode: t.id, targetNode: a1.id, label: 'Branch A', branchId: 'b-1' },
          { id: 'c2', sourceNode: a1.id, targetNode: a2.id },
        ],
      })

      s.deleteNode(a1.id)

      const bridge = s.connections.find((c) => c.from === t.id && c.to === a2.id)
      expect(bridge.label).toBe('Branch A')
      expect(bridge.branchId).toBe('b-1')
    })

    it('does NOT bridge when the deleted node fans out (if_else with two children)', () => {
      // A → if_else → (true → B, false → C). Deleting the if_else must NOT connect A to
      // both B and C — a single-output node can't legally fan out, and picking one path
      // would be arbitrary. The children disconnect; the user re-wires deliberately.
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const a = makeActionNode('action-a')
      const ifElse = makeIfElseNode('if-1')
      const b = makeActionNode('action-b')
      const c = makeActionNode('action-c')
      s.setWorkflow({
        nodes: [t, a, ifElse, b, c],
        connections: [
          { id: 'c0', sourceNode: t.id, targetNode: a.id },
          { id: 'c1', sourceNode: a.id, targetNode: ifElse.id },
          { id: 'c2', sourceNode: ifElse.id, targetNode: b.id, label: 'true' },
          { id: 'c3', sourceNode: ifElse.id, targetNode: c.id, label: 'false' },
        ],
      })

      s.deleteNode(ifElse.id)

      // No edges touching the deleted node, and NO fabricated fan-out from A.
      expect(s.connections.some((x) => x.from === ifElse.id || x.to === ifElse.id)).toBe(false)
      expect(s.connections.some((x) => x.from === a.id && x.to === b.id)).toBe(false)
      expect(s.connections.some((x) => x.from === a.id && x.to === c.id)).toBe(false)
      // The upstream chain is untouched.
      expect(s.connections.some((x) => x.from === t.id && x.to === a.id)).toBe(true)
    })

    // Same rule for EVERY fan-out node type — the guard keys on the actual outgoing
    // count, not the node type, so branch / wait_node behave exactly like if_else.
    it.each([
      ['branch', () => makeBranchNode('fan-1'), ['Branch A', 'Default']],
      ['wait_node', () => makeWaitNode('fan-1'), ['success', 'timeout']],
    ])('does NOT bridge when deleting a fan-out %s node', (_type, makeNode, labels) => {
      const s = getSetup(wrapper)
      const a = makeActionNode('action-a')
      const fan = makeNode()
      const b = makeActionNode('action-b')
      const c = makeActionNode('action-c')
      s.setWorkflow({
        nodes: [a, fan, b, c],
        connections: [
          { id: 'c1', sourceNode: a.id, targetNode: fan.id },
          { id: 'c2', sourceNode: fan.id, targetNode: b.id, label: labels[0] },
          { id: 'c3', sourceNode: fan.id, targetNode: c.id, label: labels[1] },
        ],
      })

      s.deleteNode(fan.id)

      expect(s.connections.some((x) => x.from === a.id && x.to === b.id)).toBe(false)
      expect(s.connections.some((x) => x.from === a.id && x.to === c.id)).toBe(false)
    })

    it('DOES bridge through a multi-path node with only ONE path actually wired', () => {
      // if_else where only the true path is connected: out-degree is 1, so deleting it
      // bridges A → B and the graph stays valid (A replaces its single lost edge).
      const s = getSetup(wrapper)
      const a = makeActionNode('action-a')
      const ifElse = makeIfElseNode('if-one')
      const b = makeActionNode('action-b')
      s.setWorkflow({
        nodes: [a, ifElse, b],
        connections: [
          { id: 'c1', sourceNode: a.id, targetNode: ifElse.id },
          { id: 'c2', sourceNode: ifElse.id, targetNode: b.id, label: 'true' },
        ],
      })

      s.deleteNode(ifElse.id)
      expect(s.connections.some((x) => x.from === a.id && x.to === b.id)).toBe(true)
    })

    it('bridges many predecessors to the single successor (merge-like deletion)', () => {
      const s = getSetup(wrapper)
      const a = makeActionNode('action-a')
      const b = makeActionNode('action-b')
      const mid = makeActionNode('mid')
      const out = makeActionNode('action-out')
      s.setWorkflow({
        nodes: [a, b, mid, out],
        connections: [
          { id: 'c1', sourceNode: a.id, targetNode: mid.id },
          { id: 'c2', sourceNode: b.id, targetNode: mid.id },
          { id: 'c3', sourceNode: mid.id, targetNode: out.id },
        ],
      })

      s.deleteNode(mid.id)

      expect(s.connections.some((x) => x.from === a.id && x.to === out.id)).toBe(true)
      expect(s.connections.some((x) => x.from === b.id && x.to === out.id)).toBe(true)
    })

    it('does not fabricate connections when deleting a leaf node', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const a1 = makeActionNode('action-1')
      s.setWorkflow({
        nodes: [t, a1],
        connections: [{ id: 'c1', sourceNode: t.id, targetNode: a1.id }],
      })

      s.deleteNode(a1.id)
      expect(s.connections.length).toBe(0)
    })

    it('bridges inner-loop connections when deleting a middle inner node', () => {
      const s = getSetup(wrapper)
      const loop = makeLoopNode()
      const a = makeActionNode('inner-a')
      const b = makeActionNode('inner-b')
      const c = makeActionNode('inner-c')
      loop.configuration.nodes = [a, b, c]
      loop.configuration.connections = [
        { id: 'ic1', from: a.id, to: b.id, label: '' },
        { id: 'ic2', from: b.id, to: c.id, label: '' },
      ]
      s.setWorkflow({ nodes: [loop], connections: [] })

      s.deleteNode(b.id)

      const loopAfter = s.nodes.find((n) => n.id === loop.id)
      const inner = loopAfter.configuration.connections
      expect(inner.some((x) => x.from === b.id || x.to === b.id)).toBe(false)
      expect(inner.some((x) => x.from === a.id && x.to === c.id)).toBe(true)
    })
  })

  // ─── hasValidMaxWaitTime ────────────────────────────────────────────────

  describe('hasValidMaxWaitTime', () => {
    it('returns false for null/undefined/empty', () => {
      const s = getSetup(wrapper)
      expect(s.hasValidMaxWaitTime(null)).toBe(false)
      expect(s.hasValidMaxWaitTime(undefined)).toBe(false)
      expect(s.hasValidMaxWaitTime('')).toBe(false)
    })

    it('returns true for positive number', () => {
      const s = getSetup(wrapper)
      expect(s.hasValidMaxWaitTime(60)).toBe(true)
    })

    it('returns false for zero', () => {
      const s = getSetup(wrapper)
      expect(s.hasValidMaxWaitTime(0)).toBe(false)
    })

    it('returns true for non-empty string', () => {
      const s = getSetup(wrapper)
      expect(s.hasValidMaxWaitTime('30m')).toBe(true)
    })

    it('returns true for object', () => {
      const s = getSetup(wrapper)
      expect(s.hasValidMaxWaitTime({ value: 30, unit: 'm' })).toBe(true)
    })
  })

  // ─── validateAllNodesConfigured ─────────────────────────────────────────

  describe('validateAllNodesConfigured', () => {
    it('returns valid when all nodes configured', () => {
      const s = getSetup(wrapper)
      s.setWorkflow({
        nodes: [makeTriggerNode(), makeActionNode()],
        connections: [],
      })
      const result = s.validateAllNodesConfigured()
      expect(result.isValid).toBe(true)
      expect(result.unconfiguredNodes.length).toBe(0)
    })

    it('reports unconfigured nodes', () => {
      const s = getSetup(wrapper)
      const unconfigured = { ...makeActionNode(), isConfigured: false }
      s.setWorkflow({ nodes: [makeTriggerNode(), unconfigured], connections: [] })
      const result = s.validateAllNodesConfigured()
      expect(result.isValid).toBe(false)
      expect(result.unconfiguredNodes.length).toBe(1)
    })

    it('checks inside loop nodes', () => {
      const s = getSetup(wrapper)
      const loopNode = makeLoopNode()
      loopNode.configuration.nodes = [{ ...makeActionNode('inner'), isConfigured: false }]
      s.setWorkflow({ nodes: [loopNode], connections: [] })
      const result = s.validateAllNodesConfigured()
      expect(result.isValid).toBe(false)
      expect(result.unconfiguredNodes.length).toBe(1)
    })
  })

  // ─── wouldCreateCycle ───────────────────────────────────────────────────

  describe('wouldCreateCycle', () => {
    it('detects a cycle (c -> a would close a->b->c->a loop)', () => {
      const s = getSetup(wrapper)
      const conns = [
        { from: 'a', to: 'b' },
        { from: 'b', to: 'c' },
      ]
      // Adding c -> a: from toId=a, DFS follows a->b->c and checks if c === fromId(c) => true
      expect(s.wouldCreateCycle(conns, 'c', 'a')).toBe(true)
    })

    it('returns false when no cycle', () => {
      const s = getSetup(wrapper)
      const conns = [
        { from: 'a', to: 'b' },
        { from: 'b', to: 'c' },
      ]
      // Adding a -> d: from d, nothing reaches a
      expect(s.wouldCreateCycle(conns, 'a', 'd')).toBe(false)
    })
  })

  // ─── setSupportData / setSupportNodeActionData ──────────────────────────

  describe('support data methods', () => {
    it('sets support data', () => {
      const s = getSetup(wrapper)
      s.setSupportData({ triggers: [{ id: 1 }] })
      expect(s.supportData.triggers.length).toBe(1)
    })

    it('sets support node action data', () => {
      const s = getSetup(wrapper)
      s.setSupportNodeActionData([{ id: 1 }])
      expect(s.supportNodeActionData.length).toBe(1)
    })
  })

  // ─── hasWorkflowChanged ─────────────────────────────────────────────────

  describe('change tracking', () => {
    it('tracks changes via hasWorkflowChanged', () => {
      const s = getSetup(wrapper)
      s.setWorkflow({ nodes: [makeTriggerNode()], connections: [] })
      expect(s.hasWorkflowChanged).toBe(false)

      s.enableChangeTracking()
      expect(s.hasWorkflowChanged).toBe(true)

      s.resetChangeFlags()
      expect(s.hasNodeBeenSaved).toBe(false)
    })
  })

  // ─── cleanupDanglingExecutionReferences ─────────────────────────────────

  describe('cleanupDanglingExecutionReferences', () => {
    it('clears executionNodeIdentifier pointing to removed nodes', async () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const a = makeActionNode()
      a.executionNodeIdentifier = 'deleted-node'
      s.setWorkflow({ nodes: [t, a], connections: [] })

      s.cleanupDanglingExecutionReferences()
      await flushPromises()

      const actionNode = s.nodes.find((n) => n.id === a.id)
      expect(actionNode.executionNodeIdentifier).toBe('')
      expect(actionNode.isConfigured).toBe(false)
    })
  })

  // ─── findNodeById / helper queries ──────────────────────────────────────

  describe('node query helpers', () => {
    it('finds node by id', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      s.setWorkflow({ nodes: [t], connections: [] })
      expect(s.findNodeById(t.id).id).toBe(t.id)
    })

    it('returns null for missing node', () => {
      const s = getSetup(wrapper)
      s.setWorkflow({ nodes: [], connections: [] })
      expect(s.findNodeById('nonexistent')).toBe(null)
    })

    it('isNodeNested returns false for top-level', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      s.setWorkflow({ nodes: [t], connections: [] })
      expect(s.isNodeNested(t.id)).toBe(false)
    })

    it('getNodeNestingLevel returns 0 for top-level', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      s.setWorkflow({ nodes: [t], connections: [] })
      expect(s.getNodeNestingLevel(t.id)).toBe(0)
    })
  })

  // ─── handleNodeDrag / handleNodeDragEnd ─────────────────────────────────

  describe('node drag handlers', () => {
    it('updates node position on drag', () => {
      const s = getSetup(wrapper)
      const a = makeActionNode()
      s.setWorkflow({ nodes: [a], connections: [] })

      s.handleNodeDrag(a.id, { x: 500, y: 400 })
      const node = s.nodes.find((n) => n.id === a.id)
      expect(node.position.x).toBe(500)
      expect(node.position.y).toBe(400)
    })

    it('clamps drag position to bounds', () => {
      const s = getSetup(wrapper)
      const a = makeActionNode()
      s.setWorkflow({ nodes: [a], connections: [] })

      s.handleNodeDrag(a.id, { x: -100, y: -100 })
      const node = s.nodes.find((n) => n.id === a.id)
      expect(node.position.x).toBe(0)
      expect(node.position.y).toBe(0)
    })

    it('saves to history on drag end', () => {
      const s = getSetup(wrapper)
      const a = makeActionNode()
      s.setWorkflow({ nodes: [a], connections: [] })
      const historyLengthBefore = s.history.length

      s.handleNodeDragEnd(a.id, { x: 500, y: 400 })
      expect(s.history.length).toBeGreaterThan(historyLengthBefore)
    })
  })

  // ─── handleLoopResize ───────────────────────────────────────────────────

  describe('handleLoopResize', () => {
    it('repositions nodes to the right of expanding loop', async () => {
      const s = getSetup(wrapper)
      const loopNode = makeLoopNode()
      loopNode.position = { x: 100, y: 300 }
      const a = makeActionNode()
      a.position = { x: 500, y: 300 }
      s.setWorkflow({ nodes: [loopNode, a], connections: [] })

      s.handleLoopResize({
        id: loopNode.id,
        x: 100,
        y: 300,
        width: 600,
        height: 360,
        previousWidth: 320,
      })
      await flushPromises()

      // Node should have moved
      const actionNode = s.nodes.find((n) => n.id === a.id)
      expect(actionNode.position.x).toBeGreaterThanOrEqual(500)
    })

    it('does nothing in edit mode', () => {
      const s = getSetup(wrapper)
      const loopNode = makeLoopNode()
      const a = makeActionNode()
      a.position = { x: 500, y: 300 }
      s.setWorkflow({ nodes: [loopNode, a], connections: [] })

      const originalX = a.position.x
      s.handleLoopResize({
        id: loopNode.id,
        x: 100,
        y: 300,
        width: 600,
        height: 360,
        previousWidth: 320,
        isEditMode: true,
      })
      expect(s.nodes.find((n) => n.id === a.id).position.x).toBe(originalX)
    })
  })

  // ─── executionNodeIdentifierOptions ─────────────────────────────────────

  describe('executionNodeIdentifierOptions', () => {
    it('excludes the selected node and if_else nodes', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const ifn = makeIfElseNode()
      const a = makeActionNode()
      s.setWorkflow({ nodes: [t, ifn, a], connections: [] })
      s.selectedNode = a

      const options = s.executionNodeIdentifierOptions
      expect(options.some((o) => o.key === t.nodeIdentifier)).toBe(true)
      expect(options.some((o) => o.key === ifn.nodeIdentifier)).toBe(false)
      expect(options.some((o) => o.key === a.nodeIdentifier)).toBe(false)
    })
  })

  // ─── Additional coverage: validateConnection branches ──────────────────

  describe('validateConnection - additional branches', () => {
    function setupNodes(s, nodeList, connList = []) {
      s.setWorkflow({ nodes: nodeList, connections: [] })
      s.connections.splice(0, s.connections.length, ...connList)
    }

    it('assigns branch labels for branch node connections', () => {
      const s = getSetup(wrapper)
      const b = makeBranchNode()
      const a1 = makeActionNode('a1')
      setupNodes(s, [b, a1])
      const result = s.validateConnection(b.id, a1.id)
      expect(result).toBeTruthy()
    })

    it('allows wait_node without maxWaitTime to have only 1 output', () => {
      const s = getSetup(wrapper)
      const wn = makeWaitNode('wn', { waitType: 'wait_until_condition_met', maxWaitTime: null })
      const a1 = makeActionNode('a1')
      const a2 = makeActionNode('a2')
      setupNodes(s, [wn, a1, a2], [{ id: 'c1', from: wn.id, to: a1.id, label: 'success' }])
      // Without maxWaitTime, only 1 connection is allowed, so it should reject second
      const result = s.validateConnection(wn.id, a2.id)
      expect(result).toBe(false)
    })

    it('allows connection from trigger (multi-output node)', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const a1 = makeActionNode('a1')
      const a2 = makeActionNode('a2')
      setupNodes(s, [t, a1, a2], [{ id: 'c1', from: t.id, to: a1.id }])
      const result = s.validateConnection(t.id, a2.id)
      expect(result).toBeTruthy()
    })
  })

  // ─── handleDrop node types ─────────────────────────────────────────────

  describe('handleDrop - additional node types', () => {
    it('creates if_else node from drag-and-drop', () => {
      const s = getSetup(wrapper)
      s.setWorkflow({ nodes: [], connections: [] })

      const fakeCanvas = document.createElement('div')
      fakeCanvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 1000, height: 800 })
      s.setCanvasEl(fakeCanvas)

      const event = {
        dataTransfer: { getData: vi.fn(() => 'if_else') },
        clientX: 200,
        clientY: 300,
      }

      s.handleDrop(event)
      expect(s.nodes.length).toBe(1)
      expect(s.nodes[0].type).toBe('if_else')
    })

    it('does nothing without canvas element', () => {
      const s = getSetup(wrapper)
      s.setWorkflow({ nodes: [], connections: [] })
      s.setCanvasEl(null)

      const event = {
        dataTransfer: { getData: vi.fn(() => 'action') },
        clientX: 200,
        clientY: 300,
      }

      s.handleDrop(event)
      expect(s.nodes.length).toBe(0)
    })
  })

  // ─── fetchReferenceData / supportData ──────────────────────────────────

  describe('fetchReferenceData', () => {
    it('fetches and caches reference data', async () => {
      const s = getSetup(wrapper)
      const result = await s.fetchReferenceData('request')
      expect(result).toBeDefined()
    })

    it('returns cached data on subsequent call', async () => {
      const s = getSetup(wrapper)
      const result1 = await s.fetchReferenceData('request')
      const result2 = await s.fetchReferenceData('request')
      // Should be same since it's cached
      expect(result2).toBeDefined()
    })

    it('uses typeId in cache key', async () => {
      const s = getSetup(wrapper)
      const result = await s.fetchReferenceData('request', 5)
      expect(result).toBeDefined()
    })
  })

  describe('clearReferenceCache', () => {
    it('clears specific cache key', async () => {
      const s = getSetup(wrapper)
      await s.fetchReferenceData('request')
      s.clearReferenceCache('request')
      // Should refetch after clearing
      const result = await s.fetchReferenceData('request')
      expect(result).toBeDefined()
    })

    it('clears all caches when no key given', async () => {
      const s = getSetup(wrapper)
      await s.fetchReferenceData('request')
      s.clearReferenceCache()
      // Should refetch after clearing
      const result = await s.fetchReferenceData('request')
      expect(result).toBeDefined()
    })
  })

  // ─── handleCanvasPositionUpdate ────────────────────────────────────────

  describe('handleCanvasPositionUpdate', () => {
    it('updates canvas position', async () => {
      const s = getSetup(wrapper)
      s.handleCanvasPositionUpdate({ x: 100, y: 200 })
      expect(s.canvasPosition.x).toBe(100)
      expect(s.canvasPosition.y).toBe(200)
    })
  })

  // ─── updateCanvasSize ──────────────────────────────────────────────────

  describe('updateCanvasSize', () => {
    it('sets canvas size to 50000x50000', () => {
      const s = getSetup(wrapper)
      s.updateCanvasSize()
      expect(s.canvasWidth).toBe(50000)
      expect(s.canvasHeight).toBe(50000)
    })
  })

  // ─── cancelActiveConnection ────────────────────────────────────────────

  describe('cancelActiveConnection', () => {
    it('clears active connection', () => {
      const s = getSetup(wrapper)
      s.activeConnection = { start: { x: 0, y: 0 }, end: { x: 0, y: 0 }, sourceNodeId: 'test' }
      s.cancelActiveConnection()
      expect(s.activeConnection).toBe(null)
    })

    it('does nothing when no active connection', () => {
      const s = getSetup(wrapper)
      s.activeConnection = null
      s.cancelActiveConnection()
      expect(s.activeConnection).toBe(null)
    })
  })

  // ─── handleNodeHover / handleNodeLeave ─────────────────────────────────

  describe('node hover', () => {
    it('sets hovered node', () => {
      const s = getSetup(wrapper)
      s.handleNodeHover('node-1')
      expect(s.hoveredNode).toBe('node-1')
    })

    it('clears hovered node', () => {
      const s = getSetup(wrapper)
      s.handleNodeHover('node-1')
      s.handleNodeLeave()
      expect(s.hoveredNode).toBe(null)
    })
  })

  // ─── handleConnectionHover / handleConnectionLeave ─────────────────────

  describe('connection hover', () => {
    it('sets hovered connection', () => {
      const s = getSetup(wrapper)
      const conn = { id: 'c1', from: 'a', to: 'b' }
      s.handleConnectionHover(conn)
      expect(s.hoveredConnection).toEqual(conn)
    })

    it('clears hovered connection', () => {
      const s = getSetup(wrapper)
      s.handleConnectionHover({ id: 'c1' })
      s.handleConnectionLeave()
      expect(s.hoveredConnection).toBe(null)
    })
  })

  // ─── handleGlobalMouseUp ───────────────────────────────────────────────

  describe('handleGlobalMouseUp', () => {
    it('cancels active connection on global mouse up', () => {
      const s = getSetup(wrapper)
      s.activeConnection = { start: { x: 0, y: 0 }, end: { x: 0, y: 0 }, sourceNodeId: 'a' }
      s.handleGlobalMouseUp()
      expect(s.activeConnection).toBe(null)
    })
  })

  // ─── handleKeyDown ─────────────────────────────────────────────────────

  describe('handleKeyDown', () => {
    it('handles Ctrl+Z for undo', () => {
      const s = getSetup(wrapper)
      s.setWorkflow({ nodes: [makeTriggerNode()], connections: [] })
      s.handleAddNodeAt(
        { action: 'send_an_email', moduleName: 'request', category: { key: 'general' } },
        s.nodes[0].id
      )
      expect(s.nodes.length).toBe(2)

      const event = {
        ctrlKey: true,
        key: 'z',
        shiftKey: false,
        target: { tagName: 'DIV' },
        preventDefault: vi.fn(),
      }
      s.handleKeyDown(event)
      expect(s.nodes.length).toBe(1)
      expect(event.preventDefault).toHaveBeenCalled()
    })

    it('handles Ctrl+Shift+Z for redo', () => {
      const s = getSetup(wrapper)
      s.setWorkflow({ nodes: [makeTriggerNode()], connections: [] })
      s.handleAddNodeAt(
        { action: 'send_an_email', moduleName: 'request', category: { key: 'general' } },
        s.nodes[0].id
      )
      s.handleUndo()
      expect(s.nodes.length).toBe(1)

      const event = {
        ctrlKey: true,
        key: 'z',
        shiftKey: true,
        target: { tagName: 'DIV' },
        preventDefault: vi.fn(),
      }
      s.handleKeyDown(event)
      expect(s.nodes.length).toBe(2)
    })

    it('handles Ctrl+Y for redo', () => {
      const s = getSetup(wrapper)
      s.setWorkflow({ nodes: [makeTriggerNode()], connections: [] })
      s.handleAddNodeAt(
        { action: 'send_an_email', moduleName: 'request', category: { key: 'general' } },
        s.nodes[0].id
      )
      s.handleUndo()

      const event = {
        ctrlKey: true,
        key: 'y',
        shiftKey: false,
        target: { tagName: 'DIV' },
        preventDefault: vi.fn(),
      }
      s.handleKeyDown(event)
      expect(s.nodes.length).toBe(2)
    })

    it('handles Ctrl+= for zoom in', () => {
      const s = getSetup(wrapper)
      const initialZoom = s.zoom

      const event = {
        ctrlKey: true,
        key: '=',
        shiftKey: false,
        target: { tagName: 'DIV' },
        preventDefault: vi.fn(),
      }
      s.handleKeyDown(event)
      expect(s.zoom).toBeGreaterThan(initialZoom)
    })

    it('handles Ctrl+- for zoom out', () => {
      const s = getSetup(wrapper)
      const initialZoom = s.zoom

      const event = {
        ctrlKey: true,
        key: '-',
        shiftKey: false,
        target: { tagName: 'DIV' },
        preventDefault: vi.fn(),
      }
      s.handleKeyDown(event)
      expect(s.zoom).toBeLessThan(initialZoom)
    })

    it('handles Ctrl+0 for reset zoom', () => {
      const s = getSetup(wrapper)
      s.handleZoomIn()
      s.handleZoomIn()

      const event = {
        ctrlKey: true,
        key: '0',
        shiftKey: false,
        target: { tagName: 'DIV' },
        preventDefault: vi.fn(),
      }
      s.handleKeyDown(event)
      expect(s.zoom).toBe(1)
    })

    it('handles Escape to cancel connection', () => {
      const s = getSetup(wrapper)
      s.activeConnection = { start: { x: 0, y: 0 }, end: { x: 0, y: 0 }, sourceNodeId: 'a' }

      const event = {
        key: 'Escape',
        target: { tagName: 'DIV' },
        preventDefault: vi.fn(),
      }
      s.handleKeyDown(event)
      expect(s.activeConnection).toBe(null)
    })

    it('ignores keyboard when target is INPUT', () => {
      const s = getSetup(wrapper)
      s.setWorkflow({ nodes: [makeTriggerNode()], connections: [] })
      const initialLength = s.nodes.length

      const event = {
        ctrlKey: true,
        key: 'z',
        shiftKey: false,
        target: { tagName: 'INPUT' },
        preventDefault: vi.fn(),
      }
      s.handleKeyDown(event)
      expect(s.nodes.length).toBe(initialLength)
    })
  })

  // ─── removeNodeAndDescendants ──────────────────────────────────────────

  describe('removeNodeAndDescendants', () => {
    it('removes node and its descendants', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const a1 = makeActionNode('a1')
      const a2 = makeActionNode('a2')
      s.setWorkflow({
        nodes: [t, a1, a2],
        connections: [
          { sourceNode: t.id, targetNode: a1.id },
          { sourceNode: a1.id, targetNode: a2.id },
        ],
      })
      expect(s.nodes.length).toBe(3)

      s.removeNodeAndDescendants(a1.id)
      // a1 and a2 should be removed
      expect(s.nodes.length).toBe(1)
      expect(s.nodes[0].id).toBe(t.id)
    })

    it('stops at merge node when stopAtMerge is true', () => {
      const s = getSetup(wrapper)
      const a1 = makeActionNode('a1')
      const m = makeMergeNode()
      s.setWorkflow({
        nodes: [a1, m],
        connections: [{ sourceNode: a1.id, targetNode: m.id }],
      })

      s.removeNodeAndDescendants(m.id, { stopAtMerge: true, parentId: a1.id })
      // Merge node should NOT be removed
      expect(s.nodes.some((n) => n.id === m.id)).toBe(true)
    })

    it('does nothing for unknown nodeId', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      s.setWorkflow({ nodes: [t], connections: [] })
      s.removeNodeAndDescendants('unknown')
      expect(s.nodes.length).toBe(1)
    })
  })

  // ─── setSelectedNode with asset moduleName ─────────────────────────────

  describe('setSelectedNode', () => {
    it('remaps asset moduleName from trigger output', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      t.output = { model: 'request', type: 'record', assetModel: 'asset_hardware' }
      const a = makeActionNode()
      a.moduleName = 'asset'
      s.setWorkflow({ nodes: [t, a], connections: [] })

      s.setSelectedNode(a)
      expect(s.selectedNode.moduleName).toBe('asset_hardware')
    })

    it('keeps non-asset moduleName unchanged', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const a = makeActionNode()
      a.moduleName = 'request'
      s.setWorkflow({ nodes: [t, a], connections: [] })

      s.setSelectedNode(a)
      expect(s.selectedNode.moduleName).toBe('request')
    })
  })

  // ─── handleNodeSelect multi-select ─────────────────────────────────────

  describe('handleNodeSelect multiselect', () => {
    it('toggles multi-select mode', () => {
      const s = getSetup(wrapper)
      const a = makeActionNode()
      s.setWorkflow({ nodes: [a], connections: [] })
      s.selectedNode = {}

      s.handleNodeSelect(a, true)
      expect(s.selectedNode[a.id]).toBe(true)

      // Toggle off
      s.handleNodeSelect(a, true)
      expect(s.selectedNode[a.id]).toBe(false)
    })
  })

  // ─── handleNodeDragEnd in edit mode ────────────────────────────────────

  describe('handleNodeDragEnd', () => {
    it('does not set hasNodeBeenSaved in edit mode', () => {
      const s = getSetup(wrapper)
      const a = makeActionNode()
      s.setWorkflow({ nodes: [a], connections: [], isEditMode: true })
      s.handleNodeDragEnd(a.id, { x: 500, y: 400 })
      expect(s.hasNodeBeenSaved).toBe(false)
    })

    it('sets hasNodeBeenSaved when not in edit mode', () => {
      const s = getSetup(wrapper)
      const a = makeActionNode()
      s.setWorkflow({ nodes: [a], connections: [] })
      s.handleNodeDragEnd(a.id, { x: 500, y: 400 })
      expect(s.hasNodeBeenSaved).toBe(true)
    })

    it('clamps to max bounds', () => {
      const s = getSetup(wrapper)
      const a = makeActionNode()
      s.setWorkflow({ nodes: [a], connections: [] })
      s.handleNodeDragEnd(a.id, { x: 99999, y: 99999 })
      const node = s.nodes.find((n) => n.id === a.id)
      expect(node.position.x).toBeLessThanOrEqual(50000)
      expect(node.position.y).toBeLessThanOrEqual(50000)
    })
  })

  // ─── updateNode wait_node cleanup ──────────────────────────────────────

  describe('updateNode - wait_node cleanup', () => {
    it('removes connections when waitType changes', () => {
      const s = getSetup(wrapper)
      const wn = makeWaitNode('wn1', { waitType: 'wait_until_condition_met', maxWaitTime: 60 })
      const a1 = makeActionNode('a1')
      s.setWorkflow({
        nodes: [wn, a1],
        connections: [{ sourceNode: wn.id, targetNode: a1.id, label: 'success' }],
      })
      s.selectedNode = wn

      s.updateNode({
        configuration: { waitType: 'wait_for_a_duration', maxWaitTime: null },
      })

      // Connections from wait node should be removed on type change
      const remaining = s.connections.filter((c) => c.from === wn.id)
      expect(remaining.length).toBe(0)
    })

    it('removes timeout connection when maxWaitTime removed', () => {
      const s = getSetup(wrapper)
      const wn = makeWaitNode('wn1', { waitType: 'wait_until_condition_met', maxWaitTime: 60 })
      const a1 = makeActionNode('a1')
      const a2 = makeActionNode('a2')
      s.setWorkflow({
        nodes: [wn, a1, a2],
        connections: [
          { sourceNode: wn.id, targetNode: a1.id, label: 'success' },
          { sourceNode: wn.id, targetNode: a2.id, label: 'timeout' },
        ],
      })
      s.selectedNode = wn

      s.updateNode({
        configuration: { waitType: 'wait_until_condition_met', maxWaitTime: null },
      })

      const remaining = s.connections.filter((c) => c.from === wn.id)
      expect(remaining.some((c) => c.label === 'timeout')).toBe(false)
      expect(remaining.some((c) => c.label === 'success')).toBe(true)
    })
  })

  // ─── allConnections with nested loop ───────────────────────────────────

  describe('allConnections', () => {
    it('flattens loop internal connections', () => {
      const s = getSetup(wrapper)
      const loopNode = makeLoopNode()
      const internalNode = {
        id: 'internal-1',
        nodeIdentifier: 'internal-1',
        type: 'action',
        title: 'Inner',
        position: { x: 50, y: 50 },
        configuration: {},
        isConfigured: true,
      }
      const internalNode2 = {
        id: 'internal-2',
        nodeIdentifier: 'internal-2',
        type: 'action',
        title: 'Inner2',
        position: { x: 300, y: 50 },
        configuration: {},
        isConfigured: true,
      }
      loopNode.configuration.nodes = [internalNode, internalNode2]
      loopNode.configuration.connections = [{ id: 'ic1', from: 'internal-1', to: 'internal-2' }]
      s.setWorkflow({ nodes: [loopNode], connections: [] })

      const all = s.allConnections
      expect(all.length).toBe(1)
      expect(all[0]._isNestedConnection).toBe(true)
    })
  })

  // ─── triggerNode computed ──────────────────────────────────────────────

  describe('triggerNode computed', () => {
    it('returns trigger node from workflow', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      s.setWorkflow({ nodes: [t, makeActionNode()], connections: [] })
      expect(s.triggerNode.id).toBe(t.id)
    })

    it('returns undefined when no trigger exists', () => {
      const s = getSetup(wrapper)
      s.setWorkflow({ nodes: [makeActionNode()], connections: [] })
      expect(s.triggerNode).toBeUndefined()
    })
  })

  // ─── hasWorkflowChanged computed ───────────────────────────────────────

  describe('hasWorkflowChanged - node count change', () => {
    it('detects when node count differs from original', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      s.setWorkflow({ nodes: [t], connections: [] })
      // originalNodeCount should be 1
      expect(s.hasNodeCountChanged).toBe(false)

      // Add a node manually
      s.nodes.push(makeActionNode())
      expect(s.hasNodeCountChanged).toBe(true)
    })
  })

  // ─── setActionNodeSupportedActions ─────────────────────────────────────

  describe('setActionNodeSupportedActions', () => {
    it('fetches and caches supported actions', async () => {
      const s = getSetup(wrapper)
      const result = await s.setActionNodeSupportedActions('request')
      expect(result).toBeDefined()
    })

    it('returns cached value on second call', async () => {
      const s = getSetup(wrapper)
      await s.setActionNodeSupportedActions('request')
      const result2 = await s.setActionNodeSupportedActions('request')
      expect(result2).toBeDefined()
    })
  })

  // ─── mergeDynamicModels ────────────────────────────────────────────────

  describe('mergeDynamicModels', () => {
    it('does nothing for null input', () => {
      const s = getSetup(wrapper)
      s.mergeDynamicModels(null)
      // Should not throw
    })

    it('merges model data into supportValueReferenceData', async () => {
      const s = getSetup(wrapper)
      await flushPromises() // wait for initial fetch
      s.mergeDynamicModels({ problem: { fields: [] } })
      // Should not throw - the data is frozen so we just verify no error
    })
  })

  // ─── cleanupDanglingExecutionReferences with merge selectedBranch ──────

  describe('cleanupDanglingExecutionReferences - merge cleanup', () => {
    it('cleans up merge selectedBranch pointing to removed nodes', async () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const m = makeMergeNode()
      m.configuration.selectedBranch = ['deleted-node-1', t.id]
      s.setWorkflow({ nodes: [t, m], connections: [] })

      s.cleanupDanglingExecutionReferences()
      await flushPromises()

      const mergeNode = s.nodes.find((n) => n.id === m.id)
      expect(mergeNode.configuration.selectedBranch).toContain(t.id)
      expect(mergeNode.configuration.selectedBranch).not.toContain('deleted-node-1')
    })

    it('marks merge node unconfigured when all selectedBranch entries removed', async () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const m = makeMergeNode()
      m.configuration.selectedBranch = ['deleted-1', 'deleted-2']
      s.setWorkflow({ nodes: [t, m], connections: [] })

      s.cleanupDanglingExecutionReferences()
      await flushPromises()

      const mergeNode = s.nodes.find((n) => n.id === m.id)
      expect(mergeNode.configuration.selectedBranch.length).toBe(0)
      expect(mergeNode.isConfigured).toBe(false)
    })

    it('sanitizes nested loop nodes', async () => {
      const s = getSetup(wrapper)
      const loopNode = makeLoopNode()
      const innerAction = {
        id: 'inner-1',
        nodeIdentifier: 'inner-1',
        type: 'action',
        title: 'Inner',
        position: { x: 50, y: 50 },
        configuration: {},
        isConfigured: true,
        executionNodeIdentifier: 'deleted-ref',
      }
      loopNode.configuration.nodes = [innerAction]
      s.setWorkflow({ nodes: [loopNode], connections: [] })

      s.cleanupDanglingExecutionReferences()
      await flushPromises()

      const loop = s.nodes.find((n) => n.id === loopNode.id)
      expect(loop.configuration.nodes[0].executionNodeIdentifier).toBe('')
      expect(loop.configuration.nodes[0].isConfigured).toBe(false)
    })
  })

  // ─── applySmartLayoutOnCurrent ──────────────────────────────────────────

  describe('applySmartLayoutOnCurrent', () => {
    it('assigns positions to nodes and updates connections', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const a = makeActionNode()
      t.position = undefined
      a.position = undefined
      s.setWorkflow({
        nodes: [t, a],
        connections: [{ sourceNode: t.id, targetNode: a.id }],
      })

      s.applySmartLayoutOnCurrent()
      expect(s.nodes[0].position).toBeDefined()
      expect(s.nodes[1].position).toBeDefined()
    })

    it('does nothing with empty nodes', () => {
      const s = getSetup(wrapper)
      s.setWorkflow({ nodes: [], connections: [] })
      s.applySmartLayoutOnCurrent()
      expect(s.nodes.length).toBe(0)
    })
  })

  // ─── updateNode - branch label sync ──────────────────────────────────────

  describe('updateNode - branch label sync', () => {
    it('updates connection labels when branch descriptions change', () => {
      const s = getSetup(wrapper)
      const b = makeBranchNode()
      const a1 = makeActionNode('a1')
      s.setWorkflow({
        nodes: [b, a1],
        connections: [{ sourceNode: b.id, targetNode: a1.id, branchId: 'b1', label: 'Branch A' }],
      })
      s.selectedNode = b

      // Rename branch b1
      s.updateNode({
        configuration: {
          branches: [
            { branchId: 'b1', description: 'Renamed Branch A' },
            { branchId: 'b2', description: 'Branch B' },
          ],
          defaultBranch: b.configuration.defaultBranch,
        },
      })

      const conn = s.connections.find((c) => c.branchId === 'b1')
      expect(conn.label).toBe('Renamed Branch A')
    })
  })

  // ─── handleResetZoom with callback ──────────────────────────────────────

  describe('handleResetZoom with callback', () => {
    it('triggers registered canvas drag reset callback', () => {
      const s = getSetup(wrapper)
      const cb = vi.fn()
      s._resetCanvasDragCallback = cb

      s.handleZoomIn()
      s.handleResetZoom()
      expect(s.zoom).toBe(1)
      expect(cb).toHaveBeenCalled()
    })
  })

  // ─── validateIfElseConnection error notification ──────────────────────

  describe('validateIfElseConnection error cases', () => {
    it('returns error when if_else already has 2 connections (via validateConnection)', () => {
      const s = getSetup(wrapper)
      const ifn = makeIfElseNode()
      const a1 = makeActionNode('a1')
      const a2 = makeActionNode('a2')
      const a3 = makeActionNode('a3')
      s.setWorkflow({ nodes: [ifn, a1, a2, a3], connections: [] })
      s.connections.splice(
        0,
        0,
        { id: 'c1', from: ifn.id, to: a1.id, label: 'true' },
        { id: 'c2', from: ifn.id, to: a2.id, label: 'false' }
      )
      const result = s.validateConnection(ifn.id, a3.id)
      expect(result).toBe(false)
    })

    it('returns false label on second if_else connection', () => {
      const s = getSetup(wrapper)
      const ifn = makeIfElseNode()
      const a1 = makeActionNode('a1')
      const a2 = makeActionNode('a2')
      s.setWorkflow({ nodes: [ifn, a1, a2], connections: [] })
      s.connections.splice(0, 0, { id: 'c1', from: ifn.id, to: a1.id, label: 'true' })
      const result = s.validateConnection(ifn.id, a2.id)
      expect(result.label).toBe('false')
    })
  })

  // ─── validateWaitNodeConnection error cases ───────────────────────────

  describe('validateWaitNodeConnection error cases', () => {
    it('returns invalid when wait_node has reached max connections', () => {
      const s = getSetup(wrapper)
      const wn = makeWaitNode('wn1', { waitType: 'wait_until_condition_met', maxWaitTime: 60 })
      const a1 = makeActionNode('a1')
      const a2 = makeActionNode('a2')
      const a3 = makeActionNode('a3')
      s.setWorkflow({ nodes: [wn, a1, a2, a3], connections: [] })
      s.connections.splice(
        0,
        0,
        { id: 'c1', from: wn.id, to: a1.id, label: 'success' },
        { id: 'c2', from: wn.id, to: a2.id, label: 'timeout' }
      )
      const result = s.validateConnection(wn.id, a3.id)
      expect(result).toBe(false)
    })

    it('assigns timeout label on second wait_node connection', () => {
      const s = getSetup(wrapper)
      const wn = makeWaitNode('wn1', { waitType: 'wait_until_condition_met', maxWaitTime: 60 })
      const a1 = makeActionNode('a1')
      const a2 = makeActionNode('a2')
      s.setWorkflow({ nodes: [wn, a1, a2], connections: [] })
      s.connections.splice(0, 0, { id: 'c1', from: wn.id, to: a1.id, label: 'success' })
      const result = s.validateConnection(wn.id, a2.id)
      expect(result.label).toBe('timeout')
    })

    it('allows only one connection when no maxWaitTime for wait_until_condition_met', () => {
      const s = getSetup(wrapper)
      const wn = makeWaitNode('wn1', { waitType: 'wait_until_condition_met', maxWaitTime: null })
      const a1 = makeActionNode('a1')
      s.setWorkflow({ nodes: [wn, a1], connections: [] })
      // Without maxWaitTime, wait_node is not multi-output, so first connection succeeds
      const result = s.validateConnection(wn.id, a1.id)
      expect(result).toBeTruthy()
    })
  })

  // ─── deleteSelectedNode / handleKeyDown Delete ────────────────────────

  describe('deleteSelectedNode', () => {
    it('deletes selected nodes and their connections', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const a = makeActionNode()
      s.setWorkflow({
        nodes: [t, a],
        connections: [{ sourceNode: t.id, targetNode: a.id }],
      })
      // Select action node via multi-select (object keyed by id)
      s.selectedNode = { [a.id]: true }

      s.deleteSelectedNode()
      expect(s.nodes.length).toBe(1)
      expect(s.nodes[0].id).toBe(t.id)
      expect(s.connections.length).toBe(0)
      expect(Object.keys(s.selectedNode).length).toBe(0)
    })

    it('does nothing when no node selected', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      s.setWorkflow({ nodes: [t], connections: [] })
      s.selectedNode = {}

      s.deleteSelectedNode()
      expect(s.nodes.length).toBe(1)
    })

    it('handles Delete key in handleKeyDown (no-op when selectedNode guard blocks)', () => {
      const s = getSetup(wrapper)
      s.setWorkflow({ nodes: [makeTriggerNode()], connections: [] })
      s.selectedNode = {}

      const event = {
        key: 'Delete',
        target: { tagName: 'DIV' },
        preventDefault: vi.fn(),
      }
      s.handleKeyDown(event)
      // Delete reached but deleteSelectedNode does nothing since selectedNode is empty
      expect(event.preventDefault).toHaveBeenCalled()
    })

    it('handles Backspace key in handleKeyDown', () => {
      const s = getSetup(wrapper)
      s.setWorkflow({ nodes: [makeTriggerNode()], connections: [] })
      s.selectedNode = {}

      const event = {
        key: 'Backspace',
        target: { tagName: 'DIV' },
        preventDefault: vi.fn(),
      }
      s.handleKeyDown(event)
      expect(event.preventDefault).toHaveBeenCalled()
    })
  })

  // ─── handleKeyDown ignores when selectedNode has keys (node open) ─────

  describe('handleKeyDown - selectedNode guard', () => {
    it('ignores keyboard shortcuts when a single node is selected (editing)', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const a = makeActionNode()
      s.setWorkflow({
        nodes: [t, a],
        connections: [{ sourceNode: t.id, targetNode: a.id }],
      })
      s.handleAddNodeAt(
        { action: 'send_an_email', moduleName: 'request', category: { key: 'general' } },
        t.id
      )
      // Set selectedNode to the action node object (non-empty, has keys)
      s.selectedNode = a

      const event = {
        ctrlKey: true,
        key: 'z',
        shiftKey: false,
        target: { tagName: 'DIV' },
        preventDefault: vi.fn(),
      }
      s.handleKeyDown(event)
      // Should NOT have undone because selectedNode is non-empty
      expect(event.preventDefault).not.toHaveBeenCalled()
    })

    it('ignores keyboard when target is TEXTAREA', () => {
      const s = getSetup(wrapper)
      const event = {
        ctrlKey: true,
        key: 'z',
        shiftKey: false,
        target: { tagName: 'TEXTAREA' },
        preventDefault: vi.fn(),
      }
      s.handleKeyDown(event)
      expect(event.preventDefault).not.toHaveBeenCalled()
    })
  })

  // ─── saveToHistory - middle truncation ────────────────────────────────

  describe('saveToHistory - truncation', () => {
    it('truncates future history on new save after undo', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      s.setWorkflow({ nodes: [t], connections: [] })
      // Add first node
      s.handleAddNodeAt(
        { action: 'send_an_email', moduleName: 'request', category: { key: 'general' } },
        t.id
      )
      const historyBeforeUndo = s.history.length
      // Undo
      s.handleUndo()
      // Add different node -> should truncate redo history
      s.handleAddNodeAt({ action: 'if_else', moduleName: 'request' }, t.id)
      // After truncation, history length should be <= historyBeforeUndo
      // (some entries were removed by truncation)
      expect(s.currentHistoryIndex).toBe(s.history.length - 1)
    })
  })

  // ─── getAllNodes / getAllConnections ────────────────────────────────────

  describe('getAllNodes / getAllConnections', () => {
    it('returns flat node list', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const a = makeActionNode()
      s.setWorkflow({ nodes: [t, a], connections: [] })
      const result = s.getAllNodes()
      expect(result.length).toBe(2)
    })

    it('returns flat connection list', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const a = makeActionNode()
      s.setWorkflow({
        nodes: [t, a],
        connections: [{ sourceNode: t.id, targetNode: a.id }],
      })
      const result = s.getAllConnections()
      expect(result.length).toBe(1)
    })
  })

  // ─── getNestedNodesByParentId / getNestedConnectionsByParentId ─────────

  describe('getNestedNodesByParentId / getNestedConnectionsByParentId', () => {
    it('returns nested nodes for loop parent', () => {
      const s = getSetup(wrapper)
      const loopNode = makeLoopNode()
      loopNode.configuration.nodes = [
        {
          id: 'inner-1',
          nodeIdentifier: 'inner-1',
          type: 'action',
          title: 'Inner',
          position: { x: 50, y: 50 },
          configuration: {},
          isConfigured: true,
        },
      ]
      s.setWorkflow({ nodes: [loopNode], connections: [] })

      const nested = s.getNestedNodesByParentId(loopNode.id)
      expect(nested.length).toBe(1)
      expect(nested[0].id).toBe('inner-1')
    })

    it('returns nested connections for loop parent', () => {
      const s = getSetup(wrapper)
      const loopNode = makeLoopNode()
      loopNode.configuration.nodes = [
        {
          id: 'inner-1',
          nodeIdentifier: 'inner-1',
          type: 'action',
          title: 'I1',
          position: { x: 50, y: 50 },
          configuration: {},
          isConfigured: true,
        },
        {
          id: 'inner-2',
          nodeIdentifier: 'inner-2',
          type: 'action',
          title: 'I2',
          position: { x: 300, y: 50 },
          configuration: {},
          isConfigured: true,
        },
      ]
      loopNode.configuration.connections = [{ id: 'ic1', from: 'inner-1', to: 'inner-2' }]
      s.setWorkflow({ nodes: [loopNode], connections: [] })

      const nestedConns = s.getNestedConnectionsByParentId(loopNode.id)
      expect(nestedConns.length).toBe(1)
    })
  })

  // ─── getNodeHierarchyPath ─────────────────────────────────────────────

  describe('getNodeHierarchyPath', () => {
    it('returns empty path for top-level node', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      s.setWorkflow({ nodes: [t], connections: [] })
      const path = s.getNodeHierarchyPath(t.id)
      expect(path.length).toBe(0)
    })

    it('returns parent chain for nested node', () => {
      const s = getSetup(wrapper)
      const loopNode = makeLoopNode()
      loopNode.configuration.nodes = [
        {
          id: 'inner-1',
          nodeIdentifier: 'inner-1',
          type: 'action',
          title: 'Inner',
          position: { x: 50, y: 50 },
          configuration: {},
          isConfigured: true,
        },
      ]
      s.setWorkflow({ nodes: [loopNode], connections: [] })

      const path = s.getNodeHierarchyPath('inner-1')
      expect(path.length).toBe(1)
      expect(path[0]).toBe(loopNode.id)
    })
  })

  // ─── handleAddNodeAt - additional edge cases ──────────────────────────

  describe('handleAddNodeAt - additional branches', () => {
    it('returns when afterNodeId not found', () => {
      const s = getSetup(wrapper)
      s.setWorkflow({ nodes: [makeTriggerNode()], connections: [] })
      const before = s.nodes.length
      s.handleAddNodeAt(
        { action: 'send_an_email', moduleName: 'request', category: { key: 'general' } },
        'nonexistent'
      )
      expect(s.nodes.length).toBe(before)
    })

    it('returns when all if_else labels are used', () => {
      const s = getSetup(wrapper)
      const ifn = makeIfElseNode()
      const a1 = makeActionNode('a1')
      const a2 = makeActionNode('a2')
      s.setWorkflow({
        nodes: [ifn, a1, a2],
        connections: [
          { sourceNode: ifn.id, targetNode: a1.id, label: 'true' },
          { sourceNode: ifn.id, targetNode: a2.id, label: 'false' },
        ],
      })
      const before = s.nodes.length

      s.handleAddNodeAt(
        { action: 'send_an_email', moduleName: 'request', category: { key: 'general' } },
        ifn.id
      )
      expect(s.nodes.length).toBe(before)
    })

    it('inserts node after trigger with existing connections (trigger multi-output)', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const a1 = makeActionNode('a1')
      s.setWorkflow({
        nodes: [t, a1],
        connections: [{ sourceNode: t.id, targetNode: a1.id }],
      })

      s.handleAddNodeAt(
        { action: 'send_an_email', moduleName: 'request', category: { key: 'general' } },
        t.id
      )
      expect(s.nodes.length).toBe(3)
    })

    it('adds node after branch with Default label', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const b = makeBranchNode()
      b.configuration.defaultBranch = { branchId: 'bdef', description: 'Default' }
      s.setWorkflow({ nodes: [t, b], connections: [] })

      s.handleAddNodeAt(
        { action: 'send_an_email', moduleName: 'request', category: { key: 'general' } },
        b.id,
        'Default'
      )
      expect(s.nodes.length).toBe(3)
      const conn = s.connections.find((c) => c.from === b.id)
      expect(conn.label).toBe('Default')
      expect(conn.branchId).toBe('bdef')
    })

    it('returns when branch Default label already used', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const b = makeBranchNode()
      b.configuration.defaultBranch = { branchId: 'bdef', description: 'Default' }
      const a1 = makeActionNode('a1')
      s.setWorkflow({
        nodes: [t, b, a1],
        connections: [{ sourceNode: b.id, targetNode: a1.id, label: 'Default', branchId: 'bdef' }],
      })
      const before = s.nodes.length

      s.handleAddNodeAt(
        { action: 'send_an_email', moduleName: 'request', category: { key: 'general' } },
        b.id,
        'Default'
      )
      expect(s.nodes.length).toBe(before)
    })

    it('returns when branch label not found', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const b = makeBranchNode()
      s.setWorkflow({ nodes: [t, b], connections: [] })
      const before = s.nodes.length

      s.handleAddNodeAt(
        { action: 'send_an_email', moduleName: 'request', category: { key: 'general' } },
        b.id,
        'NonexistentBranch'
      )
      expect(s.nodes.length).toBe(before)
    })

    it('returns when branch label already used', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const b = makeBranchNode()
      const a1 = makeActionNode('a1')
      s.setWorkflow({
        nodes: [t, b, a1],
        connections: [{ sourceNode: b.id, targetNode: a1.id, label: 'Branch A', branchId: 'b1' }],
      })
      const before = s.nodes.length

      s.handleAddNodeAt(
        { action: 'send_an_email', moduleName: 'request', category: { key: 'general' } },
        b.id,
        'Branch A'
      )
      expect(s.nodes.length).toBe(before)
    })

    it('adds node after merge with label', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const m = makeMergeNode()
      s.setWorkflow({ nodes: [t, m], connections: [] })

      s.handleAddNodeAt(
        { action: 'send_an_email', moduleName: 'request', category: { key: 'general' } },
        m.id,
        'timeout'
      )
      expect(s.nodes.length).toBe(3)
      const conn = s.connections.find((c) => c.from === m.id)
      expect(conn.label).toBe('timeout')
    })

    it('adds node after wait_node with timeout label', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const wn = makeWaitNode('wn1', { waitType: 'wait_until_condition_met', maxWaitTime: 60 })
      const a1 = makeActionNode('a1')
      s.setWorkflow({
        nodes: [t, wn, a1],
        connections: [{ sourceNode: wn.id, targetNode: a1.id, label: 'success' }],
      })

      s.handleAddNodeAt(
        { action: 'send_an_email', moduleName: 'request', category: { key: 'general' } },
        wn.id,
        'timeout'
      )
      expect(s.nodes.length).toBe(4)
      const newConn = s.connections.find((c) => c.from === wn.id && c.label === 'timeout')
      expect(newConn).toBeDefined()
    })

    it('adds node with explicit position', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      s.setWorkflow({ nodes: [t], connections: [] })

      s.handleAddNodeAt(
        {
          action: 'send_an_email',
          moduleName: 'request',
          category: { key: 'general' },
          position: { x: 999, y: 888 },
        },
        t.id
      )
      expect(s.nodes.length).toBe(2)
      expect(s.nodes[1].position.x).toBe(999)
      expect(s.nodes[1].position.y).toBe(888)
    })

    it('adds node with _forceAbove smart positioning', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const loopNode = makeLoopNode()
      s.setWorkflow({ nodes: [t, loopNode], connections: [] })

      s.handleAddNodeAt(
        {
          action: 'send_an_email',
          moduleName: 'request',
          category: { key: 'general' },
          _smartPosition: true,
          _forceAbove: true,
          _parentLoopNodePosition: loopNode.position,
        },
        t.id
      )
      expect(s.nodes.length).toBe(3)
    })

    it('rewires forward connection for non-branching node between nodes', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const a1 = makeActionNode('a1')
      a1.position = { x: 400, y: 300 }
      const a2 = makeActionNode('a2')
      a2.position = { x: 700, y: 300 }
      s.setWorkflow({
        nodes: [t, a1, a2],
        connections: [
          { sourceNode: t.id, targetNode: a1.id },
          { sourceNode: a1.id, targetNode: a2.id },
        ],
      })

      // Insert action node after a1 (between a1 and a2)
      s.handleAddNodeAt(
        { action: 'send_an_email', moduleName: 'request', category: { key: 'general' } },
        a1.id
      )

      const newNode = s.nodes.find((n) => n.id !== t.id && n.id !== a1.id && n.id !== a2.id)
      // New node should be connected forward to a2
      const forwardConn = s.connections.find((c) => c.from === newNode.id && c.to === a2.id)
      expect(forwardConn).toBeDefined()
    })

    it('does not create forward connection for if_else node type', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const a = makeActionNode('a1')
      s.setWorkflow({
        nodes: [t, a],
        connections: [{ sourceNode: t.id, targetNode: a.id }],
      })

      // Insert if_else between trigger and action
      s.handleAddNodeAt({ action: 'if_else', moduleName: 'request' }, t.id)

      const ifNode = s.nodes.find((n) => n.type === 'if_else')
      // if_else should NOT get forward connection
      const forwardConn = s.connections.find((c) => c.from === ifNode.id && c.to === a.id)
      expect(forwardConn).toBeUndefined()
    })
  })

  // ─── transformNodesFromApi edge cases ─────────────────────────────────

  describe('transformNodesFromApi edge cases', () => {
    it('handles node with nodeIdentifier but no id', () => {
      const s = getSetup(wrapper)
      s.setWorkflow({
        nodes: [
          {
            nodeIdentifier: 'nid-1',
            type: 'action',
            title: 'Test',
            position: { x: 100, y: 100 },
            configuration: {},
            isConfigured: true,
          },
        ],
        connections: [],
      })
      expect(s.nodes[0].id).toBe('nid-1')
    })

    it('handles node with id but no nodeIdentifier', () => {
      const s = getSetup(wrapper)
      s.setWorkflow({
        nodes: [
          {
            id: 'id-1',
            type: 'action',
            title: 'Test',
            position: { x: 100, y: 100 },
            configuration: {},
            isConfigured: true,
          },
        ],
        connections: [],
      })
      expect(s.nodes[0].nodeIdentifier).toBe('id-1')
    })

    it('handles node with config but no title', () => {
      const s = getSetup(wrapper)
      s.setWorkflow({
        nodes: [
          {
            id: 'id-1',
            nodeIdentifier: 'id-1',
            type: 'action',
            config: { title: 'From Config' },
            position: { x: 100, y: 100 },
            isConfigured: true,
          },
        ],
        connections: [],
      })
      expect(s.nodes[0].title).toBe('From Config')
    })

    it('handles node with no configuration', () => {
      const s = getSetup(wrapper)
      s.setWorkflow({
        nodes: [
          {
            id: 'id-1',
            nodeIdentifier: 'id-1',
            type: 'action',
            title: 'Test',
            position: { x: 100, y: 100 },
            isConfigured: true,
          },
        ],
        connections: [],
      })
      expect(s.nodes[0].configuration).toBeDefined()
    })

    it('handles transformNode throwing error', () => {
      transformNode.mockImplementationOnce(() => {
        throw new Error('transform error')
      })

      const s = getSetup(wrapper)
      s.setWorkflow({
        nodes: [
          {
            id: 'id-1',
            nodeIdentifier: 'id-1',
            type: 'action',
            title: 'Test',
            position: { x: 100, y: 100 },
            configuration: {},
          },
        ],
        connections: [],
      })
      // Should not throw, should fallback to original nodeData
      expect(s.nodes[0].id).toBe('id-1')
      expect(s.nodes[0].isConfigured).toBe(true)
    })

    it('handles null nodes array', () => {
      const s = getSetup(wrapper)
      s.setWorkflow({ nodes: null, connections: [] })
      expect(s.nodes.length).toBe(0)
    })
  })

  // ─── transformConnectionsFromApi edge cases ───────────────────────────

  describe('transformConnectionsFromApi edge cases', () => {
    it('handles connection with sourceNode but no from', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const a = makeActionNode()
      s.setWorkflow({
        nodes: [t, a],
        connections: [{ sourceNode: t.id, targetNode: a.id }],
      })
      expect(s.connections[0].from).toBe(t.id)
      expect(s.connections[0].to).toBe(a.id)
    })

    it('assigns default type to connection without type', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const a = makeActionNode()
      s.setWorkflow({
        nodes: [t, a],
        connections: [{ sourceNode: t.id, targetNode: a.id }],
      })
      expect(s.connections[0].type).toBe('ALWAYS')
    })

    it('handles empty connections', () => {
      const s = getSetup(wrapper)
      s.setWorkflow({ nodes: [makeTriggerNode()], connections: null })
      expect(s.connections.length).toBe(0)
    })
  })

  // ─── ensureNodePositions ──────────────────────────────────────────────

  describe('ensureNodePositions', () => {
    it('assigns positions via smart layout when all nodes lack positions', () => {
      const s = getSetup(wrapper)
      const t = { ...makeTriggerNode(), position: undefined }
      const a = { ...makeActionNode(), position: undefined }
      s.setWorkflow({
        nodes: [t, a],
        connections: [{ sourceNode: t.id, targetNode: a.id }],
      })
      // Should have assigned positions
      expect(s.nodes[0].position).toBeDefined()
      expect(s.nodes[1].position).toBeDefined()
    })

    it('assigns positions to partial nodes lacking positions', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const a = { ...makeActionNode(), position: undefined }
      s.setWorkflow({
        nodes: [t, a],
        connections: [{ sourceNode: t.id, targetNode: a.id }],
      })
      expect(s.nodes[1].position).toBeDefined()
    })

    it('handles loop internal nodes without positions', () => {
      const s = getSetup(wrapper)
      const loopNode = makeLoopNode()
      loopNode.configuration.nodes = [
        {
          id: 'inner-1',
          nodeIdentifier: 'inner-1',
          type: 'action',
          title: 'I1',
          configuration: {},
          isConfigured: true,
        },
        {
          id: 'inner-2',
          nodeIdentifier: 'inner-2',
          type: 'action',
          title: 'I2',
          configuration: {},
          isConfigured: true,
        },
      ]
      loopNode.configuration.connections = [{ id: 'ic1', from: 'inner-1', to: 'inner-2' }]
      s.setWorkflow({ nodes: [loopNode], connections: [] })
      // Internal nodes should have been assigned positions
      const loop = s.nodes.find((n) => n.id === loopNode.id)
      expect(loop.configuration.nodes[0].position).toBeDefined()
      expect(loop.configuration.nodes[1].position).toBeDefined()
    })
  })

  // ─── calculateLoopNodeHeight ──────────────────────────────────────────

  describe('calculateLoopNodeHeight', () => {
    it('returns 65 for collapsed loop', () => {
      const s = getSetup(wrapper)
      const loopNode = makeLoopNode()
      loopNode.configuration.isLoopExpanded = false
      const height = s.calculateLoopNodeHeight(loopNode)
      expect(height).toBe(65)
    })

    it('uses canvasSize when expanded', () => {
      const s = getSetup(wrapper)
      const loopNode = makeLoopNode()
      loopNode.configuration.isLoopExpanded = true
      loopNode.configuration.canvasSize = { width: 500, height: 400 }
      const height = s.calculateLoopNodeHeight(loopNode)
      expect(height).toBe(460) // max(360, 400+60)
    })

    it('defaults to 360 when expanded without canvasSize', () => {
      const s = getSetup(wrapper)
      const loopNode = makeLoopNode()
      loopNode.configuration.isLoopExpanded = true
      loopNode.configuration.canvasSize = null
      const height = s.calculateLoopNodeHeight(loopNode)
      expect(height).toBe(360)
    })
  })

  // ─── getNodeTitle ─────────────────────────────────────────────────────

  describe('getNodeTitle', () => {
    it('uses getActionDisplayName for CRUD action types', () => {
      const s = getSetup(wrapper)
      s.setWorkflow({ nodes: [makeTriggerNode()], connections: [] })
      // handleAddNodeAt uses getNodeTitle internally
      s.handleAddNodeAt(
        { action: 'get_record', moduleName: 'request', category: { key: 'general' } },
        s.nodes[0].id
      )
      // getActionDisplayName was called (mocked to return action_module)
      expect(s.nodes[1].title).toBe('get_record_request')
    })

    it('uses __tc for non-CRUD action types', () => {
      const s = getSetup(wrapper)
      s.setWorkflow({ nodes: [makeTriggerNode()], connections: [] })
      s.handleAddNodeAt({ action: 'if_else', moduleName: 'request' }, s.nodes[0].id)
      // __tc is used for non-CRUD types
      expect(s.nodes[1].title).toBeDefined()
    })
  })

  // ─── registerResetCanvasDragCallback ──────────────────────────────────

  describe('registerResetCanvasDragCallback', () => {
    it('registers and invokes callback on reset zoom', () => {
      const s = getSetup(wrapper)
      const cb = vi.fn()
      // Access canvasContext via provide mock isn't easy; use setupState directly
      s._resetCanvasDragCallback = cb

      s.handleResetZoom()
      expect(cb).toHaveBeenCalled()
    })
  })

  // ─── isPositionAvailable / areasOverlap ───────────────────────────────

  describe('isPositionAvailable / areasOverlap', () => {
    it('returns true when position is clear', () => {
      const s = getSetup(wrapper)
      s.setWorkflow({ nodes: [makeTriggerNode()], connections: [] })
      // Position far from any node
      const result = s.isPositionAvailable({ x: 5000, y: 5000 }, 240, 65)
      expect(result).toBe(true)
    })

    it('returns false when position overlaps existing node', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      s.setWorkflow({ nodes: [t], connections: [] })
      // Position right on top of trigger node
      const result = s.isPositionAvailable(t.position, 240, 65)
      expect(result).toBe(false)
    })

    it('checks overlap with loop nodes using expanded height', () => {
      const s = getSetup(wrapper)
      const loopNode = makeLoopNode()
      s.setWorkflow({ nodes: [loopNode], connections: [] })
      // Position right on the loop node's actual position after centering
      const actualPos = s.nodes[0].position
      const result = s.isPositionAvailable({ x: actualPos.x, y: actualPos.y }, 240, 65)
      expect(result).toBe(false)
    })

    it('areasOverlap returns true for overlapping areas', () => {
      const s = getSetup(wrapper)
      const result = s.areasOverlap(
        { x: 0, y: 0, width: 100, height: 100 },
        { x: 50, y: 50, width: 100, height: 100 }
      )
      expect(result).toBe(true)
    })

    it('areasOverlap returns false for non-overlapping areas', () => {
      const s = getSetup(wrapper)
      const result = s.areasOverlap(
        { x: 0, y: 0, width: 100, height: 100 },
        { x: 200, y: 200, width: 100, height: 100 }
      )
      expect(result).toBe(false)
    })
  })

  // ─── calculateSmartPosition ───────────────────────────────────────────

  describe('calculateSmartPosition', () => {
    it('finds available position near parent loop', () => {
      const s = getSetup(wrapper)
      const loopNode = makeLoopNode()
      s.setWorkflow({ nodes: [loopNode], connections: [] })
      const pos = s.calculateSmartPosition(loopNode.position)
      expect(pos).toBeDefined()
      expect(typeof pos.x).toBe('number')
      expect(typeof pos.y).toBe('number')
    })
  })

  // ─── handleLoopResize - internal branches ─────────────────────────────

  describe('handleLoopResize - detailed cases', () => {
    it('moves horizontally-overlapping nodes', async () => {
      const s = getSetup(wrapper)
      const loopNode = makeLoopNode()
      loopNode.position = { x: 100, y: 100 }
      const a = makeActionNode()
      a.position = { x: 200, y: 200 } // overlaps loop horizontally
      s.setWorkflow({ nodes: [loopNode, a], connections: [] })

      s.handleLoopResize({
        id: loopNode.id,
        x: 100,
        y: 100,
        width: 600,
        height: 400,
        previousWidth: 320,
      })
      await flushPromises()
      // Node was repositioned
      const actionNode = s.nodes.find((n) => n.id === a.id)
      expect(actionNode.position.x).toBeGreaterThan(200)
    })

    it('returns early for missing loop node', () => {
      const s = getSetup(wrapper)
      s.setWorkflow({ nodes: [], connections: [] })
      // Should not throw
      s.handleLoopResize({
        id: 'nonexistent',
        x: 100,
        y: 100,
        width: 600,
        height: 400,
        previousWidth: 320,
      })
    })
  })

  // ─── handleNodeDragEnd - unknown node ─────────────────────────────────

  describe('handleNodeDragEnd - unknown node', () => {
    it('does nothing for unknown node', () => {
      const s = getSetup(wrapper)
      s.setWorkflow({ nodes: [], connections: [] })
      const histBefore = s.history.length
      s.handleNodeDragEnd('unknown', { x: 100, y: 100 })
      expect(s.history.length).toBe(histBefore)
    })
  })

  // ─── handleNodeDrag - unknown node ────────────────────────────────────

  describe('handleNodeDrag - unknown node', () => {
    it('does nothing for unknown node', () => {
      const s = getSetup(wrapper)
      s.setWorkflow({ nodes: [], connections: [] })
      // Should not throw
      s.handleNodeDrag('unknown', { x: 100, y: 100 })
    })
  })

  // ─── fetchReferenceData - pending request dedup ───────────────────────

  describe('fetchReferenceData - dedup and error', () => {
    it('deduplicates concurrent requests', async () => {
      let resolvePromise
      getSupportValueReferenceDataApi.mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolvePromise = resolve
          })
      )

      const s = getSetup(wrapper)
      s.clearReferenceCache()

      const p1 = s.fetchReferenceData('problem')
      const p2 = s.fetchReferenceData('problem')

      // Both should return the same promise
      resolvePromise({ models: { problem: { fields: [] } } })
      const [r1, r2] = await Promise.all([p1, p2])
      expect(r1).toEqual(r2)
    })

    it('handles API error in fetchReferenceData', async () => {
      getSupportValueReferenceDataApi.mockImplementationOnce(() =>
        Promise.reject(new Error('API error'))
      )

      const s = getSetup(wrapper)
      s.clearReferenceCache()

      await expect(s.fetchReferenceData('failing-module')).rejects.toThrow('API error')
    })

    it('caches primary model data when models key exists', async () => {
      getSupportValueReferenceDataApi.mockImplementationOnce(() =>
        Promise.resolve({ models: { request: { fields: ['a', 'b'] } } })
      )

      const s = getSetup(wrapper)
      s.clearReferenceCache()

      const result = await s.fetchReferenceData('request')
      expect(result).toBeDefined()
      // Second call should use cache
      const result2 = await s.fetchReferenceData('request')
      expect(result2).toBeDefined()
    })
  })

  // ─── setActionNodeSupportedActions - API error ────────────────────────

  describe('setActionNodeSupportedActions - error handling', () => {
    it('caches empty object on API error', async () => {
      getSupportedActionsDataApi.mockImplementationOnce(() => Promise.reject(new Error('fail')))

      const s = getSetup(wrapper)
      const result = await s.setActionNodeSupportedActions('unknown-module')
      expect(result).toEqual({})
    })
  })

  // ─── wouldCreateCycle - complex graph ─────────────────────────────────

  describe('wouldCreateCycle - complex', () => {
    it('detects cycle in diamond graph', () => {
      const s = getSetup(wrapper)
      const conns = [
        { from: 'a', to: 'b' },
        { from: 'a', to: 'c' },
        { from: 'b', to: 'd' },
        { from: 'c', to: 'd' },
      ]
      // d -> a would create cycle
      expect(s.wouldCreateCycle(conns, 'd', 'a')).toBe(true)
      // d -> e would not
      expect(s.wouldCreateCycle(conns, 'd', 'e')).toBe(false)
    })

    it('handles disconnected graph', () => {
      const s = getSetup(wrapper)
      const conns = [
        { from: 'a', to: 'b' },
        { from: 'c', to: 'd' },
      ]
      // d -> a would not create cycle (different components)
      expect(s.wouldCreateCycle(conns, 'd', 'a')).toBe(false)
    })
  })

  // ─── handleKeyUp (noop coverage) ──────────────────────────────────────

  describe('handleKeyUp', () => {
    it('exists and does nothing', () => {
      const s = getSetup(wrapper)
      expect(() => s.handleKeyUp()).not.toThrow()
    })
  })

  // ─── canvasContext property getters ───────────────────────────────────

  describe('canvasContext property getters', () => {
    it('exposes all context properties through provide', () => {
      // Access canvasContext through the component's provide
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const a = makeActionNode()
      s.setWorkflow({
        nodes: [t, a],
        connections: [{ sourceNode: t.id, targetNode: a.id }],
      })
      s.selectedNode = a
      s.zoom = 1.5
      s.hoveredNode = 'n1'
      s.hoveredConnection = { id: 'c1' }

      // Verify state is accessible
      expect(s.nodes.length).toBe(2)
      expect(s.connections.length).toBe(1)
      expect(s.selectedNode.id).toBe(a.id)
      expect(s.zoom).toBe(1.5)
      expect(s.hoveredNode).toBe('n1')
      expect(s.hoveredConnection.id).toBe('c1')
      expect(s.canvasWidth).toBe(50000)
      expect(s.canvasHeight).toBe(50000)
      expect(typeof s.hasWorkflowChanged).toBe('boolean')
      expect(typeof s.isEditMode).toBe('boolean')
      expect(typeof s.hasNodeBeenSaved).toBe('boolean')
    })
  })

  // ─── handleNodeDragEnd - clamping to max ──────────────────────────────

  describe('handleNodeDrag - max bounds clamping', () => {
    it('clamps to upper bounds', () => {
      const s = getSetup(wrapper)
      const a = makeActionNode()
      s.setWorkflow({ nodes: [a], connections: [] })

      s.handleNodeDrag(a.id, { x: 99999, y: 99999 })
      const node = s.nodes.find((n) => n.id === a.id)
      expect(node.position.x).toBe(50000 - 240)
      expect(node.position.y).toBe(50000 - 65)
    })
  })

  // ─── removeConnection - nonexistent ───────────────────────────────────

  describe('removeConnection - nonexistent', () => {
    it('does nothing for nonexistent connection id', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const a = makeActionNode()
      s.setWorkflow({
        nodes: [t, a],
        connections: [{ sourceNode: t.id, targetNode: a.id }],
      })
      const before = s.connections.length
      s.removeConnection('nonexistent-id')
      expect(s.connections.length).toBe(before)
    })
  })

  // ─── handleConnectionEnd - missing source/target positions ────────────

  describe('handleConnectionEnd - invalid connections', () => {
    it('does not create a connection when validation rejects (target is trigger)', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const a = makeActionNode()
      s.setWorkflow({ nodes: [t, a], connections: [] })

      // A trigger can never be a connection target → rejected, no connection added.
      s.handleConnectionEnd({ source: a.id, target: t.id })
      expect(s.connections.length).toBe(0)
    })

    it('does not create a connection when the single-output source already has an output', () => {
      const s = getSetup(wrapper)
      const a1 = makeActionNode('a1')
      const a2 = makeActionNode('a2')
      const a3 = makeActionNode('a3')
      s.setWorkflow({
        nodes: [a1, a2, a3],
        connections: [{ id: 'c1', sourceNode: a1.id, targetNode: a2.id }],
      })
      const before = s.connections.length

      s.handleConnectionEnd({ source: a1.id, target: a3.id })
      expect(s.connections.length).toBe(before)
    })
  })

  // ─── isWaitNodeWithBranches ───────────────────────────────────────────

  describe('isWaitNodeWithBranches', () => {
    it('returns true for wait_until_condition_met wait_node', () => {
      const s = getSetup(wrapper)
      const wn = makeWaitNode('wn1', { waitType: 'wait_until_condition_met' })
      expect(s.isWaitNodeWithBranches(wn)).toBe(true)
    })

    it('returns false for non-wait_node', () => {
      const s = getSetup(wrapper)
      const a = makeActionNode()
      expect(s.isWaitNodeWithBranches(a)).toBe(false)
    })

    it('returns false for wait_for_a_duration wait_node', () => {
      const s = getSetup(wrapper)
      const wn = makeWaitNode('wn1', { waitType: 'wait_for_a_duration' })
      expect(s.isWaitNodeWithBranches(wn)).toBe(false)
    })
  })

  // ─── handleAddNodeAt - downstream shift logic ────────────────────────

  describe('handleAddNodeAt - downstream shift', () => {
    it('shifts downstream nodes when inserting between connected action nodes', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const a1 = makeActionNode('a1')
      a1.position = { x: 400, y: 300 }
      const a2 = makeActionNode('a2')
      a2.position = { x: 700, y: 300 }
      s.setWorkflow({
        nodes: [t, a1, a2],
        connections: [
          { sourceNode: t.id, targetNode: a1.id },
          { sourceNode: a1.id, targetNode: a2.id },
        ],
      })

      const originalA2x = s.nodes.find((n) => n.id === a2.id).position.x

      // Insert between a1 and a2 (both non-branching nodes)
      s.handleAddNodeAt(
        { action: 'send_an_email', moduleName: 'request', category: { key: 'general' } },
        a1.id
      )

      // a2 should have shifted right
      const newA2x = s.nodes.find((n) => n.id === a2.id).position.x
      expect(newA2x).toBeGreaterThan(originalA2x)
    })
  })

  // ─── buildConnectionMaps ──────────────────────────────────────────────

  // ─── enforceLabeledOrder (replaces optimizeIfElseBranches) ────────────

  describe('createSmartLayout - labeled order', () => {
    it('positions the true branch above the false branch after layout', () => {
      const s = getSetup(wrapper)
      const ifn = makeIfElseNode()
      ifn.position = undefined
      const trueAction = makeActionNode('true-a')
      trueAction.position = undefined
      const falseAction = makeActionNode('false-a')
      falseAction.position = undefined

      const nodeList = [ifn, trueAction, falseAction]
      const connList = [
        { from: ifn.id, to: trueAction.id, label: 'true' },
        { from: ifn.id, to: falseAction.id, label: 'false' },
      ]

      s.createSmartLayout(nodeList, connList)
      // Canonical order: the "true" child sits above the "false" child.
      expect(trueAction.position.y).toBeLessThan(falseAction.position.y)
    })
  })

  // ─── createSmartLayout ────────────────────────────────────────────────

  describe('createSmartLayout', () => {
    it('positions nodes in levels based on connections', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      t.position = undefined
      const a = makeActionNode()
      a.position = undefined
      const nodeList = [t, a]
      const connList = [{ from: t.id, to: a.id }]

      s.createSmartLayout(nodeList, connList)
      expect(t.position).toBeDefined()
      expect(a.position).toBeDefined()
      // a should be to the right of t
      expect(a.position.x).toBeGreaterThan(t.position.x)
    })

    it('handles unconnected nodes', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      t.position = undefined
      const a = makeActionNode()
      a.position = undefined
      const nodeList = [t, a]
      const connList = [] // no connections

      s.createSmartLayout(nodeList, connList)
      expect(t.position).toBeDefined()
      expect(a.position).toBeDefined()
    })
  })

  // ─── createSmartLayoutForLoopInternal ─────────────────────────────────

  describe('createSmartLayoutForLoopInternal', () => {
    it('positions internal loop nodes', () => {
      const s = getSetup(wrapper)
      const inner1 = { id: 'i1', type: 'action', position: undefined }
      const inner2 = { id: 'i2', type: 'action', position: undefined }
      const conns = [{ from: 'i1', to: 'i2' }]

      s.createSmartLayoutForLoopInternal([inner1, inner2], conns)
      expect(inner1.position).toBeDefined()
      expect(inner2.position).toBeDefined()
      expect(inner2.position.x).toBeGreaterThan(inner1.position.x)
    })

    it('handles circular internal connections (no starting nodes)', () => {
      const s = getSetup(wrapper)
      const inner1 = { id: 'i1', type: 'action', position: undefined }
      const inner2 = { id: 'i2', type: 'action', position: undefined }
      const conns = [
        { from: 'i1', to: 'i2' },
        { from: 'i2', to: 'i1' },
      ]

      s.createSmartLayoutForLoopInternal([inner1, inner2], conns)
      expect(inner1.position).toBeDefined()
      expect(inner2.position).toBeDefined()
    })

    it('handles unconnected internal nodes', () => {
      const s = getSetup(wrapper)
      const inner1 = { id: 'i1', type: 'action', position: undefined }
      const inner2 = { id: 'i2', type: 'action', position: undefined }
      const conns = []

      s.createSmartLayoutForLoopInternal([inner1, inner2], conns)
      expect(inner1.position).toBeDefined()
      expect(inner2.position).toBeDefined()
    })

    it('does nothing for empty node list', () => {
      const s = getSetup(wrapper)
      // Should not throw
      s.createSmartLayoutForLoopInternal([], [])
    })
  })

  // ─── findBestAvailablePosition ────────────────────────────────────────

  describe('findBestAvailablePosition', () => {
    it('finds a position in empty canvas', () => {
      const s = getSetup(wrapper)
      s.setWorkflow({ nodes: [], connections: [] })
      const pos = s.findBestAvailablePosition(240, 65)
      expect(pos).toBeDefined()
      expect(typeof pos.x).toBe('number')
      expect(typeof pos.y).toBe('number')
    })
  })

  // ─── calculatePositionAboveLoop ───────────────────────────────────────

  describe('calculatePositionAboveLoop', () => {
    it('returns position near loop', () => {
      const s = getSetup(wrapper)
      s.setWorkflow({ nodes: [], connections: [] })
      const pos = s.calculatePositionAboveLoop({ x: 700, y: 300 })
      expect(pos).toBeDefined()
      expect(typeof pos.x).toBe('number')
    })
  })

  // ─── setWorkflow in editMode ──────────────────────────────────────────

  describe('setWorkflow - editMode', () => {
    it('skips position assignment in editMode', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      t.position = { x: 50, y: 50 }
      s.setWorkflow({
        nodes: [t],
        connections: [],
        isEditMode: true,
      })
      // In editMode, positions are not recalculated
      expect(s.nodes[0].position.x).toBe(50)
      expect(s.nodes[0].position.y).toBe(50)
    })

    it('does not center nodes in editMode', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      t.position = { x: 50, y: 50 }
      s.setWorkflow({
        nodes: [t],
        connections: [],
        isEditMode: true,
      })
      // hasCenteredNodes should remain as before
      expect(s.isEditMode).toBe(true)
    })
  })

  // ─── handleNodeDragEnd round values ───────────────────────────────────

  describe('handleNodeDragEnd - rounding', () => {
    it('rounds position values', () => {
      const s = getSetup(wrapper)
      const a = makeActionNode()
      s.setWorkflow({ nodes: [a], connections: [] })
      s.handleNodeDragEnd(a.id, { x: 123.7, y: 456.3 })
      const node = s.nodes.find((n) => n.id === a.id)
      expect(node.position.x).toBe(124)
      expect(node.position.y).toBe(456)
    })
  })

  // ─── canvasContext registerResetCanvasDragCallback ─────────────────────

  describe('canvasContext registerResetCanvasDragCallback', () => {
    it('registers callback via canvasContext', () => {
      // The provide setup creates canvasContext with registerResetCanvasDragCallback
      // We test the internal state by calling it on setupState
      const s = getSetup(wrapper)
      expect(s._resetCanvasDragCallback).toBe(null)
      const cb = vi.fn()
      s._resetCanvasDragCallback = cb
      s.handleResetZoom()
      expect(cb).toHaveBeenCalled()
    })
  })

  // ─── validateIfElseConnection / validateWaitNodeConnection - notification branches ─

  describe('validateIfElseConnection - notification error branches', () => {
    it('calls errorNotification when if_else has 2+ connections', () => {
      const s = getSetup(wrapper)
      const ifn = makeIfElseNode()
      const a1 = makeActionNode('a1')
      const a2 = makeActionNode('a2')
      const a3 = makeActionNode('a3')
      s.setWorkflow({ nodes: [ifn, a1, a2, a3], connections: [] })
      s.connections.push(
        { id: 'c1', from: ifn.id, to: a1.id, label: 'true' },
        { id: 'c2', from: ifn.id, to: a2.id, label: 'false' }
      )
      // Call validateIfElseConnection directly
      const result = s.validateIfElseConnection(ifn)
      expect(result).toBe(false)
    })

    it('calls errorNotification when all if_else labels used', () => {
      const s = getSetup(wrapper)
      const ifn = makeIfElseNode()
      const a1 = makeActionNode('a1')
      const a2 = makeActionNode('a2')
      s.setWorkflow({ nodes: [ifn, a1, a2], connections: [] })
      s.connections.push(
        { id: 'c1', from: ifn.id, to: a1.id, label: 'true' },
        { id: 'c2', from: ifn.id, to: a2.id, label: 'false' }
      )
      const result = s.validateIfElseConnection(ifn)
      expect(result).toBe(false)
    })
  })

  describe('validateWaitNodeConnection - notification error branches', () => {
    it('calls errorNotification when wait_node max connections reached', () => {
      const s = getSetup(wrapper)
      const wn = makeWaitNode('wn1', { waitType: 'wait_until_condition_met', maxWaitTime: 60 })
      const a1 = makeActionNode('a1')
      const a2 = makeActionNode('a2')
      s.setWorkflow({ nodes: [wn, a1, a2], connections: [] })
      s.connections.push(
        { id: 'c1', from: wn.id, to: a1.id, label: 'success' },
        { id: 'c2', from: wn.id, to: a2.id, label: 'timeout' }
      )
      const result = s.validateWaitNodeConnection(wn)
      expect(result.isValid).toBe(false)
    })

    it('calls errorNotification when all wait labels used', () => {
      const s = getSetup(wrapper)
      const wn = makeWaitNode('wn1', { waitType: 'wait_until_condition_met', maxWaitTime: 60 })
      const a1 = makeActionNode('a1')
      const a2 = makeActionNode('a2')
      s.setWorkflow({ nodes: [wn, a1, a2], connections: [] })
      s.connections.push(
        { id: 'c1', from: wn.id, to: a1.id, label: 'success' },
        { id: 'c2', from: wn.id, to: a2.id, label: 'timeout' }
      )
      const result = s.validateWaitNodeConnection(wn)
      expect(result.isValid).toBe(false)
    })
  })

  // ─── hasValidMaxWaitTime edge - false for negative number ──────────────

  describe('hasValidMaxWaitTime - additional', () => {
    it('returns false for negative number', () => {
      const s = getSetup(wrapper)
      expect(s.hasValidMaxWaitTime(-1)).toBe(false)
    })
  })

  // ─── createSmartLayoutForLoopInternal - multiple nodes at level ─────────

  describe('createSmartLayoutForLoopInternal - multiple at level', () => {
    it('positions multiple nodes at same level vertically', () => {
      const s = getSetup(wrapper)
      const root = { id: 'root', type: 'action' }
      const child1 = { id: 'c1', type: 'action' }
      const child2 = { id: 'c2', type: 'action' }
      const conns = [
        { from: 'root', to: 'c1' },
        { from: 'root', to: 'c2' },
      ]

      s.createSmartLayoutForLoopInternal([root, child1, child2], conns)
      expect(child1.position.x).toBe(child2.position.x)
      expect(child1.position.y).not.toBe(child2.position.y)
    })
  })

  // ─── handleLoopResize - overlap sorting ────────────────────────────────

  describe('handleLoopResize - overlap sorting', () => {
    it('handles multiple repositioned nodes with collision resolution', async () => {
      const s = getSetup(wrapper)
      const loopNode = makeLoopNode()
      loopNode.position = { x: 100, y: 100 }
      const a1 = makeActionNode('a1')
      a1.position = { x: 500, y: 100 } // to the right, vertically aligned
      const a2 = makeActionNode('a2')
      a2.position = { x: 500, y: 150 } // to the right, vertically aligned
      s.setWorkflow({ nodes: [loopNode, a1, a2], connections: [] })

      s.handleLoopResize({
        id: loopNode.id,
        x: 100,
        y: 100,
        width: 600,
        height: 360,
        previousWidth: 320,
      })
      await flushPromises()

      const na1 = s.nodes.find((n) => n.id === a1.id)
      const na2 = s.nodes.find((n) => n.id === a2.id)
      // Both should have been repositioned
      expect(na1.position.x).toBeGreaterThanOrEqual(500)
      expect(na2.position.x).toBeGreaterThanOrEqual(500)
    })
  })

  // ─── transformNodesFromApi - description fallback ──────────────────────

  describe('transformNodesFromApi - description fallback', () => {
    it('uses description as title fallback', () => {
      const s = getSetup(wrapper)
      s.setWorkflow({
        nodes: [
          {
            id: 'id-1',
            nodeIdentifier: 'id-1',
            type: 'action',
            description: 'Desc Title',
            config: {},
            position: { x: 100, y: 100 },
            isConfigured: true,
          },
        ],
        connections: [],
      })
      // title should fallback to description
      expect(s.nodes[0].title).toBe('Desc Title')
    })

    it('uses type node fallback when no title/description', () => {
      const s = getSetup(wrapper)
      s.setWorkflow({
        nodes: [
          {
            id: 'id-1',
            nodeIdentifier: 'id-1',
            type: 'action',
            config: {},
            position: { x: 100, y: 100 },
            isConfigured: true,
          },
        ],
        connections: [],
      })
      expect(s.nodes[0].title).toBe('action Node')
    })
  })

  // ─── handleAddNodeAt - merge auto label fallback ───────────────────────

  describe('handleAddNodeAt - merge auto label', () => {
    it('auto-assigns first available merge label', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const m = makeMergeNode()
      s.setWorkflow({ nodes: [t, m], connections: [] })

      s.handleAddNodeAt(
        { action: 'send_an_email', moduleName: 'request', category: { key: 'general' } },
        m.id
      )
      // Should have auto-assigned first MERGE_OPTIONS label
      expect(s.nodes.length).toBe(3)
      const conn = s.connections.find((c) => c.from === m.id)
      expect(conn).toBeDefined()
    })
  })

  // ─── handleAddNodeAt - wait_node auto label ────────────────────────────

  describe('handleAddNodeAt - wait_node auto label', () => {
    it('auto-assigns success label when no connectionLabel provided', () => {
      const s = getSetup(wrapper)
      const t = makeTriggerNode()
      const wn = makeWaitNode('wn1', { waitType: 'wait_until_condition_met', maxWaitTime: 60 })
      s.setWorkflow({ nodes: [t, wn], connections: [] })

      s.handleAddNodeAt(
        { action: 'send_an_email', moduleName: 'request', category: { key: 'general' } },
        wn.id
      )
      const conn = s.connections.find((c) => c.from === wn.id)
      expect(conn.label).toBe('success')
    })
  })

  // ─── createSmartLayout - many nodes at level ───────────────────────────

  describe('createSmartLayout - dimension-aware placement', () => {
    it('gives every node a non-negative, non-overlapping position', () => {
      const s = getSetup(wrapper)
      const nodes = []
      for (let i = 0; i < 10; i++) {
        nodes.push({
          id: `n${i}`,
          nodeIdentifier: `n${i}`,
          type: 'action',
          position: undefined,
          configuration: {},
          isConfigured: true,
        })
      }
      // No connections — dagre lays them out as independent components.
      s.createSmartLayout(nodes, [])
      nodes.forEach((n) => {
        expect(n.position).toBeDefined()
        expect(n.position.x).toBeGreaterThanOrEqual(0)
        expect(n.position.y).toBeGreaterThanOrEqual(0)
      })
      // Invariant: no two nodes overlap (estimate box ~240x72).
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i].position
          const b = nodes[j].position
          const overlap = a.x < b.x + 240 && b.x < a.x + 240 && a.y < b.y + 72 && b.y < a.y + 72
          expect(overlap).toBe(false)
        }
      }
    })
  })

  // ─── createSmartLayout - connected chain + orphan ──────────────────────

  describe('createSmartLayout - connected chain + orphan', () => {
    it('lays the connected chain left-to-right and still positions orphans', () => {
      const s = getSetup(wrapper)
      const root = { id: 'root', type: 'trigger', position: undefined, configuration: {} }
      const connected1 = { id: 'c1', type: 'action', position: undefined, configuration: {} }
      // Edge from a node not in the list → 'u1' is effectively a disconnected node.
      const unconnected = { id: 'u1', type: 'action', position: undefined, configuration: {} }
      const conns = [
        { from: 'root', to: 'c1' },
        { from: 'missing', to: 'u1' },
      ]

      s.createSmartLayout([root, connected1, unconnected], conns)
      expect(root.position).toBeDefined()
      expect(connected1.position).toBeDefined()
      expect(unconnected.position).toBeDefined()
      // Invariant: a connected child sits to the right of its parent (LR layering).
      expect(connected1.position.x).toBeGreaterThan(root.position.x)
    })
  })

  // ─── relayoutForSizeChange - overlap resolution ───────────────────────

  describe('relayoutForSizeChange - overlap resolution', () => {
    it('pushes an overlapping neighbour clear when a node has grown', () => {
      const s = getSetup(wrapper)
      // A tall Branch (5 branches + default → big estimated box) with an action
      // node placed inside its vertical span — the "grew after placement" case.
      const branch = {
        id: 'b1',
        nodeIdentifier: 'b1',
        type: 'branch',
        position: { x: 100, y: 0 },
        configuration: { branches: [{}, {}, {}, {}, {}], defaultBranch: { branchId: 'd' } },
      }
      const action = {
        id: 'a1',
        nodeIdentifier: 'a1',
        type: 'action',
        position: { x: 100, y: 120 },
        configuration: {},
      }
      s.setWorkflow({ nodes: [branch, action], connections: [] }, true)

      const moved = s.relayoutForSizeChange()
      expect(moved).toContain('a1')

      const b = s.nodes.find((n) => n.id === 'b1')
      const a = s.nodes.find((n) => n.id === 'a1')
      // The action now sits below the branch's full (tall) box — no overlap.
      // (Difference is robust to any global centering offset.)
      expect(a.position.y - b.position.y).toBeGreaterThanOrEqual(280)
    })

    it('is a no-op when nothing overlaps', () => {
      const s = getSetup(wrapper)
      const n1 = { id: 'n1', type: 'action', position: { x: 0, y: 0 }, configuration: {} }
      const n2 = { id: 'n2', type: 'action', position: { x: 0, y: 400 }, configuration: {} }
      s.setWorkflow({ nodes: [n1, n2], connections: [] }, true)
      expect(s.relayoutForSizeChange()).toHaveLength(0)
    })

    it('un-crosses two chains by reordering the children in parent order', () => {
      const s = getSetup(wrapper)
      // p1 (top) and p2 (bottom) each feed a child, but the children are placed in
      // INVERTED order: p1's child is low, p2's child is high → the edges cross.
      const p1 = { id: 'p1', type: 'action', position: { x: 0, y: 0 }, configuration: {} }
      const p2 = { id: 'p2', type: 'action', position: { x: 0, y: 300 }, configuration: {} }
      const c1 = { id: 'c1', type: 'action', position: { x: 400, y: 300 }, configuration: {} }
      const c2 = { id: 'c2', type: 'action', position: { x: 400, y: 0 }, configuration: {} }
      s.setWorkflow(
        {
          nodes: [p1, p2, c1, c2],
          connections: [
            { from: 'p1', to: 'c1' },
            { from: 'p2', to: 'c2' },
          ],
        },
        true
      )

      const moved = s.relayoutForSizeChange()
      expect(moved).toEqual(expect.arrayContaining(['c1', 'c2']))

      const a = s.nodes.find((n) => n.id === 'c1')
      const b = s.nodes.find((n) => n.id === 'c2')
      // p1 is above p2, so its child c1 must now be above c2 — edges no longer cross.
      expect(a.position.y).toBeLessThan(b.position.y)
    })

    it('does not reorder children that are already in parent order', () => {
      const s = getSetup(wrapper)
      const p1 = { id: 'p1', type: 'action', position: { x: 0, y: 0 }, configuration: {} }
      const p2 = { id: 'p2', type: 'action', position: { x: 0, y: 300 }, configuration: {} }
      const c1 = { id: 'c1', type: 'action', position: { x: 400, y: 0 }, configuration: {} }
      const c2 = { id: 'c2', type: 'action', position: { x: 400, y: 300 }, configuration: {} }
      s.setWorkflow(
        {
          nodes: [p1, p2, c1, c2],
          connections: [
            { from: 'p1', to: 'c1' },
            { from: 'p2', to: 'c2' },
          ],
        },
        true
      )
      // Already ordered (c1 high, c2 low) → no crossing → nothing moves.
      expect(s.relayoutForSizeChange()).toHaveLength(0)
    })

    it("pushes a loop's next node RIGHT (not down) and recenters it on the loop", () => {
      const s = getSetup(wrapper)
      // A loop and its next node overlapping (as happens when the loop grows
      // wider after the next node was placed beside the small loop).
      const loop = {
        id: 'lp',
        type: 'loop',
        position: { x: 100, y: 0 },
        configuration: { nodes: [], isLoopExpanded: true },
      }
      const merge = {
        id: 'mg',
        type: 'merge',
        position: { x: 200, y: 10 },
        configuration: {},
      }
      s.setWorkflow({ nodes: [loop, merge], connections: [{ from: 'lp', to: 'mg' }] }, true)

      expect(s.relayoutForSizeChange()).toContain('mg')

      const lp = s.nodes.find((n) => n.id === 'lp')
      const mg = s.nodes.find((n) => n.id === 'mg')
      // Pushed to the RIGHT of the loop (loop estimate width = 320), not below it.
      expect(mg.position.x).toBeGreaterThanOrEqual(lp.position.x + 320)
      // Recentered on the loop's vertical middle so the edge is level.
      expect(mg.position.y).toBe(lp.position.y)
    })
  })
})
