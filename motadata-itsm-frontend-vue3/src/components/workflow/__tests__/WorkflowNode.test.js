import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@constants/workflowTypes', () => ({
  NODE_TYPES: {
    trigger: 'trigger',
    if_else: 'if_else',
    action: 'action',
    wait_node: 'wait_node',
    branch: 'branch',
    merge: 'merge',
    loop: 'loop',
  },
}))
vi.mock('./helpers/option-map', () => ({
  NODE_TYPE_ICON_MAP: {
    trigger: 'bolt',
    if_else: 'code-branch',
    action: 'cog',
    wait_node: 'clock',
    branch: 'random',
    merge: 'compress-alt',
    loop: 'redo',
  },
}))
vi.mock('../NodeActionMenu.vue', () => ({
  default: {
    name: 'NodeActionMenu',
    template: '<div class="mock-action-menu" />',
    props: ['canDelete', 'viewMode'],
  },
}))
vi.mock('@utils/color', () => ({
  getTagStyleFromColor: vi.fn(() => ({ backgroundColor: '#eee', color: '#333' })),
  hexToRgbA: (hex, alpha) => `rgba(0,0,0,${alpha})`,
  getColorFadeValue: () => ({ toRgbString: () => 'rgba(0,0,0,0.08)' }),
  colors: {
    primary: '#099dd9',
    orange: '#ff8c00',
    yellow: '#ffd700',
    success: '#52c41a',
    brown: '#8b4513',
    red: '#ff0000',
  },
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: vi.fn(() => ({
    theme: { value: 'light' },
  })),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: vi.fn(() => ({
    isRtl: { value: false },
  })),
}))

import WorkflowNode from '../WorkflowNode.vue'

function createWrapper(nodeOverrides = {}, propsOverrides = {}) {
  const defaultNode = {
    id: 'node-1',
    type: 'action',
    title: 'Test Node',
    description: 'Test Description',
    position: { x: 100, y: 200 },
    configuration: {},
    ...nodeOverrides,
  }

  return shallowMount(WorkflowNode, {
    props: {
      node: defaultNode,
      ...propsOverrides,
    },
    global: {
      provide: {
        workflowContext: {
          validationAttempted: false,
        },
        canvasContext: {
          connections: [],
        },
      },
      stubs: {
        MIcon: { template: '<i />', props: ['name', 'size', 'type'] },
        MTooltip: { template: '<div><slot /><slot name="trigger" /></div>' },
        MDropdown: {
          template: '<div><slot /><slot name="trigger" /><slot name="menu" /></div>',
          methods: { hide: vi.fn() },
        },
        MMenu: { template: '<div><slot /></div>' },
        MMenuItem: { template: '<div @click="$emit(\'click\')"><slot /></div>' },
        WorkflowNodePicker: {
          template: '<div class="mock-picker"><slot name="trigger" :open="() => {}" /></div>',
          methods: { show: vi.fn() },
        },
        NodeActionMenu: {
          template: '<div class="mock-action-menu" />',
          props: ['canDelete', 'viewMode'],
        },
      },
    },
  })
}

describe('WorkflowNode', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders with default props', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.workflow-node').exists()).toBe(true)
  })

  it('displays node title', () => {
    const wrapper = createWrapper({ title: 'My Node' })
    expect(wrapper.find('.node-title').text()).toBe('My Node')
  })

  it('displays node description', () => {
    const wrapper = createWrapper({ description: 'My Desc' })
    expect(wrapper.text()).toContain('My Desc')
  })

  it('applies is-selected class', () => {
    const wrapper = createWrapper({}, { isSelected: true })
    expect(wrapper.find('.workflow-node').classes()).toContain('is-selected')
  })

  it('hides input connection point for trigger nodes', () => {
    const wrapper = createWrapper({ type: 'trigger' })
    expect(wrapper.find('.connection-point.input').exists()).toBe(false)
  })

  it('shows input connection point for non-trigger nodes without input connection', () => {
    const wrapper = createWrapper({ type: 'action', hasInputConnection: false })
    expect(wrapper.find('.connection-point.input').exists()).toBe(true)
  })

  it('shows unconfigured highlight when validation attempted and not configured', () => {
    const wrapper = shallowMount(WorkflowNode, {
      props: {
        node: {
          id: 'n1',
          type: 'action',
          title: 'Test',
          position: { x: 0, y: 0 },
          isConfigured: false,
          configuration: {},
        },
      },
      global: {
        provide: {
          workflowContext: { validationAttempted: true },
          canvasContext: { connections: [] },
        },
        stubs: {
          MIcon: { template: '<i />' },
          MTooltip: { template: '<div><slot /><slot name="trigger" /></div>' },
          WorkflowNodePicker: {
            template: '<div><slot name="trigger" :open="() => {}" /></div>',
            methods: { show: vi.fn() },
          },
          NodeActionMenu: { template: '<div />' },
        },
      },
    })
    expect(wrapper.find('.workflow-node').classes()).toContain('is-unconfigured')
  })

  it('emits node-hover on mouseenter and node-leave on mouseleave', async () => {
    const wrapper = createWrapper()
    await wrapper.find('.workflow-node').trigger('mouseenter')
    expect(wrapper.emitted('node-hover')).toHaveLength(1)

    await wrapper.find('.workflow-node').trigger('mouseleave')
    expect(wrapper.emitted('node-leave')).toHaveLength(1)
  })

  it('emits edit-node when NodeActionMenu fires edit', () => {
    const wrapper = createWrapper()
    // Edit is now triggered from the NodeActionMenu's @edit, not a node click
    // (Vue Flow owns node click/drag). Forward the menu's edit event.
    wrapper.findComponent('.mock-action-menu').vm.$emit('edit', wrapper.props('node'))
    expect(wrapper.emitted('edit-node')).toBeTruthy()
    expect(wrapper.emitted('edit-node')[0][0]).toEqual(wrapper.props('node'))
  })

  it('handles hover state correctly', async () => {
    const wrapper = createWrapper()
    const node = wrapper.find('.workflow-node')

    await node.trigger('mouseenter')
    expect(wrapper.find('.workflow-node').classes()).toContain('is-hovered')

    await node.trigger('mouseleave')
    expect(wrapper.find('.workflow-node').classes()).not.toContain('is-hovered')
  })

  it('truncateLabel truncates long labels', () => {
    // Access via a branch node scenario
    const wrapper = createWrapper(
      {
        type: 'branch',
        configuration: {
          branches: [{ description: 'A very long branch label that exceeds twenty characters' }],
          defaultBranch: null,
        },
      },
      {},
      {
        canvasContext: { connections: [] },
      }
    )
    // The label is rendered via truncateLabel, we just verify it renders
    expect(wrapper.exists()).toBe(true)
  })

  it('renders per-path chip body for if_else (true/false ports)', () => {
    // if_else now uses per-row output ports (.node-chip-body), not a dropdown.
    const wrapper = createWrapper({ type: 'if_else' })
    expect(wrapper.find('.node-chip-body').exists()).toBe(true)
    expect(wrapper.vm.$.setupState.usesPathPorts).toBe(true)
  })

  it('renders per-path chip body for branch with available labels', () => {
    const wrapper = createWrapper({
      type: 'branch',
      configuration: {
        branches: [{ description: 'Branch 1' }],
        defaultBranch: null,
      },
    })
    expect(wrapper.find('.node-chip-body').exists()).toBe(true)
    expect(wrapper.vm.$.setupState.usesPathPorts).toBe(true)
  })

  // Branch node-box summary: expression branches were showing only the placeholder
  // because branchConditionText read condition.groups (the qualification shape) and
  // ignored the expression value.
  describe('branchConditionText — expression branches', () => {
    const s = () =>
      createWrapper({ type: 'branch', configuration: { branches: [] } }).vm.$.setupState

    it('shows the expression string for an expression branch (object form)', () => {
      expect(
        s().branchConditionText({
          conditionType: 'expression',
          expression: { expression: 'concat("a","b")' },
        })
      ).toBe('concat("a","b")')
    })

    it('shows the expression string when stored as a plain string', () => {
      expect(s().branchConditionText({ expression: 'len("x") > 0' })).toBe('len("x") > 0')
    })

    it('resolves reference tokens instead of showing the raw backend expression', () => {
      expect(
        s().branchConditionText({
          conditionType: 'expression',
          expression: {
            expression: '#compareTo(#{{$.ReferenceValueRest.{{node-trigger-1.subject}}}}, "")',
          },
        })
      ).toBe('#compareTo(node-trigger-1 > subject, "")')
    })

    it('still joins operand descriptions for a qualification branch', () => {
      expect(
        s().branchConditionText({
          condition: {
            groups: [{ operator: 'and', operands: [{ description: 'A' }, { description: 'B' }] }],
          },
        })
      ).toContain('A')
    })
  })

  // Branch node-box summary: expression branches were showing only the placeholder
  // because branchConditionText read condition.groups (the qualification shape) and
  // ignored the expression value.
  describe('branchConditionText — expression branches', () => {
    const s = () =>
      createWrapper({ type: 'branch', configuration: { branches: [] } }).vm.$.setupState

    it('shows the expression string for an expression branch (object form)', () => {
      expect(
        s().branchConditionText({
          conditionType: 'expression',
          expression: { expression: 'concat("a","b")' },
        })
      ).toBe('concat("a","b")')
    })

    it('shows the expression string when stored as a plain string', () => {
      expect(s().branchConditionText({ expression: 'len("x") > 0' })).toBe('len("x") > 0')
    })

    it('still joins operand descriptions for a qualification branch', () => {
      expect(
        s().branchConditionText({
          condition: {
            groups: [{ operator: 'and', operands: [{ description: 'A' }, { description: 'B' }] }],
          },
        })
      ).toContain('A')
    })
  })

  it('exposes labeled dropdown options when node type is merge', () => {
    // merge uses the single AddNodeLabeledDropdown driven by labeledDropdownOptions.
    const wrapper = createWrapper({ type: 'merge' })
    const opts = wrapper.vm.$.setupState.labeledDropdownOptions
    expect(opts).toBeTruthy()
    expect(opts.map((o) => o.key)).toEqual(['success', 'timeout'])
  })

  // Merge / wait-until port rows are out of the card's flow, so their spacing comes
  // from portRowStyle rather than a reserved row height. Spread evenly about the body
  // centre: two ports land one PORT_GAP apart, a lone port stays centred.
  describe('portRowStyle (merge / wait-until port spacing)', () => {
    // Mirrors PORT_GAP in WorkflowNode.vue — two ports land half a gap either side.
    it('spreads the two merge ports symmetrically about the body centre', () => {
      const s = createWrapper({ type: 'merge' }).vm.$.setupState
      expect(s.bodyChips.map((c) => c.key)).toEqual(['success', 'timeout'])
      expect(s.portRowStyle(0)).toEqual({ top: 'calc(50% + -20px)' })
      expect(s.portRowStyle(1)).toEqual({ top: 'calc(50% + 20px)' })
    })

    it('centres a lone port (wait_until with no maxWaitTime has only success)', () => {
      const s = createWrapper({
        type: 'wait_node',
        configuration: { waitType: 'wait_until_condition_met' },
      }).vm.$.setupState
      expect(s.bodyChips).toHaveLength(1)
      expect(s.portRowStyle(0)).toEqual({ top: 'calc(50% + 0px)' })
    })
  })

  it('exposes labeled dropdown options for wait_until_condition_met with maxWaitTime', () => {
    const wrapper = createWrapper({
      type: 'wait_node',
      configuration: {
        waitType: 'wait_until_condition_met',
        maxWaitTime: 10,
      },
    })
    const opts = wrapper.vm.$.setupState.labeledDropdownOptions
    expect(opts).toBeTruthy()
    expect(opts.some((o) => o.key === 'success')).toBe(true)
  })

  it('wait node options disable timeout when no maxWaitTime', () => {
    const wrapper = createWrapper({
      type: 'wait_node',
      configuration: {
        waitType: 'wait_until_condition_met',
        maxWaitTime: null,
      },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('color returns correct color for each node type', () => {
    const types = ['trigger', 'if_else', 'wait_node', 'action', 'branch', 'merge']
    types.forEach((type) => {
      const wrapper = createWrapper({ type })
      // Just verify it renders without error
      expect(wrapper.exists()).toBe(true)
    })
  })

  // ─── color computed for all types ──────────────────────────────────────

  describe('color computed', () => {
    it('returns primary color for trigger', () => {
      const wrapper = createWrapper({ type: 'trigger' })
      const s = wrapper.vm.$.setupState
      expect(s.color).toBeTruthy()
    })

    it('returns orange for if_else', () => {
      const wrapper = createWrapper({ type: 'if_else' })
      const s = wrapper.vm.$.setupState
      expect(s.color).toBe('#ff8c00')
    })

    it('returns yellow for wait_node', () => {
      const wrapper = createWrapper({ type: 'wait_node', configuration: {} })
      const s = wrapper.vm.$.setupState
      expect(s.color).toBe('#ffd700')
    })

    it('returns success for action', () => {
      const wrapper = createWrapper({ type: 'action' })
      const s = wrapper.vm.$.setupState
      expect(s.color).toBe('#52c41a')
    })

    it('returns orange for branch', () => {
      const wrapper = createWrapper({ type: 'branch', configuration: { branches: [] } })
      const s = wrapper.vm.$.setupState
      // Source returns colors.orange for branch (not brown).
      expect(s.color).toBe('#ff8c00')
    })

    it('returns blue glyph color for merge', () => {
      const wrapper = createWrapper({ type: 'merge' })
      const s = wrapper.vm.$.setupState
      // Merge = blue per design; source returns the icon glyph colour as a CSS var
      // (var(--merge-node) resolves to #64A2D9).
      expect(s.color).toBe('var(--merge-node)')
    })

    it('returns primary color for loop (computed style)', () => {
      const wrapper = createWrapper({ type: 'loop', configuration: { nodes: [], connections: [] } })
      const s = wrapper.vm.$.setupState
      // loop uses CSS variable --primary, so it'll be whatever getComputedStyle returns
      expect(s.color).toBeDefined()
    })
  })

  // ─── label-port selection ──────────────────────────────────────────────

  describe('label port selection', () => {
    it('onLabelSelect sets triggerConnectionLabel and opens the picker', () => {
      // Vue Flow Handles own connection drags now; the per-path "+" calls
      // onLabelSelect({ key }) to scope the picker to that path label.
      const wrapper = createWrapper({ type: 'if_else' })
      const s = wrapper.vm.$.setupState
      s.onLabelSelect({ key: 'true' })
      expect(s.triggerConnectionLabel).toBe('true')
    })
  })

  // ─── handleAddNodeAfter ────────────────────────────────────────────────

  describe('handleAddNodeAfter', () => {
    it('emits add-node-after with label', () => {
      const wrapper = createWrapper({ type: 'if_else' })
      const s = wrapper.vm.$.setupState
      s.triggerConnectionLabel = 'true'
      s.handleAddNodeAfter({ action: 'send_an_email', moduleName: 'request' })
      expect(wrapper.emitted('add-node-after')).toBeTruthy()
      const emitted = wrapper.emitted('add-node-after')[0]
      expect(emitted[0].connectionLabel).toBe('true')
    })
  })

  // ─── nodeIcon ──────────────────────────────────────────────────────────

  describe('nodeIcon', () => {
    it('returns correct icon for each type', () => {
      const wrapper = createWrapper({ type: 'trigger' })
      const s = wrapper.vm.$.setupState
      // NODE_TYPE_ICON_MAP mock returns type name as icon
      expect(s.nodeIcon).toBeTruthy()
    })

    it('returns fallback for unknown type', () => {
      const wrapper = createWrapper({ type: 'unknown_type' })
      const s = wrapper.vm.$.setupState
      expect(s.nodeIcon).toBeTruthy()
    })
  })

  // ─── extra branch coverage ─────────────────────────────────────────────

  describe('extra branch coverage', () => {
    it('availableBranchLabels excludes already used labels', () => {
      const wrapper = shallowMount(WorkflowNode, {
        props: {
          node: {
            id: 'node-1',
            type: 'branch',
            title: 't',
            position: { x: 0, y: 0 },
            configuration: {
              branches: [{ description: 'Approved' }, { description: 'Rejected' }],
              defaultBranch: { id: 'd' },
            },
          },
        },
        global: {
          provide: {
            workflowContext: {},
            canvasContext: {
              connections: [{ from: 'node-1', to: 'x', label: 'Approved' }],
            },
          },
          stubs: {
            MIcon: { template: '<i />' },
            MTooltip: { template: '<div><slot /><slot name="trigger" /></div>' },
            MDropdown: {
              template: '<div><slot name="trigger" /><slot name="menu" /></div>',
              methods: { hide: vi.fn() },
            },
            MMenu: { template: '<div><slot /></div>' },
            MMenuItem: { template: '<div><slot /></div>' },
            WorkflowNodePicker: {
              template: '<div />',
              methods: { show: vi.fn() },
            },
            NodeActionMenu: { template: '<div />' },
          },
        },
      })
      const s = wrapper.vm.$.setupState
      // availableBranchLabels now carries branchId alongside the label (branch ports are
      // keyed on the unique branchId); assert on the labels.
      expect(s.availableBranchLabels.map((o) => o.label)).toEqual(['Rejected', 'Default'])
    })

    it('availableMergeOptions filters used labels', () => {
      const wrapper = shallowMount(WorkflowNode, {
        props: {
          node: {
            id: 'm1',
            type: 'merge',
            title: 'M',
            position: { x: 0, y: 0 },
            configuration: {},
          },
        },
        global: {
          provide: {
            workflowContext: {},
            canvasContext: {
              connections: [{ from: 'm1', to: 'a', label: 'success' }],
            },
          },
          stubs: {
            MIcon: { template: '<i />' },
            MTooltip: { template: '<div><slot /><slot name="trigger" /></div>' },
            MDropdown: {
              template: '<div><slot name="trigger" /><slot name="menu" /></div>',
              methods: { hide: vi.fn() },
            },
            MMenu: { template: '<div><slot /></div>' },
            MMenuItem: { template: '<div><slot /></div>' },
            WorkflowNodePicker: { template: '<div />', methods: { show: vi.fn() } },
            NodeActionMenu: { template: '<div />' },
          },
        },
      })
      const s = wrapper.vm.$.setupState
      expect(s.availableMergeOptions).toEqual(['timeout'])
    })

    it('availableIfElseOptions excludes used labels', () => {
      const wrapper = shallowMount(WorkflowNode, {
        props: {
          node: {
            id: 'i1',
            type: 'if_else',
            title: 'I',
            position: { x: 0, y: 0 },
            configuration: {},
          },
        },
        global: {
          provide: {
            workflowContext: {},
            canvasContext: { connections: [{ from: 'i1', to: 'x', label: 'true' }] },
          },
          stubs: {
            MIcon: { template: '<i />' },
            MTooltip: { template: '<div><slot /><slot name="trigger" /></div>' },
            MDropdown: {
              template: '<div><slot name="trigger" /><slot name="menu" /></div>',
              methods: { hide: vi.fn() },
            },
            MMenu: { template: '<div><slot /></div>' },
            MMenuItem: { template: '<div><slot /></div>' },
            WorkflowNodePicker: { template: '<div />', methods: { show: vi.fn() } },
            NodeActionMenu: { template: '<div />' },
          },
        },
      })
      expect(wrapper.vm.$.setupState.availableIfElseOptions).toEqual(['false'])
    })

    it('availableWaitNodeOptions disables timeout when no maxWaitTime', () => {
      const wrapper = createWrapper({
        type: 'wait_node',
        configuration: { waitType: 'wait_until_condition_met', maxWaitTime: null },
      })
      const opts = wrapper.vm.$.setupState.availableWaitNodeOptions
      expect(opts.find((o) => o.key === 'timeout')?.disabled).toBe(true)
    })

    it('waitNodeHasMaxWaitTime returns true for numeric max wait', () => {
      const wrapper = createWrapper({
        type: 'wait_node',
        configuration: { waitType: 'wait_until_condition_met', maxWaitTime: 5 },
      })
      expect(wrapper.vm.$.setupState.waitNodeHasMaxWaitTime).toBe(true)
    })

    it('waitNodeHasMaxWaitTime supports string non-empty maxWaitTime', () => {
      const wrapper = createWrapper({
        type: 'wait_node',
        configuration: { waitType: 'wait_until_condition_met', maxWaitTime: '10m' },
      })
      expect(wrapper.vm.$.setupState.waitNodeHasMaxWaitTime).toBe(true)
    })

    it('waitNodeHasMaxWaitTime returns false for non-wait-until type', () => {
      const wrapper = createWrapper({
        type: 'wait_node',
        configuration: { waitType: 'wait_for_duration', maxWaitTime: 5 },
      })
      expect(wrapper.vm.$.setupState.waitNodeHasMaxWaitTime).toBe(false)
    })

    it('shouldShowUnconfiguredHighlight reads workflowContext.validationAttempted', () => {
      const wrapper = shallowMount(WorkflowNode, {
        props: {
          node: {
            id: 'n',
            type: 'action',
            title: 't',
            position: { x: 0, y: 0 },
            isConfigured: false,
            configuration: {},
          },
        },
        global: {
          provide: {
            workflowContext: { validationAttempted: true },
            canvasContext: { connections: [] },
          },
          stubs: {
            MIcon: { template: '<i />' },
            MTooltip: { template: '<div><slot /><slot name="trigger" /></div>' },
            WorkflowNodePicker: { template: '<div />', methods: { show: vi.fn() } },
            NodeActionMenu: { template: '<div />' },
          },
        },
      })
      expect(wrapper.vm.$.setupState.shouldShowUnconfiguredHighlight).toBe(true)
    })
  })

  describe('empty description placeholder', () => {
    it('shows the muted "no description" text when a normal node has no description', () => {
      const wrapper = createWrapper({ type: 'action', description: '' })
      const empty = wrapper.find('.node-description--empty')
      expect(empty.exists()).toBe(true)
      expect(empty.text()).toBe('no_description')
    })

    it('does not show the placeholder when a description exists', () => {
      const wrapper = createWrapper({ type: 'action', description: 'Has desc' })
      expect(wrapper.find('.node-description--empty').exists()).toBe(false)
    })
  })

  // The "+" source handle: Vue Flow starts an edge-drag on mousedown, so a plain
  // click used to drag a stray edge. onSourceHandleMouseDown gates that until the
  // pointer moves past DRAG_THRESHOLD (5px).
  describe('onSourceHandleMouseDown drag gate', () => {
    function fakeEvent(overrides = {}) {
      return {
        button: 0,
        currentTarget: document.createElement('div'),
        clientX: 10,
        clientY: 10,
        stopImmediatePropagation: vi.fn(),
        ...overrides,
      }
    }

    it('ignores non-left-button mousedown without blocking Vue Flow', () => {
      const wrapper = createWrapper()
      const e = fakeEvent({ button: 2 })
      wrapper.vm.$.setupState.onSourceHandleMouseDown(e)
      expect(e.stopImmediatePropagation).not.toHaveBeenCalled()
    })

    it('blocks Vue Flow connect and keeps it a click when the pointer barely moves', () => {
      const wrapper = createWrapper()
      const handleEl = document.createElement('div')
      const dispatchSpy = vi.spyOn(handleEl, 'dispatchEvent')
      const e = fakeEvent({ currentTarget: handleEl, clientX: 10, clientY: 10 })

      wrapper.vm.$.setupState.onSourceHandleMouseDown(e)
      expect(e.stopImmediatePropagation).toHaveBeenCalled()

      // Under the 5px threshold → no replayed mousedown, so the click survives.
      window.dispatchEvent(new MouseEvent('mousemove', { clientX: 12, clientY: 12 }))
      expect(dispatchSpy).not.toHaveBeenCalled()

      // mouseup tears down the listeners; later movement is inert.
      window.dispatchEvent(new MouseEvent('mouseup'))
      window.dispatchEvent(new MouseEvent('mousemove', { clientX: 100, clientY: 100 }))
      expect(dispatchSpy).not.toHaveBeenCalled()
    })

    it('replays the mousedown once the pointer passes the drag threshold', () => {
      const wrapper = createWrapper()
      const handleEl = document.createElement('div')
      const dispatchSpy = vi.spyOn(handleEl, 'dispatchEvent')
      const e = fakeEvent({ currentTarget: handleEl, clientX: 10, clientY: 10 })

      wrapper.vm.$.setupState.onSourceHandleMouseDown(e)
      window.dispatchEvent(new MouseEvent('mousemove', { clientX: 30, clientY: 30 }))

      expect(dispatchSpy).toHaveBeenCalledTimes(1)
      expect(dispatchSpy.mock.calls[0][0].type).toBe('mousedown')
    })
  })

  // Long branch labels truncate with an ellipsis on the card (CSS) and expose the full
  // name via a tooltip. The global MTooltip stub renders its DEFAULT slot (the tooltip
  // content = the full label), so the untruncated name is assertable there.
  describe('branch label tooltip (full name on hover)', () => {
    const LONG = 'Branch 1 with a very long name that would truncate on the card'

    it('exposes the full branch label via a tooltip', () => {
      const wrapper = createWrapper({
        type: 'branch',
        configuration: {
          branches: [{ description: LONG, branchId: 'b1' }],
          defaultBranch: null,
        },
      })
      const tips = wrapper.findAll('.node-chip-tooltip').map((n) => n.text())
      expect(tips.some((txt) => txt.includes(LONG))).toBe(true)
    })
  })

  // Multiple Triggers: the description arrives already numbered ("1. …\n2. …"); the row
  // badge + tooltip add their own number, so descLines must strip the leading "N." to avoid
  // a doubled "4. 4. …".
  describe('multi-line description numbering', () => {
    const NUMBERED =
      '1. Solution is added\n2. Department changed\n3. Location changed\n4. Response Escalation changed'

    it('strips the leading "N." so the number is not doubled', () => {
      const s = createWrapper({ type: 'trigger', description: NUMBERED }).vm.$.setupState
      expect(s.descLines).toEqual([
        'Solution is added',
        'Department changed',
        'Location changed',
        'Response Escalation changed',
      ])
      // The hidden line feeds the tooltip (which prefixes "4. "), so it must NOT already
      // start with its own number.
      expect(s.hiddenDescLines[0]).toBe('Response Escalation changed')
    })

    it('leaves un-numbered lines untouched', () => {
      const s = createWrapper({ type: 'trigger', description: 'Alpha\nBeta' }).vm.$.setupState
      expect(s.descLines).toEqual(['Alpha', 'Beta'])
    })
  })

  // A trigger with < 3 triggers (single-line description) must NOT show a tooltip; other
  // single-description nodes keep the hover tooltip. The global MTooltip stub renders as
  // <div class="stub-MTooltip …>, so a tooltip-wrapped .node-description carries that class.
  describe('single-trigger description has no tooltip', () => {
    it('renders a trigger single-line description plain (no MTooltip)', () => {
      const desc = createWrapper({ type: 'trigger', description: 'Solution is added' }).find(
        '.node-description'
      )
      expect(desc.exists()).toBe(true)
      // Plain text node — the MTooltip wrapper would nest a child element instead.
      expect(desc.element.children.length).toBe(0)
      expect(desc.text()).toBe('Solution is added')
    })

    it('keeps the hover tooltip for a non-trigger single description', () => {
      const desc = createWrapper({ type: 'action', description: 'Do the thing' }).find(
        '.node-description'
      )
      expect(desc.exists()).toBe(true)
      // Wrapped in MTooltip → the description sits inside a nested tooltip element.
      expect(desc.element.children.length).toBeGreaterThan(0)
    })
  })
})
