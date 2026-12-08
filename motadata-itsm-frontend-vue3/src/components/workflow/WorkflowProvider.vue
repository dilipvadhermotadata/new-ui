<script setup>
// Global (non-scoped) workflow utility classes — imported once here at the feature
// root so they load with the workflow module and are available to teleported
// popovers. Importing via <style src> in each component triggered a plugin-vue
// shared-external-style crash ("Cannot read properties of undefined (reading 'scoped')").
import './new-ui/wf-utilities.less'
import { ref, computed, reactive, nextTick, provide, onBeforeUnmount } from 'vue'
import {
  NODE_TYPES,
  NODE_TYPES_DEFAULT_CONFIGURATION,
  IF_ELSE_OPTIONS,
  MERGE_OPTIONS,
} from '@constants/workflowTypes'
import { getActionDisplayName } from '@data/advanced-workflow'
import {
  getSupportedActionsDataApi,
  getSupportValueReferenceDataApi,
} from '@modules/advanced-workflow/advanced-workflow-api'
import { useI18n } from '@/composables/useI18n'
import { useNotifications } from '@/composables/useNotifications'
import { useWorkflowPickerDataLoader } from './composables/useWorkflowPickerDataLoader'
import * as layoutHelpers from './helpers/layout'
import * as apiGraph from './helpers/api-graph'

const {
  makeSizeOf,
  layoutGraph,
  boundsOf,
  enforceLabeledOrder,
  areasOverlap,
  collapseAllLoops,
  calculateLoopNodeHeight,
} = layoutHelpers
import { flattenNodes, flattenEdges } from './helpers/flatten'
import {
  availableLabelOptions,
  checkConnection,
  hasValidMaxWaitTime,
  isWaitNodeWithBranches,
  validateBranch,
  validateIfElse,
  validateWaitNode,
  wouldCreateCycle,
} from './helpers/connection-rules'
import CloneDeep from 'lodash/cloneDeep'

defineOptions({ name: 'WorkflowProvider' })

const { __tc, __t } = useI18n()

const { errorNotification } = useNotifications()
const { ensurePickerData, ensurePickerDataForActions } = useWorkflowPickerDataLoader()

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------
const workflow = reactive({
  nodes: [],
  connections: [],
})

const selectedNode = ref({})
const zoom = ref(1)
const history = ref([])
const currentHistoryIndex = ref(-1)
const activeConnection = ref(null)
const canvasPosition = ref({ x: 0, y: 0 })
const canvasWidth = ref(50000)
const canvasHeight = ref(50000)
const hoveredNode = ref(null)
const hoveredConnection = ref(null)
const canvasEl = ref(null)

// Real node-size resolver for all positioning math. The builder injects a
// `measure(id)` accessor (Vue Flow's measured dimensions) via setMeasureFn;
// until then we fall back to per-type estimates. See helpers/layout.js.
const measureFn = ref(null)
// True once we auto-generate positions from estimates on load; consumed by the
// builder's one-shot measured relayout after Vue Flow reports real dimensions.
const wasAutoLaidOut = ref(false)
function setMeasureFn(fn) {
  measureFn.value = typeof fn === 'function' ? fn : null
}
// Read-only canvas (version history). The flag lives in workflow-form, which
// renders below this provider, so the builder mirrors it in rather than passing a prop.
// Vue Flow probes isValidConnection on every drag frame, so validation there runs with
// notifications suppressed (otherwise a rejected drag would spam a toast per frame).
// That made every message in validateConnection unreachable: an invalid pair never
// reaches `connect`, and `connect` is the only caller that notifies. Remember the last
// rejected pair instead and re-run validation once, out loud, when the drag ends.
const lastRejectedConnection = ref(null)

const viewMode = ref(false)
function setViewMode(value) {
  viewMode.value = Boolean(value)
}
// Loop nodes laid out at the top level are collapsed, but if a node is measured
// while expanded we still honour the measured box. Everything else flows through
// makeSizeOf (measured → estimate).
const sizeOf = makeSizeOf((id) => measureFn.value?.(id))
function nodeSize(node) {
  return sizeOf(node)
}
const hasCenteredNodes = ref(false)
const supportData = ref({})
const validatingConnection = ref(false)
// Popup state for label selection after a drag-connect from a multi-output
// node (if_else, branch, wait_node). Shape: { connectionId, targetNodeId,
// options: [{label, branchId?}] } | null
const pendingLabelSelection = ref(null)
const supportNodeActionData = ref([])
const actionNodeSupportedActions = ref({})
const supportValueReferenceData = ref({})
const hasNodeBeenSaved = ref(false)
const originalNodeCount = ref(-1)
const isEditMode = ref(false)
// Monotonic counter incremented on every state mutation (updateNode,
// setWorkflow, handleUndo/Redo, etc.). WorkflowBuilder watches this to
// decide when to re-sync its local flowNodes/flowEdges refs from canvasContext,
// since v-model:nodes clones can go stale on in-place content changes.
const stateVersion = ref(0)
function bumpStateVersion() {
  stateVersion.value++
}

// Ref for resetting canvas drag – shared via canvasContext so WorkflowBuilder
// can register a callback that WorkflowProvider can trigger.
const _resetCanvasDragCallback = ref(null)

// ---------------------------------------------------------------------------
// Computed
// ---------------------------------------------------------------------------
const referenceDataCache = ref({})
const pendingRequests = ref({})
const customFieldsFetchedFor = ref({})

const nodes = computed({
  get: () => workflow.nodes,
  set: (value) => {
    workflow.nodes = value
  },
})

const connections = computed({
  get: () => workflow.connections,
  set: (value) => {
    workflow.connections = value
  },
})

function getOutgoingConnections(nodeId) {
  // Use the flat list so an INNER loop node's outgoing edges (stored in the loop's
  // configuration.connections, not the top-level list) are counted too. For a top-level
  // id the result is identical — inner edges never have a top-level node as `from`.
  return allConnections.value.filter((c) => c.from === nodeId)
}

const hasNodeCountChanged = computed(() => {
  return originalNodeCount.value >= 0 && workflow.nodes.length !== originalNodeCount.value
})

const hasWorkflowChanged = computed(() => {
  return hasNodeBeenSaved.value || hasNodeCountChanged.value
})

const allNodes = computed(() => {
  const flattenedNodes = []

  const extractNestedNodes = (nodeList, parentNodeId = null, level = 0) => {
    nodeList.forEach((node) => {
      const nodeWithNesting = {
        ...node,
        parentNodeId,
        _nestingLevel: level,
        isNestedNode: level > 0,
      }
      flattenedNodes.push(nodeWithNesting)

      if (node.type === 'loop' && node.configuration && node.configuration.nodes) {
        extractNestedNodes(node.configuration.nodes, node.id, level + 1)
      }
    })
  }

  extractNestedNodes(workflow.nodes)
  return flattenedNodes
})

const allConnections = computed(() => {
  const flattenedConnections = []

  const extractNestedConnections = (connectionList, parentNodeId = null, level = 0) => {
    connectionList.forEach((connection) => {
      const connectionWithNesting = {
        ...connection,
        parentNodeId,
        _nestingLevel: level,
        _isNestedConnection: level > 0,
        type: level > 0 ? 'loop' : connection.type || 'default',
      }

      if (level > 0) {
        const sourceNode = findNodeById(connection.from)
        const targetNode = findNodeById(connection.to)

        if (sourceNode && targetNode) {
          const loopNode = findNodeById(parentNodeId)
          if (loopNode && loopNode.position) {
            const loopPos = loopNode.position

            connectionWithNesting.sourcePos = {
              x: (sourceNode.position?.x || 0) + loopPos.x,
              y: (sourceNode.position?.y || 0) + loopPos.y,
            }

            connectionWithNesting.targetPos = {
              x: (targetNode.position?.x || 0) + loopPos.x,
              y: (targetNode.position?.y || 0) + loopPos.y,
            }
          }
        }
      }

      flattenedConnections.push(connectionWithNesting)
    })
  }

  extractNestedConnections(workflow.connections)

  workflow.nodes.forEach((node) => {
    if (node.type === 'loop' && node.configuration && node.configuration.connections) {
      extractNestedConnections(node.configuration.connections, node.id, 1)
    }
  })

  return flattenedConnections
})

// Flatten logic lives in ./helpers/flatten (pure) — the loop offset/zIndex/perPath
// rules are documented there.
const vueFlowNodes = computed(() => flattenNodes(workflow.nodes))

const vueFlowEdges = computed(() => flattenEdges(workflow.nodes, workflow.connections))

function onNodesChange(changes) {
  changes.forEach((change) => {
    if (change.type === 'position' && change.position) {
      const node = findNodeById(change.id)
      if (node) {
        node.position = { x: change.position.x, y: change.position.y }
      }
    }
  })
}

function onEdgesChange(changes) {
  changes.forEach((change) => {
    if (change.type === 'remove') {
      removeConnection(change.id)
    }
  })
}

const executionNodeIdentifierOptions = computed(() => {
  return (workflow.nodes || [])
    .filter(
      (n) => n.nodeIdentifier !== selectedNode.value.nodeIdentifier && n.type !== NODE_TYPES.if_else
    )
    .map((node) => ({
      text: node.title,
      key: node.nodeIdentifier,
    }))
})

const triggerNode = computed(() => {
  return workflow.nodes.find((n) => n.type === NODE_TYPES.trigger)
})

// ---------------------------------------------------------------------------
// Initialise on mount (Vue 2 created() → top-level in script setup)
// ---------------------------------------------------------------------------
getSupportValueReferenceData()

// Picker data is loaded on-demand when fields are selected in trigger/condition/action inputs

// ---------------------------------------------------------------------------
// Methods
// ---------------------------------------------------------------------------

function mergeDynamicModels(modelsData) {
  if (!modelsData) return
  const currentData = { ...supportValueReferenceData.value }
  currentData.models = currentData.models || {}

  // Merge new models into existing
  Object.keys(modelsData).forEach((modelKey) => {
    currentData.models[modelKey] = modelsData[modelKey]
  })

  supportValueReferenceData.value = Object.freeze(currentData)
}

function fetchReferenceData(moduleName, typeId = null, paramName = 'typeId') {
  const cacheKey = typeId ? `${moduleName}:${typeId}` : moduleName

  // 1. Return cached primary-model data if exists
  if (referenceDataCache.value[cacheKey]) {
    return Promise.resolve(referenceDataCache.value[cacheKey].data)
  }

  // 2. Return pending promise if request already in-flight
  if (pendingRequests.value[cacheKey]) {
    return pendingRequests.value[cacheKey]
  }

  // 3. Make API call — build params object matching Vue 2 pattern
  const apiParams = typeId && paramName ? { [paramName]: typeId } : {}
  const promise = getSupportValueReferenceDataApi(apiParams)
    .then((data) => {
      // Store ONLY the primary model's data in the cache (not the full response).
      // The full response usually has `models: { [targetModel]: { ... } }`
      // For base modules, root data is often returned, but check `models` map.
      let primaryModelData = data
      if (data && data.models) {
        // Determine primary model key (usually the moduleName but can vary slightly).
        // Fallback to moduleName or the first key in models.
        const targetKey = data.models[moduleName] ? moduleName : Object.keys(data.models)[0]
        if (targetKey) {
          primaryModelData = data.models[targetKey]
        }
      }

      referenceDataCache.value[cacheKey] = {
        data: primaryModelData, // slim: just the primary model object
        timestamp: Date.now(),
      }

      // Mark this cache key as enriched with custom fields
      customFieldsFetchedFor.value[cacheKey] = true

      // Merge ALL models into supportValueReferenceData for backward compatibility
      if (data && data.models) {
        mergeDynamicModels(data.models)
      }

      delete pendingRequests.value[cacheKey]
      return data
    })
    .catch((err) => {
      delete pendingRequests.value[cacheKey]
      throw err
    })

  pendingRequests.value[cacheKey] = promise
  return promise
}

function clearReferenceCache(cacheKey) {
  if (cacheKey) {
    delete referenceDataCache.value[cacheKey]
    delete pendingRequests.value[cacheKey]
    delete customFieldsFetchedFor.value[cacheKey]
  } else {
    referenceDataCache.value = {}
    pendingRequests.value = {}
    customFieldsFetchedFor.value = {}
  }
}

function getSupportValueReferenceData() {
  getSupportValueReferenceDataApi().then((data) => {
    supportValueReferenceData.value = Object.freeze(data || [])
  })
}

function cleanupDanglingExecutionReferences() {
  apiGraph.cleanupDanglingExecutionReferences(workflow.nodes)
  nextTick(() => {})
}

function applySmartLayoutOnCurrent() {
  const nodeList = workflow.nodes || []
  const connectionList = workflow.connections || []
  if (!nodeList.length) return
  // 1. Collapse all loops first so the top-level layout doesn't have to fight
  //    for space around expanded loop bodies (prevents nodes-after-loop from
  //    overlapping inner-loop nodes).
  collapseAllLoops(nodeList)
  // 2. Lay out top-level nodes
  createSmartLayout(nodeList, connectionList)
  centerNodesWithLeftMargin(nodeList)
  // 3. Recurse into every loop node and lay out its internal graph
  applySmartLayoutToLoops(nodeList)
}

// Recursively collapse every loop node (set isLoopExpanded=false).

// Recursively applies smart layout to every loop node's internal nodes/conns.
// Handles arbitrary nesting (loops inside loops).

// Local layout repair. Runs after a node is added or grows. It does NOT re-run the
// full dagre layout (that clobbers the user's manual arrangement) — instead it touches
// ONLY the nodes involved in a problem and leaves everything else exactly where the
// user put it. Two problems are repaired, in order:
//
//   Phase A — edge CROSSINGS. Two nodes at the same graph depth whose vertical order
//   is inverted relative to their parents make their edges cross. This is the classic
//   Sugiyama layer-ordering step: within each depth rank, sort nodes by their parents'
//   Y (barycenter) and reassign the SAME set of Y slots in that order. A node only
//   moves if it was out of order, so it's a no-op when nothing crosses.
//
//   Phase B — node OVERLAPS. Flow-aware: if A reaches B, B is downstream → pushed RIGHT
//   (and, right after a loop, recentered on the loop's middle); else siblings → lower
//   one pushed DOWN. Bounded passes (overlaps can cascade).
//
// Returns the ids of the nodes that actually moved (empty = nothing to fix), so the
// caller pushes ONLY those to Vue Flow instead of re-syncing every node.
// ponytail: O(N²) pair scan + O(N·E) rank relax — fine for workflow sizes (tens of
// nodes). For hundreds, switch the pair scan to a sweep-line on sorted X.
function relayoutForSizeChange() {
  const moved = layoutHelpers.relayoutForSizeChange(
    workflow.nodes || [],
    workflow.connections || [],
    sizeOf
  )
  if (moved.length) bumpStateVersion()
  return moved
}

// One-shot: after Vue Flow has measured the real node sizes, re-run the auto
// layout so the estimate-based first pass is corrected with exact dimensions.
// No-op (returns false) unless this load actually auto-generated positions —
// saved workflows keep their stored positions untouched.
function relayoutOnLoadWithMeasuredSizes() {
  if (!wasAutoLaidOut.value) return false
  wasAutoLaidOut.value = false
  const nodeList = workflow.nodes || []
  const connectionList = workflow.connections || []
  if (!nodeList.length) return false
  createSmartLayout(nodeList, connectionList)
  centerNodesWithLeftMargin(nodeList)
  applySmartLayoutToLoops(nodeList)
  // Push the corrected positions back through the builder's sync watch.
  bumpStateVersion()
  return true
}

function updateNode(nodeDetails) {
  const nodeIndex = workflow.nodes.findIndex((n) => n.id === selectedNode.value.id)
  if (nodeIndex !== -1) {
    const oldNode = workflow.nodes[nodeIndex]

    // --- Branch child cleanup logic ---
    if (
      oldNode.type === NODE_TYPES.branch &&
      oldNode.configuration &&
      oldNode.configuration.branches &&
      nodeDetails.configuration &&
      nodeDetails.configuration.branches
    ) {
      const oldBranches = oldNode.configuration.branches
      const newBranches = nodeDetails.configuration.branches
      const removedBranches = oldBranches.filter(
        (oldB) => !newBranches.some((newB) => newB.branchId === oldB.branchId)
      )
      removedBranches.forEach((removedBranch) => {
        const connsToRemove = connections.value.filter(
          (c) => c.from === oldNode.id && c.branchId === removedBranch.branchId
        )
        connsToRemove.forEach((conn) => {
          removeNodeAndDescendants(conn.to, { stopAtMerge: true })
          connections.value = connections.value.filter((c) => c.id !== conn.id)
        })
      })
      newBranches.forEach((branch) => {
        const conn = connections.value.find(
          (c) => c.from === oldNode.id && c.branchId === branch.branchId
        )
        if (conn) {
          const expectedLabel = branch.description
          conn.label = expectedLabel
          conn.reference = expectedLabel
        }
      })
    }
    // --- End branch child cleanup logic ---

    // --- Wait node waitType change cleanup logic ---
    if (oldNode.type === NODE_TYPES.wait_node && nodeDetails.configuration) {
      const oldWaitType = oldNode.configuration?.waitType
      const newWaitType = nodeDetails.configuration.waitType
      const oldHasMaxWait = hasValidMaxWaitTime(oldNode.configuration?.maxWaitTime)
      const newHasMaxWait = hasValidMaxWaitTime(nodeDetails.configuration.maxWaitTime)

      if (oldWaitType !== newWaitType) {
        connections.value = connections.value.filter((c) => c.from !== oldNode.id)
      } else if (newWaitType === 'wait_until_condition_met' && oldHasMaxWait && !newHasMaxWait) {
        connections.value = connections.value.filter(
          (c) => !(c.from === oldNode.id && c.label === 'timeout')
        )
      }
    }
    // --- End wait node cleanup logic ---

    workflow.nodes = [
      ...workflow.nodes.slice(0, nodeIndex),
      {
        ...workflow.nodes[nodeIndex],
        ...nodeDetails,
        isConfigured: true,
      },
      ...workflow.nodes.slice(nodeIndex + 1),
    ]
  } else {
    // Not top-level — search inside loop nodes' configuration.nodes
    for (const loopNode of workflow.nodes) {
      if (loopNode.type !== NODE_TYPES.loop) continue
      const innerNodes = loopNode.configuration?.nodes || []
      const innerIdx = innerNodes.findIndex((n) => n.id === selectedNode.value.id)
      if (innerIdx !== -1) {
        loopNode.configuration.nodes = [
          ...innerNodes.slice(0, innerIdx),
          { ...innerNodes[innerIdx], ...nodeDetails, isConfigured: true },
          ...innerNodes.slice(innerIdx + 1),
        ]
        break
      }
    }
  }
  clearSelection()
  hasNodeBeenSaved.value = true
  bumpStateVersion()
}

function bridgeConnectionsAround(conns, nodeId) {
  const incoming = conns.filter((c) => c.to === nodeId)
  const outgoing = conns.filter((c) => c.from === nodeId)
  const kept = conns.filter((c) => c.from !== nodeId && c.to !== nodeId)
  if (!incoming.length || outgoing.length !== 1) return kept
  const out = outgoing[0]
  incoming.forEach((inc) => {
    if (kept.some((c) => c.from === inc.from && c.to === out.to)) return
    kept.push({
      id: `conn-${inc.from}-${out.to}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      from: inc.from,
      to: out.to,
      type: 'default',
      label: inc.label || '',
      reference: inc.reference || '',
      ...(inc.branchId ? { branchId: inc.branchId } : {}),
    })
  })
  return kept
}

function deleteNode(nodeId) {
  if (viewMode.value) return
  // First, check if it's a top-level node
  const topLevelNode = nodes.value.find((n) => n.id === nodeId)
  if (topLevelNode) {
    if (topLevelNode.type === NODE_TYPES.trigger) return
    connections.value = bridgeConnectionsAround(connections.value, nodeId)
    nodes.value = nodes.value.filter((n) => n.id !== nodeId)
    cleanupDanglingExecutionReferences()
    saveToHistory()
    return
  }

  // Not top-level — search for it inside any loop node's configuration
  for (const loopNode of nodes.value) {
    if (loopNode.type !== NODE_TYPES.loop) continue
    const innerNodes = loopNode.configuration?.nodes || []
    if (innerNodes.some((n) => n.id === nodeId)) {
      loopNode.configuration.nodes = innerNodes.filter((n) => n.id !== nodeId)
      loopNode.configuration.connections = bridgeConnectionsAround(
        loopNode.configuration.connections || [],
        nodeId
      )
      saveToHistory()
      return
    }
  }
}

// Add a node INSIDE a loop's configuration.nodes (not at top level).
function handleAddInnerLoopNode(nodeData, loopNodeId) {
  if (viewMode.value) return
  const loopNode = nodes.value.find((n) => n.id === loopNodeId && n.type === NODE_TYPES.loop)
  if (!loopNode) return
  if (!loopNode.configuration) loopNode.configuration = {}
  if (!Array.isArray(loopNode.configuration.nodes)) loopNode.configuration.nodes = []
  if (!Array.isArray(loopNode.configuration.connections)) loopNode.configuration.connections = []

  if (nodeData.type === NODE_TYPES.branch && !nodeData.configuration?.defaultBranch) {
    nodeData.configuration = initialConfigurationFor(NODE_TYPES.branch)
  }

  loopNode.configuration.nodes.push(nodeData)
  if (loopNode.configuration.nodes.length === 1) {
    loopNode.configuration.isLoopExpanded = true
  }
  saveToHistory()
}

// Add a node AFTER an existing inner node of a loop (i.e. second / third / …
// inner node). Also creates the connection between them.
function handleAddInnerLoopNodeAfter(
  nodeData,
  afterNodeId,
  loopNodeId,
  connectionLabel,
  connectionBranchId
) {
  if (viewMode.value) return
  const loopNode = nodes.value.find((n) => n.id === loopNodeId && n.type === NODE_TYPES.loop)
  if (!loopNode) return
  if (!loopNode.configuration) loopNode.configuration = {}
  if (!Array.isArray(loopNode.configuration.nodes)) loopNode.configuration.nodes = []
  if (!Array.isArray(loopNode.configuration.connections)) loopNode.configuration.connections = []

  const innerNodes = loopNode.configuration.nodes
  const afterNode = innerNodes.find((n) => n.id === afterNodeId)
  if (!afterNode) return

  // Build the new inner node with a position offset to the right of afterNode —
  // by the predecessor's REAL width (so a wide inner node, e.g. an If/Else with
  // several conditions, doesn't land on top of it).
  const afterPos = afterNode.position || { x: 60, y: 100 }
  const afterWidth = nodeSize(afterNode).width

  const isLabeledSplit =
    afterNode.type === NODE_TYPES.if_else ||
    afterNode.type === NODE_TYPES.branch ||
    afterNode.type === NODE_TYPES.merge ||
    afterNode.type === NODE_TYPES.wait_node
  const INNER_GAP = isLabeledSplit ? 220 : 105

  // Multi-path predecessors (if_else / branch) must place EACH path's child on
  // its own row — otherwise the second path's child (e.g. Else) lands directly
  // on top of the first (If). Stack rows downward from the predecessor's top so
  // they stay inside the loop.
  let pathRow = 0
  if (afterNode.type === NODE_TYPES.if_else) {
    const i = IF_ELSE_OPTIONS.indexOf(connectionLabel)
    pathRow = i >= 0 ? i : 0
  } else if (afterNode.type === NODE_TYPES.branch) {
    const branches = afterNode.configuration?.branches || []
    const defaultBranchId = afterNode.configuration?.defaultBranch?.branchId
    const isDefault =
      (connectionBranchId != null && connectionBranchId === defaultBranchId) ||
      (connectionBranchId == null && connectionLabel === 'Default')
    if (isDefault) {
      pathRow = branches.length
    } else {
      // Resolve by branchId (unique); fall back to description for older callers.
      const bi =
        connectionBranchId != null
          ? branches.findIndex((b) => b.branchId === connectionBranchId)
          : branches.findIndex((b) => b.description === connectionLabel)
      pathRow = bi >= 0 ? bi : 0
    }
  }
  const ROW_GAP = 120

  const SIBLING_GAP = 40
  const siblingBottom = (loopNode.configuration.connections || [])
    .filter((c) => c.from === afterNodeId)
    .map((c) => innerNodes.find((n) => n.id === c.to))
    .filter(Boolean)
    .reduce((m, n) => Math.max(m, (n.position?.y ?? 0) + nodeSize(n).height), -Infinity)
  const canonicalY = afterPos.y + pathRow * ROW_GAP
  const newNodeY =
    siblingBottom > -Infinity ? Math.max(canonicalY, siblingBottom + SIBLING_GAP) : canonicalY

  const nodeType = NODE_TYPES[nodeData.action] ? NODE_TYPES[nodeData.action] : NODE_TYPES.action
  const currentDate = Date.now()
  const newNode = {
    id: `loop-internal-${currentDate}`,
    nodeIdentifier: `loop-internal-${currentDate}`,
    executionNodeIdentifier: loopNodeId,
    type: nodeType,
    moduleName: nodeData.moduleName || '',
    title: getNodeTitle(nodeData, nodeType),
    position: {
      x: afterPos.x + Math.max(300, afterWidth + INNER_GAP),
      y: newNodeY,
    },
    description: '',
    isDescriptionDirty: false,
    configuration: initialConfigurationFor(nodeType),
    attributes: {
      nodeActionCategory: nodeData.category || {},
      nodeActionPropKey: nodeData.action || '',
    },
    output: nodeData.output || {},
    isConfigured: false,
    parentNodeId: loopNodeId,
  }

  loopNode.configuration.nodes = [...innerNodes, newNode]
  loopNode.configuration.connections = [
    ...loopNode.configuration.connections,
    {
      id: `conn-${Date.now()}-inner`,
      from: afterNodeId,
      to: newNode.id,
      type: 'default',
      label: connectionLabel || '',
      reference: connectionLabel || '',
      // Branch identity is the branchId (labels collide when unnamed).
      ...(connectionBranchId ? { branchId: connectionBranchId } : {}),
    },
  ]
  saveToHistory()
}

function updateNodeById(nodeId, updatedData) {
  const nodeIndex = workflow.nodes.findIndex((n) => n.id === nodeId)
  if (nodeIndex !== -1) {
    workflow.nodes = [
      ...workflow.nodes.slice(0, nodeIndex),
      { ...workflow.nodes[nodeIndex], ...updatedData },
      ...workflow.nodes.slice(nodeIndex + 1),
    ]
  }
}

// Merge a configuration PATCH into a node and force a canvas re-render (bumpState
// Version — a config-only change keeps the same node ids, so the builder's re-seed
// watch wouldn't otherwise fire). Used to commit structural edits live, e.g. a
// branch added in the drawer must immediately render its output path on the canvas.
function applyNodeConfig(nodeId, configPatch) {
  const idx = workflow.nodes.findIndex((n) => n.id === nodeId)
  if (idx !== -1) {
    const node = workflow.nodes[idx]
    workflow.nodes = [
      ...workflow.nodes.slice(0, idx),
      { ...node, configuration: { ...node.configuration, ...configPatch } },
      ...workflow.nodes.slice(idx + 1),
    ]
    bumpStateVersion()
    return
  }

  for (const loopNode of workflow.nodes) {
    if (loopNode.type !== NODE_TYPES.loop) continue
    const innerNodes = loopNode.configuration?.nodes || []
    const innerIdx = innerNodes.findIndex((n) => n.id === nodeId)
    if (innerIdx !== -1) {
      const inner = innerNodes[innerIdx]
      loopNode.configuration.nodes = [
        ...innerNodes.slice(0, innerIdx),
        { ...inner, configuration: { ...inner.configuration, ...configPatch } },
        ...innerNodes.slice(innerIdx + 1),
      ]
      bumpStateVersion()
      return
    }
  }
}

function removeNodeAndDescendants(nodeId, options = { stopAtMerge: false, parentId: null }) {
  const { stopAtMerge, parentId } = options || {}
  const node = nodes.value.find((n) => n.id === nodeId)
  if (!node) return

  if (stopAtMerge && node.type === NODE_TYPES.merge) {
    if (parentId) {
      connections.value = connections.value.filter((c) => !(c.to === nodeId && c.from === parentId))
    }
    return
  }

  const outgoing = getOutgoingConnections(nodeId)
  outgoing.forEach((conn) => {
    removeNodeAndDescendants(conn.to, {
      stopAtMerge,
      parentId: nodeId,
    })
  })
  connections.value = connections.value.filter((c) => c.from !== nodeId && c.to !== nodeId)
  nodes.value = nodes.value.filter((n) => n.id !== nodeId)

  cleanupDanglingExecutionReferences()
}

function handleCanvasPositionUpdate(position) {
  canvasPosition.value = position
  nextTick(() => {})
}

function updateCanvasSize() {
  canvasWidth.value = 50000
  canvasHeight.value = 50000
}

function handleZoomIn() {
  zoom.value = Math.min(zoom.value + 0.1, 2)
}

function handleZoomOut() {
  zoom.value = Math.max(zoom.value - 0.1, 0.5)
}

function handleResetZoom() {
  zoom.value = 1
  canvasPosition.value = { x: 0, y: -50 }
  centerNodesWithLeftMargin(nodes.value)
  // Trigger canvas drag reset via registered callback
  if (_resetCanvasDragCallback.value) {
    _resetCanvasDragCallback.value()
  }
}

function handleNodeDrag(nodeId, newPosition) {
  const node = nodes.value.find((n) => n.id === nodeId)
  if (node) {
    const maxX = 50000 - 240
    const maxY = 50000 - 65

    node.position = {
      x: Math.max(0, Math.min(maxX, Math.round(newPosition.x))),
      y: Math.max(0, Math.min(maxY, Math.round(newPosition.y))),
    }
  }
}

function handleNodeDragEnd(nodeId, finalPosition) {
  const node = nodes.value.find((n) => n.id === nodeId)
  if (node) {
    const maxX = 50000 - 240
    const maxY = 50000 - 65

    node.position = {
      x: Math.max(0, Math.min(maxX, Math.round(finalPosition.x))),
      y: Math.max(0, Math.min(maxY, Math.round(finalPosition.y))),
    }

    saveToHistory()

    if (!isEditMode.value) {
      hasNodeBeenSaved.value = true
    }
  }
}

// Removed manual position tracking hooks

function setSelectedNode(node) {
  if (node.moduleName === 'asset') {
    node = {
      ...node,
      moduleName: ((triggerNode.value || {}).output || {}).assetModel || 'asset',
    }
  }
  selectedNode.value = node
}

function handleNodeSelect(node, isMultiSelect) {
  if (isMultiSelect) {
    const index = selectedNode.value[node.id]
    if (index === undefined) {
      selectedNode.value[node.id] = true
    } else {
      selectedNode.value[node.id] = !index
    }
  } else {
    selectedNode.value = node
  }
}

function cancelActiveConnection() {
  if (activeConnection.value) {
    activeConnection.value = null
  }
}

function getAvailableLabelOptions(sourceNode) {
  if (!sourceNode) return []
  return availableLabelOptions(sourceNode, getOutgoingConnections(sourceNode.id))
}

function applyMergeSelectedBranch(targetNodeId) {
  const targetNode = nodes.value.find((n) => n.id === targetNodeId)
  if (
    targetNode &&
    targetNode.type === NODE_TYPES.merge &&
    (targetNode.configuration?.mergeType === 'WAIT_FOR_ALL' ||
      (!targetNode.configuration?.mergeType && MERGE_OPTIONS[0].value === 'WAIT_FOR_ALL'))
  ) {
    const allIncoming = connections.value.filter((c) => c.to === targetNodeId).map((c) => c.from)
    targetNode.configuration = {
      ...targetNode.configuration,
      selectedBranch: allIncoming,
    }
  }
}

const pendingSourceHandle = ref(null)
function setPendingSourceHandle(id) {
  pendingSourceHandle.value = id || null
}

function handleConnectionEnd(connectionData) {
  const { source, target } = connectionData
  const sourceHandle = pendingSourceHandle.value || connectionData.sourceHandle
  pendingSourceHandle.value = null
  // A real connection landed, so there is nothing for the drag-end handler to report.
  lastRejectedConnection.value = null
  if (!source || !target || source === target) {
    return
  }

  const validation = validateConnection(source, target)
  if (!validation) {
    return
  }

  // Flat lookup so an inner-loop source resolves (nodes.value is top-level only); its
  // label options (if_else YES/NO etc.) need the full node.
  const sourceNode = findNodeById(source)
  const options = getAvailableLabelOptions(sourceNode)

  // Each output of a multi-path node now has its own port + "+" affordance, so a
  // manual drag already starts from a specific handle whose id IS the path label.
  // Resolve the label from that handle instead of popping the old path-picker
  // dropdown. Falls back to the first available option / validation label.
  // Branch ports are keyed on branchId, other multi-path ports on the label — match
  // either (the id namespaces don't overlap).
  const fromHandle = sourceHandle
    ? options.find((o) => o.branchId === sourceHandle || o.label === sourceHandle)
    : null
  const resolved = fromHandle || (options.length ? options[0] : null)
  const resolvedBranchId = (resolved && resolved.branchId) || validation.branchId

  const resolvedLabel = resolved ? resolved.label : validation.label || null

  const newConnection = {
    id: `conn-${source}-${target}-${Date.now()}`,
    from: source,
    to: target,
    type: 'default',
    label: resolvedLabel,
    reference: resolvedLabel || '',
    ...(resolvedBranchId ? { branchId: resolvedBranchId } : {}),
  }

  const targetNode = findNodeById(target)
  const loopId = sourceNode?.parentNodeId || null
  if (loopId || targetNode?.parentNodeId) {
    if ((targetNode?.parentNodeId || null) !== loopId) return
    const loopNode = nodes.value.find((n) => n.id === loopId)
    if (!loopNode) return
    if (!loopNode.configuration) loopNode.configuration = {}
    if (!Array.isArray(loopNode.configuration.connections)) loopNode.configuration.connections = []
    loopNode.configuration.connections = [...loopNode.configuration.connections, newConnection]
    applyMergeSelectedBranch(target)
    saveToHistory()
    return
  }

  connections.value = [...connections.value, newConnection]

  applyMergeSelectedBranch(target)
  saveToHistory()
}

function finalizeLabelSelection(label, branchId) {
  const pending = pendingLabelSelection.value
  if (!pending) return
  const idx = connections.value.findIndex((c) => c.id === pending.connectionId)
  if (idx >= 0) {
    const updated = {
      ...connections.value[idx],
      label,
      ...(branchId ? { branchId } : {}),
    }
    connections.value = [
      ...connections.value.slice(0, idx),
      updated,
      ...connections.value.slice(idx + 1),
    ]
    applyMergeSelectedBranch(pending.targetNodeId)
  }
  pendingLabelSelection.value = null
  saveToHistory()
}

function cancelLabelSelection() {
  const pending = pendingLabelSelection.value
  if (!pending) return
  connections.value = connections.value.filter((c) => c.id !== pending.connectionId)
  pendingLabelSelection.value = null
}

function notifyConnectionRule(errorKey) {
  errorNotification({ message: 'Error', description: __t(errorKey) })
}

function validateIfElseConnection(sourceNode, suppressNotification = false) {
  const result = validateIfElse(sourceNode, getOutgoingConnections(sourceNode.id))
  if (!result.isValid) {
    if (!suppressNotification && result.errorKey) notifyConnectionRule(result.errorKey)
    // legacy shape: the if_else check fails with a bare false
    return false
  }
  return result
}

function validateWaitNodeConnection(sourceNode, suppressNotification = false) {
  const result = validateWaitNode(sourceNode, getOutgoingConnections(sourceNode.id))
  if (!result.isValid) {
    // forceNotify preserves the legacy quirk: the capacity refusal toasts even
    // during the suppressed drag-frame probe
    if (result.errorKey && (!suppressNotification || result.forceNotify)) {
      notifyConnectionRule(result.errorKey)
    }
    return { isValid: false }
  }
  return result
}

function validateBranchConnection(sourceNode, suppressNotification = false) {
  const result = validateBranch(sourceNode, getOutgoingConnections(sourceNode.id))
  if (!result.isValid) {
    if (!suppressNotification && result.errorKey) notifyConnectionRule(result.errorKey)
    return { isValid: false }
  }
  return result
}

function validateConnection(sourceNodeId, targetNodeId, suppressNotification = false) {
  if (validatingConnection.value) return { isValid: true }
  validatingConnection.value = true
  try {
    // Flat lookup so nodes INSIDE a loop resolve (nodes.value is top-level only).
    const result = checkConnection({
      sourceNode: findNodeById(sourceNodeId),
      targetNode: findNodeById(targetNodeId),
      allConnections: allConnections.value,
      outgoing: getOutgoingConnections(sourceNodeId),
    })
    if (!result.isValid) {
      if (result.errorKey && (!suppressNotification || result.forceNotify)) {
        notifyConnectionRule(result.errorKey)
      }
      // legacy shape: every refusal surfaces as a bare false
      return false
    }
    return result
  } finally {
    validatingConnection.value = false
  }
}

function flushConnectionRejection() {
  const rejected = lastRejectedConnection.value
  lastRejectedConnection.value = null
  if (!rejected) return
  validateConnection(rejected.source, rejected.target)
}

function isValidConnection(connection) {
  // Vue Flow calls this not only for new drag-connections but also for every
  // edge it processes via setEdges (initial load, prop sync, loop inner
  // connection updates, etc). If the edge already exists by ID anywhere
  // (top-level OR inside a loop), it's a reload — always valid.
  if (connection && connection.id) {
    // Top-level connections
    if (connections.value.some((c) => c.id === connection.id)) return true
    // Inner loop connections
    for (const n of nodes.value) {
      if (n.type === NODE_TYPES.loop && n.configuration?.connections) {
        if (n.configuration.connections.some((c) => c.id === connection.id)) return true
      }
    }
  }
  const result = validateConnection(connection.source, connection.target, true)
  const isValid = typeof result === 'object' ? result.isValid : result
  lastRejectedConnection.value = isValid
    ? null
    : { source: connection.source, target: connection.target }
  return isValid
}

function removeConnection(connectionId) {
  if (viewMode.value) return
  // 1. Top-level connection
  const index = connections.value.findIndex((c) => c.id === connectionId)
  if (index !== -1) {
    connections.value.splice(index, 1)
    saveToHistory()
    return
  }
  // 2. Inner loop connection — search every loop's configuration.connections
  for (const n of nodes.value) {
    if (n.type !== NODE_TYPES.loop || !n.configuration?.connections) continue
    const innerIdx = n.configuration.connections.findIndex((c) => c.id === connectionId)
    if (innerIdx !== -1) {
      n.configuration.connections = [
        ...n.configuration.connections.slice(0, innerIdx),
        ...n.configuration.connections.slice(innerIdx + 1),
      ]
      saveToHistory()
      return
    }
  }
}

function setSupportData(data) {
  supportData.value = data
}

function setSupportNodeActionData(data) {
  supportNodeActionData.value = data
}

function setActionNodeSupportedActions(moduleName) {
  if (!actionNodeSupportedActions.value[moduleName]) {
    return getSupportedActionsDataApi(moduleName)
      .then((data) => {
        actionNodeSupportedActions.value[moduleName] = data
        return data
      })
      .catch(() => {
        actionNodeSupportedActions.value[moduleName] = {}
        return {}
      })
  }
  return Promise.resolve(actionNodeSupportedActions.value[moduleName])
}

function resetChangeFlags() {
  hasNodeBeenSaved.value = false
}

function enableChangeTracking() {
  hasNodeBeenSaved.value = true
}

function validateAllNodesConfigured(nodeList = nodes.value) {
  const unconfiguredNodes = []

  const validateNode = (node) => {
    if (!node.isConfigured) {
      unconfiguredNodes.push({
        id: node.id,
        title: node.title || node.type,
        type: node.type,
        isNested: node.isNestedNode || false,
        parentNodeId: node.parentNodeId || null,
      })
    }

    if (node.type === 'loop' && node.configuration && node.configuration.nodes) {
      node.configuration.nodes.forEach(validateNode)
    }
  }

  nodeList.forEach(validateNode)

  return {
    isValid: unconfiguredNodes.length === 0,
    unconfiguredNodes,
  }
}

function setWorkflow({
  nodes: rawNodes,
  connections: rawConnections,
  isEditMode: editMode = false,
  newUiLayout = true,
}) {
  isEditMode.value = editMode

  // A different graph is being loaded (version restore, trigger-type or module change),
  // so the undo stack from the previous one must not survive — otherwise Ctrl+Z walks
  // back into nodes that were never part of this workflow.
  history.value = []
  currentHistoryIndex.value = -1

  const transformedNodes = transformNodesFromApi(rawNodes)
  const transformedConnections = transformConnectionsFromApi(rawConnections)

  workflow.connections = transformedConnections

  const hasMissingPositions = transformedNodes.some(
    (n) => !n.position || typeof n.position.x !== 'number' || typeof n.position.y !== 'number'
  )
  // newUiLayout === false means the workflow was created in the OLD UI and has never
  // been saved from the new canvas, so its node positions are NOT authoritative (the old
  // UI had no layout). Force the full smart layout so the graph lays out cleanly instead
  // of trusting stale/zero coordinates. Once the user saves here, transformWorkflowForServer
  // stamps newUiLayout:true and subsequent loads keep the saved positions. The flag
  // defaults to true, so callers that don't pass it (version view/restore, trigger-type
  // change) keep the existing fill-missing behavior below.
  if (newUiLayout !== true) {
    createSmartLayout(transformedNodes, transformedConnections)
    ensureLoopInternalPositions(transformedNodes)
    wasAutoLaidOut.value = true
  } else if (!editMode || hasMissingPositions) {
    ensureNodePositions(transformedNodes, transformedConnections)
    // We generated positions from estimated sizes; once Vue Flow has measured
    // the real DOM nodes, the builder will trigger one measured relayout.
    wasAutoLaidOut.value = true
  }

  originalNodeCount.value = transformedNodes.length
  hasNodeBeenSaved.value = false

  workflow.nodes = transformedNodes

  if (!editMode && !hasCenteredNodes.value && transformedNodes && transformedNodes.length > 0) {
    centerNodesWithLeftMargin(transformedNodes)
    hasCenteredNodes.value = true
  }

  canvasPosition.value = { x: 0, y: 0 }
  saveToHistory()
}

// Deprecated getNodeConnectionPoint

function handleDrop(event) {
  if (viewMode.value) return
  const nodeType = event.dataTransfer.getData('nodeType')
  if (nodeType) {
    // canvasEl is set via setCanvasEl - use it for bounding rect
    const el = canvasEl.value
    if (!el) return
    const rect = el.getBoundingClientRect()
    const x = (event.clientX - rect.left) / zoom.value - canvasPosition.value.x
    const y = (event.clientY - rect.top) / zoom.value - canvasPosition.value.y
    const newNode = {
      id: `node-${Date.now()}`,
      type: nodeType,
      title: nodeType,
      position: { x, y },
      configuration: {},
      isDescriptionDirty: false,
    }
    nodes.value.push(newNode)
    saveToHistory()
  }
}

function saveToHistory() {
  if (currentHistoryIndex.value < history.value.length - 1) {
    history.value = history.value.slice(0, currentHistoryIndex.value + 1)
  }
  history.value.push({
    nodes: CloneDeep(nodes.value),
    connections: CloneDeep(connections.value),
  })
  currentHistoryIndex.value = history.value.length - 1
  bumpStateVersion()
}

function handleUndo() {
  if (viewMode.value) return
  if (currentHistoryIndex.value > 0) {
    currentHistoryIndex.value--
    const state = history.value[currentHistoryIndex.value]
    nodes.value = CloneDeep(state.nodes)
    connections.value = CloneDeep(state.connections)
    bumpStateVersion()
  }
}

function handleRedo() {
  if (viewMode.value) return
  if (currentHistoryIndex.value < history.value.length - 1) {
    currentHistoryIndex.value++
    const state = history.value[currentHistoryIndex.value]
    nodes.value = CloneDeep(state.nodes)
    connections.value = CloneDeep(state.connections)
    bumpStateVersion()
  }
}

function handleKeyDown(event) {
  if (
    event.target.tagName === 'INPUT' ||
    event.target.tagName === 'TEXTAREA' ||
    (selectedNode.value && Object.keys(selectedNode.value).length > 0)
  ) {
    return
  }
  if (event.ctrlKey || event.metaKey) {
    switch (event.key.toLowerCase()) {
      case 'z':
        if (event.shiftKey) {
          handleRedo()
        } else {
          handleUndo()
        }
        event.preventDefault()
        break
      case 'y':
        handleRedo()
        event.preventDefault()
        break
      case '0':
      case 'numpad0':
        handleResetZoom()
        event.preventDefault()
        break
      case '=':
      case 'numpadplus':
        handleZoomIn()
        event.preventDefault()
        break
      case '-':
      case 'numpadminus':
        handleZoomOut()
        event.preventDefault()
        break
    }
  }
  if (event.key === 'Delete' || event.key === 'Backspace') {
    deleteSelectedNode()
    event.preventDefault()
  }
  if (event.key === 'Escape') {
    cancelActiveConnection()
    selectedNode.value = {}
    event.preventDefault()
  }
}

// Vue 2 had no handleKeyUp; kept for parity with WorkflowBuilder listener
function handleKeyUp() {}

function deleteSelectedNode() {
  if (viewMode.value) return
  if (Object.keys(selectedNode.value).length === 0) return
  connections.value = connections.value.filter(
    (conn) =>
      !Object.keys(selectedNode.value).includes(conn.from) &&
      !Object.keys(selectedNode.value).includes(conn.to)
  )
  nodes.value = nodes.value.filter((node) => !Object.keys(selectedNode.value).includes(node.id))
  selectedNode.value = {}
  cleanupDanglingExecutionReferences()
  saveToHistory()
}

function handleNodeHover(nodeId) {
  hoveredNode.value = nodeId
}

function handleNodeLeave() {
  hoveredNode.value = null
}

function clearSelection() {
  selectedNode.value = {}
}

// Deprecated updateConnectionPositions

function handleConnectionHover(connection) {
  hoveredConnection.value = connection
}

function handleConnectionLeave() {
  hoveredConnection.value = null
}

function setCanvasEl(el) {
  canvasEl.value = el
}

function handleGlobalMouseUp() {
  if (activeConnection.value) {
    activeConnection.value = null
  }
}

// Thin bindings over the pure geometry in helpers/layout.js — same names and
// signatures as before, supplying the provider's node list and size resolver.
function centerNodesWithLeftMargin(nodeList) {
  layoutHelpers.centerNodesWithLeftMargin(nodeList, sizeOf, zoom.value)
}
function applySmartLayoutToLoops(nodeList) {
  layoutHelpers.applySmartLayoutToLoops(nodeList, sizeOf)
}

function calculateSmartPosition(parentLoopNodePosition) {
  return layoutHelpers.calculateSmartPosition(parentLoopNodePosition, nodes.value, sizeOf)
}

function isPositionAvailable(position, nodeWidth, nodeHeight) {
  return layoutHelpers.isPositionAvailable(position, nodeWidth, nodeHeight, nodes.value, sizeOf)
}

function findBestAvailablePosition(nodeWidth, nodeHeight) {
  return layoutHelpers.findBestAvailablePosition(nodeWidth, nodeHeight, nodes.value, sizeOf)
}

function calculatePositionAboveLoop(parentLoopNodePosition, nodeType) {
  return layoutHelpers.calculatePositionAboveLoop(
    parentLoopNodePosition,
    nodeType,
    nodes.value,
    sizeOf
  )
}

// Initial configuration for a freshly-created node. For a BRANCH node, commit the
// default branch + first branch (with real IDs, mirroring branch-node.vue's
// auto-init) RIGHT AWAY, so the branch is usable from Next Node Selection / the
// canvas without first saving the node — otherwise defaultBranch stays null until
// save and adding a next node on a branch path silently no-ops.
function initialConfigurationFor(nodeType) {
  if (nodeType === NODE_TYPES.branch) {
    const stamp = Date.now()
    return {
      branches: [
        {
          branchId: `branch-${stamp}-1`,
          description: 'Branch 1',
          conditionType: 'qualification',
          condition: { groups: [], operators: [], qualType: 'batchQual' },
        },
      ],
      defaultBranch: { branchId: `branch-${stamp}-default`, description: __t('default_branch') },
    }
  }
  return CloneDeep((NODE_TYPES_DEFAULT_CONFIGURATION[nodeType] || {}).configuration || {})
}

function handleAddNodeAt(node, afterNodeId, connectionLabel, connectionBranchId) {
  if (viewMode.value) return
  let branchIndex = -1

  const nodeType = NODE_TYPES[node.action] ? NODE_TYPES[node.action] : NODE_TYPES.action

  const idx = nodes.value.findIndex((n) => n.id === afterNodeId)
  if (idx === -1) return

  const outgoing = connections.value.find((c) => c.from === afterNodeId)
  const nextNodeId = outgoing ? outgoing.to : null
  const prevNode = nodes.value[idx]
  const verticalOffset = 120
  let newNodeY = prevNode.position.y
  let newConnectionLabel = ''

  const isSmartPositioning = node._smartPosition
  const forceAbove = node._forceAbove
  const parentLoopNodePosition = node._parentLoopNodePosition

  if (prevNode.type === NODE_TYPES.if_else) {
    const outgoingConns = getOutgoingConnections(afterNodeId)
    const usedLabels = outgoingConns.map((c) => c.label)
    const availableOptions = IF_ELSE_OPTIONS.filter((opt) => !usedLabels.includes(opt))

    const SIBLING_GAP = 40
    const siblingBottom = outgoingConns
      .map((c) => nodes.value.find((n) => n.id === c.to))
      .filter(Boolean)
      .reduce((m, n) => Math.max(m, n.position.y + nodeSize(n).height), -Infinity)
    const rowY = (i) => {
      const canonical = prevNode.position.y + i * verticalOffset
      return siblingBottom > -Infinity
        ? Math.max(canonical, siblingBottom + SIBLING_GAP)
        : canonical
    }

    if (typeof connectionLabel === 'string' && availableOptions.includes(connectionLabel)) {
      newConnectionLabel = connectionLabel
      newNodeY = rowY(IF_ELSE_OPTIONS.indexOf(connectionLabel))
    } else if (availableOptions.length > 0) {
      newConnectionLabel = availableOptions[0]
      newNodeY = rowY(IF_ELSE_OPTIONS.indexOf(newConnectionLabel))
    } else {
      return
    }
  } else if (prevNode.type === NODE_TYPES.trigger) {
    const outgoingConnections = getOutgoingConnections(afterNodeId)
    const bIdx = outgoingConnections.length
    newNodeY = prevNode.position.y - 60 + bIdx * 120
  } else if (prevNode.type === NODE_TYPES.branch) {
    const outgoingConnections = getOutgoingConnections(afterNodeId)
    const defaultBranchId = prevNode.configuration.defaultBranch?.branchId
    // Prefer the unique branchId — descriptions collide when branches are unnamed.
    // Fall back to the description/'Default' label for older callers that lack it.
    const isDefault =
      (connectionBranchId != null && connectionBranchId === defaultBranchId) ||
      (connectionBranchId == null && connectionLabel === 'Default')
    if (isDefault && prevNode.configuration.defaultBranch) {
      if (
        outgoingConnections.some((c) => c.label === 'Default' || c.branchId === defaultBranchId)
      ) {
        return
      }
      newConnectionLabel = 'Default'
      const branchCount = prevNode.configuration.branches.length
      newNodeY = prevNode.position.y - 60 + branchCount * 120
      branchIndex = -2
    } else {
      branchIndex =
        connectionBranchId != null
          ? prevNode.configuration.branches.findIndex((b) => b.branchId === connectionBranchId)
          : prevNode.configuration.branches.findIndex((b) => b.description === connectionLabel)
      if (branchIndex === -1) return

      const targetBranch = prevNode.configuration.branches[branchIndex]
      newConnectionLabel = targetBranch.description
      // Gate on branchId (labels collide), falling back to label for older connections.
      if (
        outgoingConnections.some((c) =>
          c.branchId ? c.branchId === targetBranch.branchId : c.label === targetBranch.description
        )
      ) {
        return
      }
      newNodeY = prevNode.position.y - 60 + branchIndex * 120
    }
  } else if (prevNode.type === NODE_TYPES.merge) {
    const outgoingConns = getOutgoingConnections(afterNodeId)
    const usedLabels = outgoingConns.map((c) => c.label)
    const availableOptions = MERGE_OPTIONS.filter((opt) => !usedLabels.includes(opt))

    if (typeof connectionLabel === 'string' && availableOptions.includes(connectionLabel)) {
      newConnectionLabel = connectionLabel
      const i = MERGE_OPTIONS.indexOf(connectionLabel)
      // Fan labeled children DOWNWARD from the split node's top; placing one
      // above it crosses the edges of whatever precedes the node.
      newNodeY = prevNode.position.y + i * verticalOffset
    } else if (availableOptions.length > 0) {
      newConnectionLabel = availableOptions[0]
      const i = MERGE_OPTIONS.indexOf(newConnectionLabel)
      newNodeY = prevNode.position.y + i * verticalOffset
    }
  } else if (prevNode.type === NODE_TYPES.wait_node) {
    const config = prevNode.configuration || {}
    const isConditionType = config.waitType === 'wait_until_condition_met'
    const hasMaxWait = hasValidMaxWaitTime(config.maxWaitTime)

    if (isConditionType) {
      const WAIT_NODE_OPTIONS = ['success', 'timeout']
      const outgoingConns = getOutgoingConnections(afterNodeId)
      const usedLabels = outgoingConns.map((c) => c.label)
      const availableOptions = WAIT_NODE_OPTIONS.filter((opt) => !usedLabels.includes(opt)).filter(
        (opt) => opt !== 'timeout' || hasMaxWait
      )

      if (typeof connectionLabel === 'string' && availableOptions.includes(connectionLabel)) {
        newConnectionLabel = connectionLabel
        const i = WAIT_NODE_OPTIONS.indexOf(connectionLabel)
        newNodeY = prevNode.position.y + i * verticalOffset
      } else if (availableOptions.length > 0) {
        newConnectionLabel = availableOptions[0]
        const i = WAIT_NODE_OPTIONS.indexOf(newConnectionLabel)
        newNodeY = prevNode.position.y + i * verticalOffset
      }
    }
  }

  let newNodePosition
  if (node.position && typeof node.position.x === 'number' && typeof node.position.y === 'number') {
    newNodePosition = { ...node.position }
  } else if (isSmartPositioning && parentLoopNodePosition) {
    if (forceAbove) {
      newNodePosition = calculatePositionAboveLoop(parentLoopNodePosition, nodeType)
    } else {
      newNodePosition = calculateSmartPosition(parentLoopNodePosition, nodeType)
    }
  } else {
    const isLabeledSplit =
      prevNode.type === NODE_TYPES.branch ||
      prevNode.type === NODE_TYPES.if_else ||
      prevNode.type === NODE_TYPES.merge ||
      prevNode.type === NODE_TYPES.wait_node
    const GAP = isLabeledSplit ? 220 : 105
    // Width consumed by the predecessor — its real measured/estimated size.
    let prevWidth = nodeSize(prevNode).width
    if (prevNode.type === NODE_TYPES.loop) {
      // When inserting after a loop, account for its expanded body so the new
      // node doesn't land visually inside the loop's bounds.
      const innerNodes = prevNode.configuration?.nodes || []
      if (innerNodes.length > 0 && prevNode.configuration?.isLoopExpanded !== false) {
        const innerBounds = boundsOf(innerNodes, nodeSize)
        prevWidth = Math.max(prevWidth, innerBounds.width + 50)
      }
      // The loop's output handle sits at its right-MIDDLE, so center the next
      // node on that middle — otherwise the edge bows upward more and more as
      // the loop grows taller.
      const loopHeight = nodeSize(prevNode).height
      newNodeY = prevNode.position.y + loopHeight / 2 - 33
    }
    newNodePosition = {
      x: prevNode.position.x + prevWidth + GAP,
      y: newNodeY,
    }
  }

  const currentDate = Date.now()

  const newNode = {
    id: `node-${nodeType}-${currentDate}`,
    nodeIdentifier: `node-${nodeType}-${currentDate}`,
    executionNodeIdentifier: triggerNode.value.nodeIdentifier,
    type: nodeType,
    moduleName: node.moduleName,
    title: getNodeTitle(node, nodeType),
    position: newNodePosition,
    description: '',
    isDescriptionDirty: false,
    configuration: initialConfigurationFor(nodeType),
    attributes: {
      nodeActionCategory: node.category,
      nodeActionPropKey: node.action,
    },
    output: node.output,
    isConfigured: false,
  }

  if (connections.value.some((c) => c.from === afterNodeId && c.to === newNode.id)) {
    return
  }

  let insertIdx = idx + 1
  const isBranchCapableNode =
    [NODE_TYPES.if_else, NODE_TYPES.trigger, NODE_TYPES.branch, NODE_TYPES.merge].indexOf(
      prevNode.type
    ) !== -1 || isWaitNodeWithBranches(prevNode)

  if (!isBranchCapableNode) {
    const childIds = getOutgoingConnections(afterNodeId).map((c) => c.to)
    if (childIds.length > 0) {
      const lastChildIdx = Math.max(
        ...childIds.map((childId) => nodes.value.findIndex((n) => n.id === childId))
      )
      if (lastChildIdx > insertIdx) {
        insertIdx = lastChildIdx + 1
      }
    }
  }

  nodes.value.splice(insertIdx, 0, newNode)

  if (!isBranchCapableNode && nextNodeId) {
    const connIdx = connections.value.findIndex(
      (c) => c.from === afterNodeId && c.to === nextNodeId
    )
    if (connIdx !== -1) connections.value.splice(connIdx, 1)
  }

  if (!wouldCreateCycle(connections.value, afterNodeId, newNode.id)) {
    let branchId

    if (prevNode.type === NODE_TYPES.branch) {
      if (branchIndex === -2 && prevNode.configuration.defaultBranch) {
        branchId = prevNode.configuration.defaultBranch.branchId
      } else if (branchIndex !== -1) {
        branchId = prevNode.configuration.branches[branchIndex]?.branchId
      }
    }
    connections.value.push({
      id: `conn-${Date.now()}-a`,
      from: afterNodeId,
      to: newNode.id,
      type: 'default',
      label: newConnectionLabel,
      reference: newConnectionLabel,
      ...(branchId ? { branchId } : {}),
    })
  }

  if (!isBranchCapableNode) {
    if (
      nextNodeId &&
      !wouldCreateCycle(connections.value, newNode.id, nextNodeId) &&
      ![NODE_TYPES.if_else, NODE_TYPES.branch, NODE_TYPES.merge].includes(newNode.type)
    ) {
      connections.value.push({
        id: `conn-${Date.now()}-b`,
        from: newNode.id,
        to: nextNodeId,
        type: 'default',
        label: '',
        reference: '',
      })
    }
  }

  if (!isBranchCapableNode) {
    // Shift downstream by exactly the space the inserted node consumes.
    const shiftX = nodeSize(newNode).width + 105
    const doNotShift = new Set()
    if (prevNode.type === NODE_TYPES.if_else) {
      const childIds = getOutgoingConnections(afterNodeId).map((c) => c.to)
      childIds.forEach((id) => doNotShift.add(id))
    }

    const shiftDownstream = (
      nodeId,
      visited = new Set(),
      skipNodeId = null,
      doNotShiftSet = new Set()
    ) => {
      if (visited.has(nodeId)) return
      visited.add(nodeId)

      const n = nodes.value.find((node) => node.id === nodeId)
      if (!n) return

      if (n.type !== NODE_TYPES.trigger && n.id !== skipNodeId && !doNotShiftSet.has(n.id)) {
        n.position.x += shiftX
      }

      const downstreamConnections = getOutgoingConnections(nodeId)
      downstreamConnections.forEach((conn) => {
        shiftDownstream(conn.to, visited, skipNodeId, doNotShiftSet)
      })
    }

    if (nextNodeId) {
      shiftDownstream(nextNodeId, new Set(), newNode.id, doNotShift)
    }
  }

  saveToHistory()
}

// Restore the "add a node between two existing nodes" affordance — the "+" on an
// edge. Splits the clicked connection A--label-->B into A--label-->N-->B,
// preserving the original edge's label / branchId / reference on the A->N side so
// it works on a branch's labeled edge (if_else "Is False", branch, wait) just as
// well as a plain linear edge. Handles both top-level edges and edges inside a loop.
function insertNodeOnConnection(connectionId, node) {
  if (viewMode.value) return
  // Locate the connection's container: top-level, or a loop's inner graph.
  let connList = connections.value
  let nodeList = nodes.value
  let loopNode = null
  let connIdx = connList.findIndex((c) => c.id === connectionId)
  if (connIdx === -1) {
    for (const n of nodes.value) {
      if (n.type !== NODE_TYPES.loop || !n.configuration?.connections) continue
      const innerIdx = n.configuration.connections.findIndex((c) => c.id === connectionId)
      if (innerIdx !== -1) {
        loopNode = n
        connList = n.configuration.connections
        nodeList = n.configuration.nodes || []
        connIdx = innerIdx
        break
      }
    }
  }
  if (connIdx === -1) return

  const conn = connList[connIdx]
  const fromIdx = nodeList.findIndex((n) => n.id === conn.from)
  const toNode = nodeList.find((n) => n.id === conn.to)
  if (fromIdx === -1 || !toNode) return

  const nodeType = NODE_TYPES[node.action] ? NODE_TYPES[node.action] : NODE_TYPES.action
  // Merge combines multiple INPUTS — it can't be spliced onto a single edge. Block it.
  // ponytail: silent no-op; add a toast if users find it confusing.
  if (nodeType === NODE_TYPES.merge) return
  // if_else / branch have multiple OUTPUTS, so there's no unambiguous output to
  // reconnect B to. Per product decision: insert the node after A and leave B
  // DISCONNECTED — the true/false (or branch) outputs stay empty for the user to wire.
  const isMultiOutput = nodeType === NODE_TYPES.if_else || nodeType === NODE_TYPES.branch

  const stamp = Date.now()
  const newNodeId = `node-${nodeType}-${stamp}`
  const newNode = {
    id: newNodeId,
    nodeIdentifier: newNodeId,
    executionNodeIdentifier: triggerNode.value.nodeIdentifier,
    type: nodeType,
    moduleName: node.moduleName,
    title: getNodeTitle(node, nodeType),
    // Take B's slot; B (and its whole subtree) shifts right to make room below.
    position: { x: toNode.position.x, y: toNode.position.y },
    description: '',
    isDescriptionDirty: false,
    configuration: initialConfigurationFor(nodeType),
    attributes: { nodeActionCategory: node.category, nodeActionPropKey: node.action },
    output: node.output,
    isConfigured: false,
  }

  const newNodes = [...nodeList]
  newNodes.splice(fromIdx + 1, 0, newNode)

  // Rewire A->B  =>  A--(original label/branchId)-->N-->B. For a multi-output N
  // (if_else / branch) we drop the N->B edge, leaving B disconnected.
  const { label = '', reference = '', branchId } = conn
  const newConns = connList.filter((_, i) => i !== connIdx)
  newConns.push({
    id: `conn-${stamp}-a`,
    from: conn.from,
    to: newNodeId,
    type: 'default',
    label,
    reference: reference || label,
    ...(branchId ? { branchId } : {}),
  })
  if (!isMultiOutput) {
    newConns.push({
      id: `conn-${stamp}-b`,
      from: newNodeId,
      to: conn.to,
      type: 'default',
      label: '',
      reference: '',
    })
  }

  // Make room: shift B and everything downstream right by N's footprint.
  const shiftX = nodeSize(newNode).width + 105
  const seen = new Set()
  const shift = (id) => {
    if (seen.has(id)) return
    seen.add(id)
    const n = newNodes.find((nn) => nn.id === id)
    if (!n) return
    if (n.type !== NODE_TYPES.trigger) n.position.x += shiftX
    newConns.filter((c) => c.from === id).forEach((c) => shift(c.to))
  }
  shift(conn.to)

  if (loopNode) {
    loopNode.configuration.nodes = newNodes
    loopNode.configuration.connections = newConns
  } else {
    nodes.value = newNodes
    connections.value = newConns
  }
  saveToHistory()
  bumpStateVersion()
}

function transformNodesFromApi(rawNodes) {
  return apiGraph.transformNodesFromApi(rawNodes)
}

function transformConnectionsFromApi(rawConnections) {
  return apiGraph.transformConnectionsFromApi(rawConnections)
}

function ensureNodePositions(nodeList, connectionList) {
  layoutHelpers.ensureNodePositions(nodeList, connectionList, sizeOf)
}

function ensureLoopInternalPositions(nodeList) {
  layoutHelpers.ensureLoopInternalPositions(nodeList, sizeOf)
}

function createSmartLayoutForLoopInternal(internalNodes, internalConnections) {
  layoutHelpers.createSmartLayoutForLoopInternal(internalNodes, internalConnections, sizeOf)
}

function createSmartLayout(nodeList, connectionList) {
  layoutHelpers.createSmartLayout(nodeList, connectionList, sizeOf)
}

function getAllNodes() {
  return allNodes.value
}

function getAllConnections() {
  return allConnections.value
}

function findNodeById(nodeId) {
  return allNodes.value.find((node) => node.id === nodeId) || null
}

// References across the graph are keyed by nodeIdentifier, not by canvas id.
function findNodeByIdentifier(nodeIdentifier) {
  if (!nodeIdentifier) return null
  return allNodes.value.find((node) => node.nodeIdentifier === nodeIdentifier) || null
}

function getNestedNodesByParentId(loopNodeId) {
  return allNodes.value.filter((node) => node.parentNodeId === loopNodeId)
}

function getNestedConnectionsByParentId(loopNodeId) {
  return allConnections.value.filter((conn) => conn.parentNodeId === loopNodeId)
}

function getNodeHierarchyPath(nodeId) {
  const path = []
  let currentNode = findNodeById(nodeId)

  while (currentNode && currentNode.parentNodeId) {
    path.unshift(currentNode.parentNodeId)
    currentNode = findNodeById(currentNode.parentNodeId)
  }

  return path
}

function isNodeNested(nodeId) {
  const node = findNodeById(nodeId)
  return node ? node.isNestedNode : false
}

function getNodeNestingLevel(nodeId) {
  const node = findNodeById(nodeId)
  return node ? node._nestingLevel : 0
}

function handleLoopResize({
  id,
  x,
  y,
  width,
  height,
  previousWidth,
  isEditMode: loopEditMode = false,
}) {
  if (loopEditMode) return

  const loopNode = nodes.value.find((n) => n.id === id)
  if (!loopNode) return

  const oldWidth = previousWidth || 320
  const widthChange = width - oldWidth

  const nodesToReposition = nodes.value.filter((node) => {
    if (node.id === id) return false

    const nodeHeight = 65
    const nodeWidth = 240

    const isToTheRight = node.position.x > x + oldWidth

    const loopCenterY = y + height / 2
    const nodeCenterY = node.position.y + nodeHeight / 2
    const verticalDistance = Math.abs(nodeCenterY - loopCenterY)
    const isVerticallyAligned = verticalDistance < 300

    const nodeBottom = node.position.y + nodeHeight
    const loopBottom = y + height
    const wouldGoBelow = node.position.y < loopBottom && nodeBottom > y

    const nodeRight = node.position.x + nodeWidth
    const loopRight = x + width
    const nodeLeft = node.position.x
    const loopLeft = x
    const overlapsHorizontally = !(nodeRight <= loopLeft || nodeLeft >= loopRight)

    const shouldReposition =
      (isToTheRight && isVerticallyAligned) || (wouldGoBelow && overlapsHorizontally)

    return shouldReposition
  })

  nodesToReposition.forEach((node) => {
    const nodeHeight = 65
    let newPosition = { ...node.position }

    const nodeBottom = node.position.y + nodeHeight
    const loopBottom = y + height
    const wouldGoBelow = node.position.y < loopBottom && nodeBottom > y

    if (wouldGoBelow) {
      newPosition.y = y
      newPosition.x = x + width + 50
    } else if (Math.abs(widthChange) >= 10) {
      const oldSpacing = node.position.x - (x + oldWidth)
      newPosition.x = x + width + oldSpacing
      newPosition.x = Math.max(0, newPosition.x)
    }

    node.position = newPosition
  })

  const nodeWidth = 240
  const minGap = 20
  const sorted = nodesToReposition.slice().sort((a, b) => a.position.y - b.position.y)
  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1]
    const curr = sorted[i]
    if (curr.position.x < prev.position.x + nodeWidth + minGap) {
      curr.position.x = prev.position.x + nodeWidth + minGap
    }
  }

  nextTick(() => {})
}

function getNodeTitle(node, nodeType, type = 'title') {
  if (
    nodeType === 'action' &&
    ['get_record', 'get_records', 'create_entry', 'update_entry', 'archive_entry'].indexOf(
      node.action
    ) >= 0
  ) {
    return getActionDisplayName(node.action, node.moduleName)
  }

  return `${__tc((NODE_TYPES_DEFAULT_CONFIGURATION[nodeType] || {})[type] || node.action)}`
}

// Global mouse up handler (mirrors Vue 2 mounted / beforeDestroy)
window.addEventListener('mouseup', handleGlobalMouseUp)
onBeforeUnmount(() => {
  window.removeEventListener('mouseup', handleGlobalMouseUp)
})

// ---------------------------------------------------------------------------
// Provide canvasContext
// ---------------------------------------------------------------------------
const canvasContext = {}

// Read-only views over provider state, exposed as enumerable getters so refs
// unwrap for consumers. Each entry keeps its original expression verbatim
// (including the || fallbacks some consumers rely on).
const contextReads = {
  viewMode: () => viewMode.value,
  nodes: () => nodes.value,
  connections: () => connections.value,
  allNodes: () => allNodes.value,
  allConnections: () => allConnections.value,
  workflowData: () => workflow,
  vueFlowNodes: () => vueFlowNodes.value,
  vueFlowEdges: () => vueFlowEdges.value,
  stateVersion: () => stateVersion.value,
  selectedNode: () => selectedNode.value,
  zoom: () => zoom.value,
  history: () => history.value,
  currentHistoryIndex: () => currentHistoryIndex.value,
  activeConnection: () => activeConnection.value,
  canvasPosition: () => canvasPosition.value,
  canvasWidth: () => canvasWidth.value,
  canvasHeight: () => canvasHeight.value,
  hoveredNode: () => hoveredNode.value,
  hoveredConnection: () => hoveredConnection.value,
  canvasEl: () => canvasEl.value,
  supportData: () => supportData.value || {},
  supportNodeActionData: () => supportNodeActionData.value || [],
  executionNodeIdentifierOptions: () => executionNodeIdentifierOptions.value || [],
  actionNodeSupportedActions: () => actionNodeSupportedActions.value || {},
  supportValueReferenceData: () => supportValueReferenceData.value || {},
  hasNodeBeenSaved: () => hasNodeBeenSaved.value,
  hasWorkflowChanged: () => hasWorkflowChanged.value,
  isEditMode: () => isEditMode.value,
  customFieldsFetchedFor: () => customFieldsFetchedFor.value || {},
  referenceDataCache: () => referenceDataCache.value || {},
}
for (const [key, get] of Object.entries(contextReads)) {
  Object.defineProperty(canvasContext, key, { enumerable: true, get })
}

Object.assign(canvasContext, {
  handleCanvasPositionUpdate,
  updateCanvasSize,
  handleZoomIn,
  handleZoomOut,
  handleResetZoom,
  handleNodeDrag,
  handleNodeDragEnd,
  handleNodeSelect,
  cancelActiveConnection,
  onNodesChange,
  onEdgesChange,
  handleConnectionEnd,
  setPendingSourceHandle,
  validateConnection,
  isValidConnection,
  flushConnectionRejection,
  pendingLabelSelection,
  finalizeLabelSelection,
  cancelLabelSelection,
  removeConnection,
  insertNodeOnConnection,
  setWorkflow,
  setSupportData,
  setSupportNodeActionData,
  mergeDynamicModels,
  handleDrop,
  saveToHistory,
  handleUndo,
  handleRedo,
  handleKeyDown,
  handleKeyUp,
  deleteSelectedNode,
  deleteNode,
  handleAddInnerLoopNode,
  handleAddInnerLoopNodeAfter,
  updateNodeById,
  applyNodeConfig,
  handleNodeHover,
  handleNodeLeave,
  clearSelection,
  handleConnectionHover,
  handleConnectionLeave,
  setCanvasEl,
  handleAddNodeAt,
  setSelectedNode,
  setActionNodeSupportedActions,
  updateNode,
  getAllNodes,
  getAllConnections,
  findNodeById,
  findNodeByIdentifier,
  getNestedNodesByParentId,
  getNestedConnectionsByParentId,
  getNodeHierarchyPath,
  isNodeNested,
  getNodeNestingLevel,
  handleLoopResize,
  resetChangeFlags,
  validateAllNodesConfigured,
  applySmartLayoutOnCurrent,
  setViewMode,
  relayoutOnLoadWithMeasuredSizes,
  relayoutForSizeChange,
  cleanupDanglingExecutionReferences,
  enableChangeTracking,
  fetchReferenceData,
  clearReferenceCache,
  ensurePickerData,
  ensurePickerDataForActions,
})

// Sync the displayed zoom % with Vue Flow's actual viewport (button + wheel zoom).
canvasContext.setZoom = (z) => {
  if (typeof z === 'number' && !Number.isNaN(z)) zoom.value = z
}

// Set true while the node-selection picker is open, so the builder's inline
// side pane reserves its width (the picker is mounted per-node).
canvasContext.pickerOpen = ref(false)

// Set true while the Flow Details (name/description) drawer is open, so it renders
// inside the builder's inline side pane (split-view) like the node-config drawers.
canvasContext.flowDetailsOpen = ref(false)

// Base ("new node") config for a type — used by the drawer's Reset to return a
// node to its freshly-created state. Callers must clone it (non-branch types share
// the NODE_TYPES_DEFAULT_CONFIGURATION constant reference).
canvasContext.initialConfigurationFor = initialConfigurationFor

// Measured (→ estimate) size of a node, so LoopNode can size its dashed box to the
// real bounding box of its inner nodes instead of a fixed per-node guess.
canvasContext.nodeSize = nodeSize

// Lets the builder feed Vue Flow's measured node dimensions into the layout math.
canvasContext.setMeasureFn = setMeasureFn

// Allow WorkflowBuilder to register a callback for canvas drag reset
// (replaces Vue 2 `$emit('reset-canvas-drag')` / `$on('reset-canvas-drag')` pattern)
canvasContext.registerResetCanvasDragCallback = (cb) => {
  _resetCanvasDragCallback.value = cb
}

provide('canvasContext', canvasContext)
</script>

<template>
  <slot />
</template>
