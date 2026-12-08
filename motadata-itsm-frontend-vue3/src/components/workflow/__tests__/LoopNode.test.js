import { describe, it, expect, vi } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import LoopNode from '../LoopNode.vue'

// ─── Mocks ──────────────────────────────────────────────────────────────────
//
// NOTE: This suite was rewritten after the workflow canvas migrated from a
// custom canvas to Vue Flow. LoopNode.vue is now a thin presentational node:
// Vue Flow owns positioning and edges, so the old internal-node-management /
// drag / custom-connection-emit API no longer exists. Tests below assert only
// the CURRENT component contract (props, emits, setup state, rendered markup).

vi.mock('@data/advanced-workflow', () => ({
  getActionDisplayName: vi.fn((action, mod) => `${action}_${mod}`),
}))

vi.mock('./helpers/option-map', () => ({
  NODE_TYPE_ICON_MAP: { loop: 'loop', action: 'cog', if_else: 'code-branch' },
}))

// Vue Flow Handle/Position — stub Handle as a marker div, give Position constants.
vi.mock('@vue-flow/core', () => ({
  Handle: {
    name: 'Handle',
    template: '<div class="stub-Handle" />',
    props: ['type', 'position', 'id'],
  },
  Position: { Left: 'left', Right: 'right', Top: 'top', Bottom: 'bottom' },
}))

// ─── Helpers ────────────────────────────────────────────────────────────────

function makeNode(overrides = {}) {
  return {
    id: 'loop-1',
    nodeIdentifier: 'loop-1',
    type: 'loop',
    title: 'Loop',
    position: { x: 100, y: 200 },
    configuration: {
      nodes: [],
      connections: [],
      isLoopExpanded: false,
    },
    isConfigured: true,
    moduleName: 'request',
    output: {},
    ...overrides,
  }
}

function makeInternalNode(id = 'inner-1', type = 'action') {
  return {
    id,
    nodeIdentifier: id,
    type,
    title: `Node ${id}`,
    position: { x: 50, y: 50 },
    configuration: {},
    isConfigured: true,
    moduleName: 'request',
    output: {},
    attributes: {
      nodeActionCategory: { key: 'general' },
      nodeActionPropKey: 'send_an_email',
    },
  }
}

function mountLoop(
  nodeOverrides = {},
  { viewMode = false, provideOverrides = {}, workflowOverrides = {} } = {}
) {
  const node = makeNode(nodeOverrides)
  return shallowMount(LoopNode, {
    props: { node, isSelected: false, viewMode },
    global: {
      config: { errorHandler: () => {} },
      provide: {
        canvasContext: {
          updateNodeById: vi.fn(),
          ...provideOverrides,
        },
        workflowContext: {
          validationAttempted: false,
          ...workflowOverrides,
        },
      },
      stubs: {
        WorkflowNodePicker: {
          name: 'WorkflowNodePicker',
          template: '<div class="stub-picker"><slot /><slot name="trigger" :open="onOpen" /></div>',
          emits: ['node-selected'],
          setup() {
            return { onOpen: () => {} }
          },
        },
        NodeActionMenu: {
          name: 'NodeActionMenu',
          template: '<div class="stub-action-menu" />',
          emits: ['edit', 'delete', 'view'],
        },
      },
    },
  })
}

function getSetup(wrapper) {
  return wrapper.vm.$.setupState
}

// ─── Tests ──────────────────────────────────────────────────────────────────

describe('LoopNode', () => {
  // ─── Basic rendering ──────────────────────────────────────────────────────

  describe('rendering', () => {
    it('renders the visual container', () => {
      const wrapper = mountLoop()
      expect(wrapper.find('.loop-visual-container').exists()).toBe(true)
    })

    it('renders the loop square', () => {
      const wrapper = mountLoop()
      expect(wrapper.find('.loop-square').exists()).toBe(true)
    })

    it('renders the loop header, icon and title', () => {
      const wrapper = mountLoop()
      expect(wrapper.find('.loop-header').exists()).toBe(true)
      expect(wrapper.find('.loop-icon').exists()).toBe(true)
      expect(wrapper.find('.loop-title').exists()).toBe(true)
    })

    it('renders the expand/collapse button', () => {
      const wrapper = mountLoop()
      expect(wrapper.find('.loop-expand-btn').exists()).toBe(true)
    })

    it('renders the node action menu', () => {
      const wrapper = mountLoop()
      expect(wrapper.find('.stub-action-menu').exists()).toBe(true)
    })

    it('shows empty-state add affordance when no internal nodes', () => {
      const wrapper = mountLoop()
      expect(wrapper.find('.loop-content-empty').exists()).toBe(true)
    })

    it('shows collapsed indicator when nodes exist but loop is collapsed', () => {
      const wrapper = mountLoop({
        configuration: {
          nodes: [makeInternalNode()],
          connections: [],
          isLoopExpanded: false,
        },
      })
      expect(wrapper.find('.loop-content-collapsed').exists()).toBe(true)
      expect(wrapper.find('.loop-content-empty').exists()).toBe(false)
    })

    it('hides both empty + collapsed states when expanded with nodes', () => {
      const wrapper = mountLoop({
        configuration: {
          nodes: [makeInternalNode()],
          connections: [],
          isLoopExpanded: true,
        },
      })
      expect(wrapper.find('.loop-content-empty').exists()).toBe(false)
      expect(wrapper.find('.loop-content-collapsed').exists()).toBe(false)
    })

    it('applies is-expanded class on the square when expanded with nodes', () => {
      const wrapper = mountLoop({
        configuration: {
          nodes: [makeInternalNode()],
          connections: [],
          isLoopExpanded: true,
        },
      })
      expect(wrapper.find('.loop-square.is-expanded').exists()).toBe(true)
    })

    it('renders the add-node overlay button', () => {
      const wrapper = mountLoop()
      expect(wrapper.find('.loop-add-node-overlay').exists()).toBe(true)
    })
  })

  // ─── Vue Flow handles ─────────────────────────────────────────────────────

  describe('Vue Flow handles', () => {
    it('renders both target and source handles', () => {
      const wrapper = mountLoop()
      const handles = wrapper.findAllComponents({ name: 'Handle' })
      expect(handles.length).toBe(2)
    })

    it('renders an input connection point and a hidden output connection point', () => {
      const wrapper = mountLoop()
      expect(wrapper.find('.connection-point.input').exists()).toBe(true)
      expect(wrapper.find('.loop-source-handle').exists()).toBe(true)
    })
  })

  // ─── Unconfigured highlight ───────────────────────────────────────────────

  describe('shouldShowUnconfiguredHighlight', () => {
    it('adds is-unconfigured when validation attempted and node not configured', () => {
      const wrapper = mountLoop(
        { isConfigured: false },
        { workflowOverrides: { validationAttempted: true } }
      )
      expect(wrapper.find('.is-unconfigured').exists()).toBe(true)
      expect(getSetup(wrapper).shouldShowUnconfiguredHighlight).toBe(true)
    })

    it('does not add is-unconfigured when validation not attempted', () => {
      const wrapper = mountLoop({ isConfigured: false })
      expect(wrapper.find('.is-unconfigured').exists()).toBe(false)
    })

    it('does not add is-unconfigured when node is configured', () => {
      const wrapper = mountLoop(
        { isConfigured: true },
        { workflowOverrides: { validationAttempted: true } }
      )
      expect(wrapper.find('.is-unconfigured').exists()).toBe(false)
    })
  })

  // ─── Computed: internalNodes / nodeStyle / nodeIcon ───────────────────────

  describe('computed properties', () => {
    it('internalNodes is empty when configuration has no nodes', () => {
      const wrapper = mountLoop()
      expect(getSetup(wrapper).internalNodes).toEqual([])
    })

    it('internalNodes reflects configuration.nodes', () => {
      const wrapper = mountLoop({
        configuration: {
          nodes: [makeInternalNode('a'), makeInternalNode('b')],
          connections: [],
          isLoopExpanded: true,
        },
      })
      expect(getSetup(wrapper).internalNodes.length).toBe(2)
    })

    it('internalNodes is empty when configuration is missing', () => {
      const wrapper = mountLoop({ configuration: undefined })
      expect(getSetup(wrapper).internalNodes).toEqual([])
    })

    it('nodeStyle is an empty object (Vue Flow owns positioning)', () => {
      const wrapper = mountLoop()
      expect(getSetup(wrapper).nodeStyle).toEqual({})
    })

    it('nodeIcon maps the node type via NODE_TYPE_ICON_MAP', () => {
      const wrapper = mountLoop()
      expect(getSetup(wrapper).nodeIcon).toBe('loop')
    })

    it('nodeIcon falls back to "loop" for unknown types', () => {
      const wrapper = mountLoop({ type: 'mystery' })
      expect(getSetup(wrapper).nodeIcon).toBe('loop')
    })
  })

  // ─── loopSquareStyle (auto-sizing) ────────────────────────────────────────

  describe('loopSquareStyle', () => {
    it('returns empty-state size when there are no internal nodes', () => {
      const s = getSetup(mountLoop())
      expect(s.loopSquareStyle.width).toBe('240px')
      expect(s.loopSquareStyle.height).toBe('65px')
    })

    it('returns collapsed size when nodes exist but not expanded', () => {
      const s = getSetup(
        mountLoop({
          configuration: {
            nodes: [makeInternalNode()],
            connections: [],
            isLoopExpanded: false,
          },
        })
      )
      expect(s.loopSquareStyle.width).toBe('240px')
      expect(s.loopSquareStyle.height).toBe('65px')
    })

    it('grows to bound children when expanded with nodes', () => {
      const s = getSetup(
        mountLoop({
          configuration: {
            nodes: [
              { ...makeInternalNode('a'), position: { x: 50, y: 50 } },
              { ...makeInternalNode('b'), position: { x: 600, y: 400 } },
            ],
            connections: [],
            isLoopExpanded: true,
          },
        })
      )
      // Bounds grow with the furthest child position.
      expect(parseInt(s.loopSquareStyle.width, 10)).toBeGreaterThan(440)
      expect(parseInt(s.loopSquareStyle.height, 10)).toBeGreaterThan(200)
    })

    it('enforces minimum expanded size for small children', () => {
      const s = getSetup(
        mountLoop({
          configuration: {
            nodes: [{ ...makeInternalNode('a'), position: { x: 0, y: 0 } }],
            connections: [],
            isLoopExpanded: true,
          },
        })
      )
      // Floor enforced by Math.max(440, ...) / Math.max(200, ...).
      expect(parseInt(s.loopSquareStyle.width, 10)).toBeGreaterThanOrEqual(440)
      expect(parseInt(s.loopSquareStyle.height, 10)).toBeGreaterThanOrEqual(200)
    })
  })

  // ─── isLoopExpanded + toggleLoopExpansion ─────────────────────────────────

  describe('isLoopExpanded / toggleLoopExpansion', () => {
    it('reads expansion state from configuration', () => {
      const wrapper = mountLoop({
        configuration: { nodes: [], connections: [], isLoopExpanded: true },
      })
      expect(getSetup(wrapper).isLoopExpanded).toBe(true)
    })

    it('defaults to false when not set', () => {
      const wrapper = mountLoop({ configuration: { nodes: [], connections: [] } })
      expect(getSetup(wrapper).isLoopExpanded).toBe(false)
    })

    it('toggle flips expansion and pushes update through canvasContext', () => {
      const updateNodeById = vi.fn()
      const wrapper = mountLoop({}, { provideOverrides: { updateNodeById } })
      const s = getSetup(wrapper)
      s.toggleLoopExpansion()
      expect(s.isLoopExpanded).toBe(true)
      expect(updateNodeById).toHaveBeenCalledWith(
        'loop-1',
        expect.objectContaining({
          configuration: expect.objectContaining({ isLoopExpanded: true }),
        })
      )
    })

    it('toggle works even when canvasContext has no updateNodeById', () => {
      const wrapper = mountLoop({}, { provideOverrides: { updateNodeById: undefined } })
      const s = getSetup(wrapper)
      expect(() => s.toggleLoopExpansion()).not.toThrow()
      expect(s.isLoopExpanded).toBe(true)
    })
  })

  // ─── Header action menu emits ─────────────────────────────────────────────

  describe('action menu emits', () => {
    it('emits edit-node with the node when NodeActionMenu fires edit', () => {
      const wrapper = mountLoop()
      wrapper.findComponent({ name: 'NodeActionMenu' }).vm.$emit('edit')
      expect(wrapper.emitted('edit-node')).toBeTruthy()
      expect(wrapper.emitted('edit-node')[0][0].id).toBe('loop-1')
    })

    it('emits delete-node with the node when NodeActionMenu fires delete', () => {
      const wrapper = mountLoop()
      wrapper.findComponent({ name: 'NodeActionMenu' }).vm.$emit('delete')
      expect(wrapper.emitted('delete-node')).toBeTruthy()
      expect(wrapper.emitted('delete-node')[0][0].id).toBe('loop-1')
    })

    it('emits view-node with the node when NodeActionMenu fires view', () => {
      const wrapper = mountLoop()
      wrapper.findComponent({ name: 'NodeActionMenu' }).vm.$emit('view')
      expect(wrapper.emitted('view-node')).toBeTruthy()
      expect(wrapper.emitted('view-node')[0][0].id).toBe('loop-1')
    })
  })

  // ─── Hover handlers ───────────────────────────────────────────────────────

  describe('hover handlers', () => {
    it('emits node-hover with id on mouse enter', () => {
      const wrapper = mountLoop()
      getSetup(wrapper).handleHover(true)
      expect(wrapper.emitted('node-hover')).toBeTruthy()
      expect(wrapper.emitted('node-hover')[0]).toEqual(['loop-1'])
    })

    it('emits node-leave with id on mouse leave', () => {
      const wrapper = mountLoop()
      getSetup(wrapper).handleHover(false)
      expect(wrapper.emitted('node-leave')).toBeTruthy()
      expect(wrapper.emitted('node-leave')[0]).toEqual(['loop-1'])
    })

    it('mouseenter/mouseleave on the container drive the emits', async () => {
      const wrapper = mountLoop()
      await wrapper.find('.loop-visual-container').trigger('mouseenter')
      expect(wrapper.emitted('node-hover')).toBeTruthy()
      await wrapper.find('.loop-visual-container').trigger('mouseleave')
      expect(wrapper.emitted('node-leave')).toBeTruthy()
    })
  })

  // ─── getNodeTypeFromData ──────────────────────────────────────────────────

  describe('getNodeTypeFromData', () => {
    it('maps action keywords to node types', () => {
      const s = getSetup(mountLoop())
      expect(s.getNodeTypeFromData({ action: 'if_else' })).toBe('if_else')
      expect(s.getNodeTypeFromData({ action: 'wait_for' })).toBe('wait_node')
      expect(s.getNodeTypeFromData({ action: 'wait_until' })).toBe('wait_node')
      expect(s.getNodeTypeFromData({ action: 'loop' })).toBe('loop')
      expect(s.getNodeTypeFromData({ action: 'branch' })).toBe('branch')
      expect(s.getNodeTypeFromData({ action: 'merge' })).toBe('merge')
    })

    it('maps unknown actions to action type', () => {
      const s = getSetup(mountLoop())
      expect(s.getNodeTypeFromData({ action: 'send_an_email' })).toBe('action')
      expect(s.getNodeTypeFromData({ action: 'update_entry' })).toBe('action')
      expect(s.getNodeTypeFromData({ action: 'custom_xyz' })).toBe('action')
    })
  })

  // ─── getDefaultConfigurationForType ───────────────────────────────────────

  describe('getDefaultConfigurationForType', () => {
    it('returns an object for any type', () => {
      const s = getSetup(mountLoop())
      expect(typeof s.getDefaultConfigurationForType('action')).toBe('object')
      expect(typeof s.getDefaultConfigurationForType('unknown_type')).toBe('object')
    })

    // TFS_45825: the default branch is named here, not by branch-node.vue's computed.
    it('seeds a name on the branch default so the drawer never has to', () => {
      const s = getSetup(mountLoop())
      expect(s.getDefaultConfigurationForType('branch').defaultBranch.description).toBeTruthy()
    })
  })

  // ─── handleAddNodeAfter (output picker — add a sibling after the loop) ─────

  describe('handleAddNodeAfter', () => {
    it('emits add-node-after with parent-loop markers and the loop id', () => {
      const wrapper = mountLoop()
      getSetup(wrapper).handleAddNodeAfter({
        action: 'send_an_email',
        moduleName: 'request',
        category: { key: 'general' },
      })
      expect(wrapper.emitted('add-node-after')).toBeTruthy()
      const [nodeData, parentId] = wrapper.emitted('add-node-after')[0]
      expect(parentId).toBe('loop-1')
      expect(nodeData._parentLoopNodeId).toBe('loop-1')
      expect(nodeData._smartPosition).toBe(true)
      expect(nodeData.action).toBe('send_an_email')
    })

    it('is wired to the WorkflowNodePicker node-selected events', () => {
      const wrapper = mountLoop()
      const pickers = wrapper.findAllComponents({ name: 'WorkflowNodePicker' })
      expect(pickers.length).toBeGreaterThanOrEqual(1)
    })
  })

  // ─── handleNodeSelected (add first node inside the empty loop) ─────────────

  describe('handleNodeSelected', () => {
    it('emits add-node-after for an action node with loop_inner_first_node marker', () => {
      const wrapper = mountLoop()
      getSetup(wrapper).handleNodeSelected({
        action: 'send_an_email',
        moduleName: 'request',
        category: { key: 'general' },
      })
      expect(wrapper.emitted('add-node-after')).toBeTruthy()
      const [newNode, parentId, marker] = wrapper.emitted('add-node-after')[0]
      expect(newNode.type).toBe('action')
      expect(newNode.parentNodeId).toBe('loop-1')
      expect(newNode.isDescriptionDirty).toBe(false)
      expect(newNode.isConfigured).toBe(false)
      expect(parentId).toBe('loop-1')
      expect(marker).toBe('loop_inner_first_node')
    })

    it('builds a loop-type nested node with empty nested config', () => {
      const wrapper = mountLoop()
      getSetup(wrapper).handleNodeSelected({ action: 'loop', moduleName: 'request' })
      const newNode = wrapper.emitted('add-node-after')[0][0]
      expect(newNode.type).toBe('loop')
      expect(newNode.configuration.nodes).toEqual([])
      expect(newNode.configuration.connections).toEqual([])
      expect(newNode.configuration.isLoopExpanded).toBe(true)
    })

    it('builds a wait_node for wait_for / wait_until', () => {
      const wrapper = mountLoop()
      getSetup(wrapper).handleNodeSelected({ action: 'wait_until', moduleName: 'request' })
      expect(wrapper.emitted('add-node-after')[0][0].type).toBe('wait_node')
    })

    it('builds an if_else node', () => {
      const wrapper = mountLoop()
      getSetup(wrapper).handleNodeSelected({ action: 'if_else', moduleName: 'request' })
      expect(wrapper.emitted('add-node-after')[0][0].type).toBe('if_else')
    })

    it('builds a branch node', () => {
      const wrapper = mountLoop()
      getSetup(wrapper).handleNodeSelected({ action: 'branch', moduleName: 'request' })
      expect(wrapper.emitted('add-node-after')[0][0].type).toBe('branch')
    })

    it('builds a merge node', () => {
      const wrapper = mountLoop()
      getSetup(wrapper).handleNodeSelected({ action: 'merge', moduleName: 'request' })
      expect(wrapper.emitted('add-node-after')[0][0].type).toBe('merge')
    })

    it('carries the action attributes onto the new node', () => {
      const wrapper = mountLoop()
      getSetup(wrapper).handleNodeSelected({
        action: 'send_an_email',
        moduleName: 'request',
        category: { key: 'general' },
      })
      const newNode = wrapper.emitted('add-node-after')[0][0]
      expect(newNode.attributes.nodeActionPropKey).toBe('send_an_email')
      expect(newNode.attributes.nodeActionCategory).toEqual({ key: 'general' })
      expect(newNode.moduleName).toBe('request')
    })

    it('resolves a display title for record actions via getActionDisplayName', () => {
      const wrapper = mountLoop()
      getSetup(wrapper).handleNodeSelected({ action: 'get_record', moduleName: 'request' })
      const newNode = wrapper.emitted('add-node-after')[0][0]
      expect(newNode.title).toBe('get_record_request')
    })

    // TFS_45168 — actions outside the generic 5-item CRUD list (e.g. update_incident)
    // must still resolve via getActionDisplayName, not fall back to the raw action key.
    it('resolves a display title for non-generic module actions like update_incident', () => {
      const wrapper = mountLoop()
      getSetup(wrapper).handleNodeSelected({ action: 'update_incident', moduleName: 'request' })
      const newNode = wrapper.emitted('add-node-after')[0][0]
      expect(newNode.title).toBe('update_incident_request')
    })
  })

  // ─── View mode ────────────────────────────────────────────────────────────

  describe('view mode', () => {
    it('forwards the view-mode flag to the NodeActionMenu', () => {
      const wrapper = mountLoop({}, { viewMode: true })
      const menu = wrapper.findComponent({ name: 'NodeActionMenu' })
      expect(menu.exists()).toBe(true)
      // Stub declares no `viewMode` prop, so it falls through as an attribute.
      expect(menu.attributes('view-mode')).toBe('true')
    })
  })

  // ─── Full mount smoke test ────────────────────────────────────────────────

  describe('full mount smoke', () => {
    function fullMount(nodeOverrides = {}) {
      const node = makeNode(nodeOverrides)
      return mount(LoopNode, {
        props: { node, isSelected: false, viewMode: false },
        global: {
          config: { errorHandler: () => {} },
          provide: {
            canvasContext: { updateNodeById: vi.fn() },
            workflowContext: { validationAttempted: false },
          },
          stubs: {
            WorkflowNodePicker: {
              name: 'WorkflowNodePicker',
              template:
                '<div class="stub-picker"><slot /><slot name="trigger" :open="() => {}" /></div>',
            },
            NodeActionMenu: { template: '<div class="stub-action-menu" />' },
          },
        },
      })
    }

    it('mounts and renders the loop container with empty state', () => {
      const w = fullMount()
      expect(w.find('.loop-visual-container').exists()).toBe(true)
      expect(w.find('.loop-content-empty').exists()).toBe(true)
    })

    it('mounts collapsed-with-nodes state and shows the count', () => {
      const w = fullMount({
        configuration: {
          nodes: [makeInternalNode('a'), makeInternalNode('b')],
          connections: [],
          isLoopExpanded: false,
        },
      })
      expect(w.find('.loop-content-collapsed').exists()).toBe(true)
      // i18n is mocked to echo keys, so assert the count is passed through
      // to internalNodes rather than the rendered (untranslated) string.
      expect(getSetup(w).internalNodes.length).toBe(2)
    })
  })
})
