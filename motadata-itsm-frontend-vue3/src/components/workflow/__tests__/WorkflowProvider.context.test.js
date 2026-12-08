/**
 * Test type: Contract (provider -> canvasContext)
 *
 * 72 files inject canvasContext, so its key set IS the module's internal API.
 * The assembly was regenerated from maps in 6aeb93e; this pins the contract so
 * a dropped or renamed key fails loudly instead of surfacing as an undefined
 * call deep in one drawer. EXPECTED_KEYS was lifted from the commit BEFORE
 * that refactor, so it cannot merely agree with the new code.
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, inject, h } from 'vue'
import WorkflowProvider from '../WorkflowProvider.vue'

vi.mock('@modules/advanced-workflow/advanced-workflow-api', () => ({
  getSupportedActionsDataApi: vi.fn(() => Promise.resolve([])),
  getSupportValueReferenceDataApi: vi.fn(() => Promise.resolve({})),
}))

const EXPECTED_KEYS = [
  'actionNodeSupportedActions',
  'activeConnection',
  'allConnections',
  'allNodes',
  'applyNodeConfig',
  'applySmartLayoutOnCurrent',
  'cancelActiveConnection',
  'cancelLabelSelection',
  'canvasEl',
  'canvasHeight',
  'canvasPosition',
  'canvasWidth',
  'cleanupDanglingExecutionReferences',
  'clearReferenceCache',
  'clearSelection',
  'connections',
  'currentHistoryIndex',
  'customFieldsFetchedFor',
  'deleteNode',
  'deleteSelectedNode',
  'enableChangeTracking',
  'ensurePickerData',
  'ensurePickerDataForActions',
  'executionNodeIdentifierOptions',
  'fetchReferenceData',
  'finalizeLabelSelection',
  'findNodeById',
  'findNodeByIdentifier',
  'flowDetailsOpen',
  'flushConnectionRejection',
  'getAllConnections',
  'getAllNodes',
  'getNestedConnectionsByParentId',
  'getNestedNodesByParentId',
  'getNodeHierarchyPath',
  'getNodeNestingLevel',
  'handleAddInnerLoopNode',
  'handleAddInnerLoopNodeAfter',
  'handleAddNodeAt',
  'handleCanvasPositionUpdate',
  'handleConnectionEnd',
  'handleConnectionHover',
  'handleConnectionLeave',
  'handleDrop',
  'handleKeyDown',
  'handleKeyUp',
  'handleLoopResize',
  'handleNodeDrag',
  'handleNodeDragEnd',
  'handleNodeHover',
  'handleNodeLeave',
  'handleNodeSelect',
  'handleRedo',
  'handleResetZoom',
  'handleUndo',
  'handleZoomIn',
  'handleZoomOut',
  'hasNodeBeenSaved',
  'hasWorkflowChanged',
  'history',
  'hoveredConnection',
  'hoveredNode',
  'initialConfigurationFor',
  'insertNodeOnConnection',
  'isEditMode',
  'isNodeNested',
  'isValidConnection',
  'mergeDynamicModels',
  'nodeSize',
  'nodes',
  'onEdgesChange',
  'onNodesChange',
  'pendingLabelSelection',
  'pickerOpen',
  'referenceDataCache',
  'registerResetCanvasDragCallback',
  'relayoutForSizeChange',
  'relayoutOnLoadWithMeasuredSizes',
  'removeConnection',
  'resetChangeFlags',
  'saveToHistory',
  'selectedNode',
  'setActionNodeSupportedActions',
  'setCanvasEl',
  'setMeasureFn',
  'setPendingSourceHandle',
  'setSelectedNode',
  'setSupportData',
  'setSupportNodeActionData',
  'setViewMode',
  'setWorkflow',
  'setZoom',
  'stateVersion',
  'supportData',
  'supportNodeActionData',
  'supportValueReferenceData',
  'updateCanvasSize',
  'updateNode',
  'updateNodeById',
  'validateAllNodesConfigured',
  'validateConnection',
  'viewMode',
  'vueFlowEdges',
  'vueFlowNodes',
  'workflowData',
  'zoom',
]

function captureContext() {
  let ctx
  const Probe = defineComponent({
    setup() {
      ctx = inject('canvasContext')
      return () => h('div')
    },
  })
  mount(WorkflowProvider, { slots: { default: () => h(Probe) } })
  return ctx
}

describe('canvasContext contract', () => {
  it('exposes every key consumers depend on', () => {
    const ctx = captureContext()
    const missing = EXPECTED_KEYS.filter((k) => !(k in ctx))
    expect(missing).toEqual([])
  })

  it('adds nothing undocumented', () => {
    const ctx = captureContext()
    const extra = Object.keys(ctx).filter((k) => !EXPECTED_KEYS.includes(k))
    expect(extra).toEqual([])
  })

  it('unwraps refs through the read getters instead of handing back the ref', () => {
    const ctx = captureContext()
    expect(ctx.viewMode).toBe(false)
    expect(ctx.zoom).toBe(1)
    expect(Array.isArray(ctx.nodes)).toBe(true)
    expect(Array.isArray(ctx.allNodes)).toBe(true)
  })

  it('keeps the || fallbacks that consumers rely on', () => {
    const ctx = captureContext()
    // these read `x.value || {}` / `|| []` -- never undefined, so consumers can
    // index straight into them
    expect(ctx.supportData).toEqual({})
    expect(ctx.supportNodeActionData).toEqual([])
    expect(ctx.actionNodeSupportedActions).toEqual({})
    expect(ctx.referenceDataCache).toEqual({})
  })

  it('exposes workflowData as the raw reactive object, not a ref value', () => {
    const ctx = captureContext()
    expect(ctx.workflowData).toHaveProperty('nodes')
    expect(ctx.workflowData).toHaveProperty('connections')
  })

  it('keeps pickerOpen and flowDetailsOpen as refs, which the builder mutates', () => {
    const ctx = captureContext()
    expect(ctx.pickerOpen).toHaveProperty('value')
    expect(ctx.flowDetailsOpen).toHaveProperty('value')
  })
})
