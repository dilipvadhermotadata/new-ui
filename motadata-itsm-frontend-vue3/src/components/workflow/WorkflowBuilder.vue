<template>
  <div class="workflow-builder">
    <div class="wf-canvas-pane">
      <!-- elevate-edges-on-select keeps inner-loop edges above a selected loop box
           (see flattenEdges) -->
      <VueFlow
        ref="vueFlowRef"
        v-model:nodes="flowNodes"
        v-model:edges="flowEdges"
        :default-viewport="{ zoom: 1, x: 0, y: 0 }"
        :min-zoom="0.2"
        :max-zoom="4"
        :connection-mode="ConnectionMode.Strict"
        :connection-line-type="ConnectionLineType.SmoothStep"
        :elevate-edges-on-select="true"
        :connect-on-click="false"
        :nodes-draggable="!viewMode"
        :nodes-connectable="!viewMode"
        :delete-key-code="viewMode ? null : 'Backspace'"
        :elements-selectable="true"
        :multi-selection-key-code="['Control', 'Meta']"
        :selection-key-code="'Shift'"
        :nodes-focusable="true"
        :edges-focusable="true"
        :aria-label="__t('workflow_canvas')"
        :is-valid-connection="canvasContext.isValidConnection"
        class="vue-flow-container"
        pan-on-scroll
        @node-click="onNodeClick"
        @pane-click="handlePaneClick"
        @connect="onConnect"
        @connect-end="onConnectEnd"
        @node-drag="onNodeDrag"
        @node-drag-stop="onNodeDragStop"
        @nodes-change="onFlowNodesChange"
        @edges-change="onEdgesChange"
        @nodes-initialized="onNodesInitialized"
        @move="onViewportMove"
        @dragover.prevent
        @drop="onDrop"
      >
        <template #edge-custom="edgeProps">
          <WorkflowEdge v-bind="edgeProps" />
        </template>

        <template #node-custom="nodeProps">
          <WorkflowNode
            :node="nodeProps.data"
            :is-selected="nodeProps.selected"
            :view-mode="viewMode"
            @edit-node="handleEditNode"
            @delete-node="handleDeleteNode"
            @view-node="handleEditNode"
            @add-node-after="handleAddNodeAfter"
          />
        </template>

        <template #node-loop="nodeProps">
          <LoopNode
            :node="nodeProps.data"
            :is-selected="nodeProps.selected"
            :view-mode="viewMode"
            @edit-node="handleEditNode"
            @delete-node="handleDeleteNode"
            @view-node="handleEditNode"
            @add-node-after="handleAddNodeAfter"
          />
        </template>
      </VueFlow>

      <WorkflowToolbar
        @zoom-in="handleZoomIn"
        @zoom-out="handleZoomOut"
        @reset-zoom="handleResetZoom"
        @undo="canvasContext.handleUndo"
        @redo="canvasContext.handleRedo"
        @reset-layout="handleResetLayout"
      />
    </div>

    <!-- Inline side panel: the edit/selection drawers render INTO this pane
         (via :get-container + :mask=false), so the canvas shrinks beside them
         instead of being overlaid. -->
    <div
      ref="sidePaneRef"
      class="wf-side-pane"
      :class="{
        'wf-side-pane--open': sidePanelOpen,
        'wf-side-pane--stable': paneStable,
        'wf-side-pane--resizing': paneResizing,
      }"
      :style="paneStyle"
    >
      <div v-if="sidePanelOpen" class="wf-side-pane__resizer" @mousedown="startPaneResize">
        <span class="wf-side-pane__grip" aria-hidden="true">
          <span v-for="n in 6" :key="n" class="wf-side-pane__grip-dot" />
        </span>
      </div>
    </div>

    <NodeEditDrawer
      v-if="isEditDrawerOpen"
      :open="isEditDrawerOpen"
      :get-container="getSidePane"
      :mask="false"
      :node="canvasContext.selectedNode"
      :view-mode="viewMode"
      @asset-type-module-change="emit('asset-type-module-change', $event)"
      @submit="handleNodeEditSubmit"
      @cancel="handleNodeEditCancel"
      @add-node-after="handleAddNodeAfter"
      @go-to-node="handleGoToNode"
      @delete-node="handleDeleteFromDrawer"
    />

    <Teleport to="body">
      <div
        v-if="canvasContext.pendingLabelSelection.value"
        class="label-select-anchor"
        :style="labelPopupStyle"
      >
        <MPopover
          trigger="click"
          placement="left"
          overlay-class-name="label-select-overlay"
          :open="true"
          @update:open="(open) => !open && cancelLabelPick()"
        >
          <template #trigger>
            <div class="label-select-anchor-dot" />
          </template>
          <template #content="{ hide }">
            <div class="label-select-popup" @click.stop>
              <div class="label-select-header">{{ __t('select_connection_label') }}</div>
              <div
                v-for="opt in canvasContext.pendingLabelSelection.value.options"
                :key="opt.branchId || opt.label"
                class="label-select-option"
                @click="pickLabel(opt, hide)"
              >
                {{ opt.label }}
              </div>
            </div>
          </template>
        </MPopover>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed, watch, inject, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { VueFlow, ConnectionMode, ConnectionLineType } from '@vue-flow/core'
import IsEqual from 'lodash/isEqual'
import { useI18n } from '@/composables/useI18n'

import '@vue-flow/core/dist/style.css'
import '@vue-flow/core/dist/theme-default.css'

import WorkflowToolbar from './WorkflowToolbar.vue'
import WorkflowNode from './WorkflowNode.vue'
import LoopNode from './LoopNode.vue'
import WorkflowEdge from './WorkflowEdge.vue'
import NodeEditDrawer from './NodeEditDrawer.vue'

defineOptions({ name: 'WorkflowBuilder' })

const { __t } = useI18n()

const props = defineProps({
  viewMode: { type: Boolean, default: false },
})

const emit = defineEmits(['mounted', 'canvas-mounted', 'asset-type-module-change'])

const canvasContext = inject('canvasContext')

watch(
  () => props.viewMode,
  (value) => canvasContext?.setViewMode?.(value),
  { immediate: true }
)

// ---------------------------------------------------------------------------
// Vue Flow — UNCONTROLLED mode (default).
// Per Vue Flow docs: pass :nodes and :edges as props. Vue Flow manages internal
// state automatically. We just seed from canvasContext on structural changes.
// ---------------------------------------------------------------------------
// VueFlow exposes its own store instance via template ref (via __expose).
// We use this instead of useVueFlow() in the parent, which Vue Flow explicitly
// forbids (USEVUEFLOW_OPTIONS error) when options are passed, and without
// options creates a disconnected store.
const vueFlowRef = ref(null)

const flowNodes = ref([])
const flowEdges = ref([])

// Seed from canvasContext on:
//   (a) structural changes (node/edge id list changes), OR
//   (b) any state mutation (updateNode, undo/redo, setWorkflow, etc.) via stateVersion.
// The structure-key avoids feedback loops when Vue Flow drags positions internally.
// stateVersion catches in-place content updates the structure-key would miss.
let lastStructureKey = ''
let lastStateVersion = -1
watch(
  () => {
    const n = canvasContext.vueFlowNodes || []
    const e = canvasContext.vueFlowEdges || []
    return {
      key: n.map((x) => x.id).join(',') + '|' + e.map((x) => x.id).join(','),
      version: canvasContext.stateVersion,
    }
  },
  async ({ key, version }) => {
    const structuralChange = key !== lastStructureKey
    const versionChange = version !== lastStateVersion
    if (!structuralChange && !versionChange) return
    lastStructureKey = key
    lastStateVersion = version

    const newNodes = (canvasContext.vueFlowNodes || []).map((n) => ({ ...n }))
    const newEdges = (canvasContext.vueFlowEdges || []).map((e) => ({ ...e }))

    flowNodes.value = newNodes
    await nextTick()
    flowEdges.value = newEdges
    if (vueFlowRef.value?.setEdges) {
      vueFlowRef.value.setEdges(newEdges)
    }
    await nextTick()
    vueFlowRef.value?.updateNodeInternals?.()
  },
  { immediate: true }
)

// Constrain inner-loop children to the white (content) area. Must clear the
// loop header (top ~40px) AND the ~28px type pill that renders above each inner
// node's card, so a dragged node can't push its pill up into the header band.
// Kept in sync with the render-time offset in WorkflowProvider's vueFlowNodes.
const LOOP_HEADER_HEIGHT = 80
const LOOP_CONTENT_PADDING_X = 24
const LOOP_BOTTOM_PADDING = 24

function clampInnerLoopPosition(node) {
  if (!node || !node.parentNode) return null

  const parent = vueFlowRef.value?.findNode?.(node.parentNode)
  let parentHeight = parent?.dimensions?.height
  let parentWidth = parent?.dimensions?.width

  if (!parentHeight || !parentWidth) {
    const parentEl = document.querySelector(`.vue-flow__node[data-id="${node.parentNode}"]`)
    if (parentEl) {
      const rect = parentEl.getBoundingClientRect()
      const zoom = vueFlowRef.value?.getViewport?.().zoom || 1
      parentHeight = parentHeight || rect.height / zoom
      parentWidth = parentWidth || rect.width / zoom
    }
  }
  parentHeight = parentHeight || 240
  parentWidth = parentWidth || 320

  const childHeight = node.dimensions?.height || 60
  const childWidth = node.dimensions?.width || 220

  const minY = LOOP_HEADER_HEIGHT
  const maxY = Math.max(minY, parentHeight - childHeight - LOOP_BOTTOM_PADDING)
  const minX = LOOP_CONTENT_PADDING_X
  const maxX = Math.max(minX, parentWidth - childWidth - LOOP_CONTENT_PADDING_X)

  let { x, y } = node.position
  if (y < minY) y = minY
  if (y > maxY) y = maxY
  if (x < minX) x = minX
  if (x > maxX) x = maxX

  if (y === node.position.y && x === node.position.x) return null
  return { x, y }
}

function applyInnerLoopClamp(node) {
  const clamped = clampInnerLoopPosition(node)
  if (!clamped) return
  // Mutate the reactive store node directly AND sync through updateNode so
  // Vue Flow's internal drag state picks up the new position on the next frame.
  node.position = clamped
  vueFlowRef.value?.updateNode?.(node.id, { position: clamped })
}

function onNodeDrag({ node }) {
  applyInnerLoopClamp(node)
}

// Sync drag positions back to canvasContext (drag stop only).
// IMPORTANT: we must find the ORIGINAL node reference (from workflow.nodes),
// not a flattened/spread copy — otherwise the mutation doesn't stick and the
// next state-sync (eg. loop collapse) resets positions to the API defaults.
function onNodeDragStop({ node }) {
  // Final clamp: if Vue Flow ignored our live mutation during drag, this
  // snaps the dropped position back into the loop's content area.
  const clamped = clampInnerLoopPosition(node)
  if (clamped) {
    node.position = clamped
    vueFlowRef.value?.updateNode?.(node.id, { position: clamped })
  }

  const topLevel = canvasContext.nodes || []

  // Top-level node: mutate the actual object inside workflow.nodes
  const topNode = topLevel.find((n) => n.id === node.id)
  if (topNode) {
    topNode.position = { x: node.position.x, y: node.position.y }
    return
  }

  // Inner loop child: mutate the actual inner node inside loop.configuration.nodes
  for (const loopNode of topLevel) {
    if (loopNode.type !== 'loop' || !loopNode.configuration?.nodes) continue
    const inner = loopNode.configuration.nodes.find((n) => n.id === node.id)
    if (inner) {
      inner.position = { x: node.position.x, y: node.position.y }
      return
    }
  }
}

// Sync edge removals (via delete button or keyboard) back to canvasContext
function onEdgesChange(changes) {
  changes.forEach((change) => {
    if (change.type === 'remove') {
      canvasContext.removeConnection(change.id)
    }
  })
}

function handleZoomIn() {
  vueFlowRef.value?.zoomIn()
}
function handleZoomOut() {
  vueFlowRef.value?.zoomOut()
}
function handleResetZoom() {
  // Match legacy behaviour: reset to zoom 1 at origin
  vueFlowRef.value?.setViewport({ zoom: 1, x: 0, y: 0 })
}

// Keep the toolbar's zoom % in sync with Vue Flow's real viewport. Fires for
// button zoom (animated), pinch/wheel zoom, and pan.
function onViewportMove() {
  const z = vueFlowRef.value?.getViewport?.()?.zoom
  if (typeof z === 'number') canvasContext.setZoom?.(z)
}

// Real measured size of a node from Vue Flow (null until measured).
function measureNode(id) {
  const d = vueFlowRef.value?.findNode?.(id)?.dimensions
  return d && d.width > 0 && d.height > 0 ? { width: d.width, height: d.height } : null
}

// Push the given nodes' resolved positions into Vue Flow. Replacing the nodes array
// alone does NOT move already-mounted nodes — Vue Flow keeps internal position state
// (same reason onNodeDragStop calls updateNode, see above). So after the overlap
// resolver mutates positions in the store, we updateNode() the ones that moved or the
// resolved layout never reaches the screen.
function syncResolvedPositions(movedIds) {
  const vf = vueFlowRef.value
  if (!vf?.updateNode || !movedIds?.length) return
  const byId = new Map((canvasContext.nodes || []).map((n) => [n.id, n]))
  movedIds.forEach((id) => {
    const n = byId.get(id)
    if (n?.position) {
      vf.updateNode(id, { position: { x: n.position.x, y: n.position.y } })
    }
  })
}

// Vue Flow fires this once it has measured the real DOM nodes. We (a) hand the
// provider a live size accessor so all positioning math (reset, add-node) uses
// real sizes, and (b) run a one-shot measured relayout to correct the
// estimate-based first pass — but only when we auto-generated positions
// (saved workflows keep theirs). Then fit the view.
let initialMeasureDone = false
let didFocusTriggerOnOpen = false
function onNodesInitialized() {
  canvasContext.setMeasureFn?.(measureNode)
  const didRelayout = canvasContext.relayoutOnLoadWithMeasuredSizes?.()
  if (didRelayout) {
    nextTick(() => handleResetZoom())
  }
  // On first open, put the trigger at the LEFT-CENTER of the canvas — the same spot a
  // brand-new workflow places it — so a workflow opens on its entry point. One-shot:
  // later re-measures must not yank the view.
  if (!didFocusTriggerOnOpen) {
    didFocusTriggerOnOpen = true
    focusTrigger()
  }
  initialMeasureDone = true
}

// When a node's measured size changes after load — a node added (DOM grows), a
// Branch grows a row per condition, or a Loop expands — it can overlap neighbours
// placed for its old size. Debounce, then ask the provider to nudge ONLY the
// overlapping nodes clear. Everyone else keeps the position the user gave them —
// we never re-run the full layout here (that would clobber the manual arrangement).
let sizeReflowTimer = null
function onFlowNodesChange(changes) {
  changes.forEach((change) => {
    if (change.type === 'remove') {
      canvasContext.deleteNode(change.id)
    }
  })
  if (!initialMeasureDone) return
  const sizeChanged = (changes || []).some(
    (c) => c.type === 'dimensions' && (c.dimensions || c.resizing === false)
  )
  if (!sizeChanged) return
  clearTimeout(sizeReflowTimer)
  sizeReflowTimer = setTimeout(() => {
    syncResolvedPositions(canvasContext.relayoutForSizeChange?.())
  }, 120)
}

// Reset node positions via the smart-layout algorithm (provider), then
// fit the viewport to the repositioned graph so everything is visible.
function handleResetLayout() {
  if (canvasContext.applySmartLayoutOnCurrent) {
    canvasContext.applySmartLayoutOnCurrent()
    canvasContext.saveToHistory?.()
  }
  // Fit the viewport after positions are applied (next tick so Vue Flow
  // has absorbed the new node dimensions/positions first).
  nextTick(() => {
    handleResetZoom()
  })
}

// ---------------------------------------------------------------------------
// Local state
// ---------------------------------------------------------------------------
const isEditDrawerOpen = ref(false)

// Inline split-view side panel. The edit drawer and the node-selection picker
// render INTO `sidePaneRef` (via get-container), and the pane reserves its width
// only while one of them is open — so the canvas shrinks beside it.
const sidePaneRef = ref(null)
const getSidePane = () => sidePaneRef.value
const sidePanelOpen = computed(
  () =>
    isEditDrawerOpen.value ||
    Boolean(canvasContext.pickerOpen?.value) ||
    Boolean(canvasContext.flowDetailsOpen?.value)
)

// The pane slides in only on the FIRST open (expanding from zero width). Once it
// is stably open, swapping one drawer for another (edit -> picker, etc.) keeps the
// same width, so the inner ant-drawer slide is pure noise — we disable it via
// `paneStable` so swaps are instant instead of cross-sliding.
const paneStable = ref(false)
let paneStableTimer = null
watch(sidePanelOpen, (open) => {
  if (paneStableTimer) {
    clearTimeout(paneStableTimer)
    paneStableTimer = null
  }
  if (open) {
    // Wait for the flex-basis open animation (0.2s) to finish, then lock swaps instant.
    paneStableTimer = setTimeout(() => {
      paneStable.value = true
    }, 220)
  } else {
    paneStable.value = false
  }
})
onBeforeUnmount(() => {
  if (paneStableTimer) clearTimeout(paneStableTimer)
})

// Resizable pane: drag the left edge to widen/narrow. Width persists across opens.
// Clamped so it stays usable (min) and never eats the canvas (max). Below ~500px the
// node config falls back to a stacked 2-line layout via a container query.
const PANE_MIN = 400
const PANE_MAX = 650
const PANE_DEFAULT = 550
// Versioned key: the default (550) and range (400–650) changed, so an old saved width
// (e.g. a 650 left over from the previous 416–650 range) must not override the new
// default. Bumping the suffix retires those values so everyone re-lands on 550.
const PANE_WIDTH_KEY = 'wf-side-pane-width-v2'
const storedPaneWidth = Number(localStorage.getItem(PANE_WIDTH_KEY))
const paneWidth = ref(
  storedPaneWidth >= PANE_MIN && storedPaneWidth <= PANE_MAX ? storedPaneWidth : PANE_DEFAULT
)
const paneResizing = ref(false)
const paneStyle = computed(() =>
  sidePanelOpen.value ? { flexBasis: `${paneWidth.value}px`, width: `${paneWidth.value}px` } : {}
)
function startPaneResize(e) {
  e.preventDefault()
  const startX = e.clientX
  const startW = paneWidth.value
  paneResizing.value = true
  const onMove = (ev) => {
    // Pane sits on the right; dragging its left edge leftward (smaller clientX) widens it.
    const next = startW + (startX - ev.clientX)
    paneWidth.value = Math.min(PANE_MAX, Math.max(PANE_MIN, next))
  }
  const onUp = () => {
    paneResizing.value = false
    localStorage.setItem(PANE_WIDTH_KEY, String(paneWidth.value))
    window.removeEventListener('mousemove', onMove)
    window.removeEventListener('mouseup', onUp)
  }
  window.addEventListener('mousemove', onMove)
  window.addEventListener('mouseup', onUp)
}

// Single-panel side pane. Opening the edit panel closes any open picker. The
// reverse (an INDEPENDENT canvas picker closing the edit panel) is driven by the
// picker calling closeEditPanel() — NOT a blanket watch, because the "add next
// step" picker is a CHILD of the edit panel and must not unmount it.
watch(isEditDrawerOpen, (open) => {
  if (open && canvasContext.pickerOpen) canvasContext.pickerOpen.value = false
})
canvasContext.closeEditPanel = () => {
  isEditDrawerOpen.value = false
}
canvasContext.openEditPanel = () => {
  isEditDrawerOpen.value = true
}

// Remember which node the config drawer is editing. `selectedNode` can be cleared out
// from under us at delete time (keyboard Delete sets it to {} in the same tick it removes
// the node), so we can't read the id when we need to close — capture it while open.
const drawerNodeId = ref(null)
watch([isEditDrawerOpen, () => canvasContext.selectedNode?.id], ([open, id]) => {
  if (open && id) drawerNodeId.value = id
  else if (!open) drawerNodeId.value = null
})

watch(
  () => (drawerNodeId.value ? Boolean(canvasContext.findNodeById?.(drawerNodeId.value)) : true),
  (stillExists) => {
    if (isEditDrawerOpen.value && drawerNodeId.value && !stillExists) {
      isEditDrawerOpen.value = false
      canvasContext.clearSelection?.()
      drawerNodeId.value = null
    }
  }
)

onMounted(() => {
  window.addEventListener('keydown', canvasContext.handleKeyDown)
  window.addEventListener('keyup', canvasContext.handleKeyUp)
  nextTick(() => {
    emit('mounted')
    emit('canvas-mounted', null)
  })
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', canvasContext.handleKeyDown)
  window.removeEventListener('keyup', canvasContext.handleKeyUp)
})

// ---------------------------------------------------------------------------
// Node events
// ---------------------------------------------------------------------------
function onNodeClick({ event, node }) {
  // Ignore click if holding modifiers (Ctrl/Cmd/Shift) so native Vue Flow multi-select can work without opening the drawer
  if (event.ctrlKey || event.metaKey || event.shiftKey) return

  if (node.data) {
    canvasContext.setSelectedNode(node.data)
    isEditDrawerOpen.value = true
    // Pan the clicked node into the shrunk canvas so it isn't hidden under the drawer.
    focusNodeInView(node.id)
  }
}

function handleEditNode(node) {
  canvasContext.setSelectedNode(node)
  isEditDrawerOpen.value = true
}

function handleDeleteNode(node) {
  canvasContext.deleteNode(node.id)
  // Deleting via the node's own button must also close the drawer if it's open on
  // that node — otherwise it lingers editing a node that no longer exists.
  if (isEditDrawerOpen.value && canvasContext.selectedNode?.id === node.id) {
    isEditDrawerOpen.value = false
    canvasContext.clearSelection()
  }
}

function handleAddNodeAfter(nodeData, afterNodeId, mode) {
  // Figure out which loop (if any) the afterNode lives inside
  const parentLoop = (canvasContext.nodes || []).find(
    (n) =>
      n.type === 'loop' && (n.configuration?.nodes || []).some((inner) => inner.id === afterNodeId)
  )

  if (mode === 'loop_inner_first_node') {
    // Adding the FIRST inner node from LoopNode's "Add nodes to loop" button.
    canvasContext.handleAddInnerLoopNode?.(nodeData, afterNodeId)
  } else if (parentLoop) {
    // Adding after an EXISTING inner node: route into the same loop.
    canvasContext.handleAddInnerLoopNodeAfter?.(
      nodeData,
      afterNodeId,
      parentLoop.id,
      nodeData.connectionLabel,
      nodeData.connectionBranchId
    )
  } else {
    canvasContext.handleAddNodeAt(
      nodeData,
      afterNodeId,
      nodeData.connectionLabel,
      nodeData.connectionBranchId
    )
  }

  // After the node is inserted, auto-open the edit drawer for the new node
  // (matches legacy `add-node-and-edit` flow). Use the correct list based on
  // WHERE the node was inserted:
  //  - Inside a loop: look in parentLoop.configuration.nodes
  //  - After a top-level node (incl. a loop): look in workflow.nodes (top-level)
  nextTick(() => {
    let newNode = null
    if (mode === 'loop_inner_first_node') {
      // Added as the first inner node of afterNodeId (a loop)
      const loop = (canvasContext.nodes || []).find((n) => n.id === afterNodeId)
      const innerList = loop?.configuration?.nodes || []
      newNode = innerList[innerList.length - 1] || null
    } else if (parentLoop) {
      // Added after an existing inner node — pick the last inner node
      const innerList = parentLoop.configuration?.nodes || []
      newNode = innerList[innerList.length - 1] || null
    } else {
      // Added at top level
      const topLevel = canvasContext.nodes || []
      const idx = topLevel.findIndex((n) => n.id === afterNodeId)
      if (idx >= 0) newNode = topLevel[idx + 1] || null
      if (!newNode && topLevel.length) newNode = topLevel[topLevel.length - 1]
    }
    if (newNode) {
      canvasContext.setSelectedNode(newNode)
      isEditDrawerOpen.value = true
      // Scroll the just-added node into view (pan only — keep the current zoom).
      focusNodeInView(newNode.id)
    }
  })
}

// Scroll a freshly-added node into the VISIBLE canvas (pan only — keep the zoom).
// The edit drawer opens in a split-view side pane, shrinking the canvas via a
// flex-basis 0.2s animation. fitView centres within Vue Flow's CURRENT dimensions,
// so we must wait for that animation to finish — otherwise it centres the node in
// the still-full-width canvas and it ends up hidden UNDER the drawer. Matches the
// 220ms `paneStable` timing.
function focusNodeInView(nodeId) {
  setTimeout(() => fitNodeIntoView(nodeId), 260)
}

// fitView only fits MEASURED nodes, so a just-added node may need a couple of
// frames before it's sized — retry briefly until measurable, then fitView with
// min/max zoom clamped to the CURRENT zoom so it pans without rescaling.
function fitNodeIntoView(nodeId, attempt = 0) {
  const vf = vueFlowRef.value
  if (!vf?.fitView) return
  const target = vf.findNode?.(nodeId)
  const measured = target?.dimensions?.width && target?.dimensions?.height
  if (!measured) {
    if (attempt < 12) setTimeout(() => fitNodeIntoView(nodeId, attempt + 1), 40)
    return
  }
  const zoom = vf.getViewport?.().zoom ?? 1
  vf.fitView({ nodes: [nodeId], minZoom: zoom, maxZoom: zoom, padding: 0.3, duration: 600 })
}

// Pan so the trigger lands at the LEFT-CENTRE — the spot a brand-new workflow places it
// (centerNodesWithLeftMargin: left margin 100, centred in the window height, biased up by
// its 80px verticalOffset) — not centred like fitView. Wait 260ms for the edit-drawer
// split animation, then set the pane transform: viewport = targetScreen − nodePos·zoom.
function focusTriggerAtStart(nodeId) {
  setTimeout(() => {
    const vf = vueFlowRef.value
    const node = vf?.findNode?.(nodeId)
    if (!vf?.setViewport || !node) return
    const zoom = vf.getViewport?.().zoom ?? 1
    const h = node.dimensions?.height || 72
    vf.setViewport(
      {
        x: 100 - node.position.x * zoom,
        y: (window.innerHeight - h * zoom) / 2 - 80 * zoom - node.position.y * zoom,
        zoom,
      },
      { duration: 600 }
    )
  }, 260)
}

// Pan the trigger to the left-centre spot. Exposed so workflow-form can reuse it after
// loading a version (view/restore) — same landing as a normal open.
function focusTrigger() {
  const trigger = (canvasContext.nodes || []).find((n) => n.type === 'trigger')
  if (trigger) focusTriggerAtStart(trigger.id)
}

// Expose the viewport-focus helpers so other components (e.g. the save-validation flow
// and version view/restore in workflow-form) can drive the viewport — only
// WorkflowBuilder holds the connected Vue Flow instance (useVueFlow() elsewhere is a
// disconnected store). Registered in the setup body so it survives HMR.
canvasContext.scrollNodeIntoView = fitNodeIntoView
canvasContext.focusTrigger = focusTrigger

function onConnect(connectionData) {
  canvasContext.handleConnectionEnd(connectionData)
}

// Vue Flow rejects an invalid drop silently (isValidConnection runs with notifications
// suppressed, and `connect` never fires). Report the reason once the drag is over.
function onConnectEnd() {
  canvasContext.flushConnectionRejection?.()
}

function onDrop(event) {
  canvasContext.handleDrop(event)
}

// ---------------------------------------------------------------------------
// Label-selection popup (after drag-connect from a multi-output node)
// ---------------------------------------------------------------------------
const labelPopupStyle = ref({})

function updateLabelPopupPosition() {
  const pending = canvasContext.pendingLabelSelection.value
  if (!pending) {
    labelPopupStyle.value = {}
    return
  }
  const el = document.querySelector(`[data-node-id="${pending.targetNodeId}"]`)
  if (!el) {
    labelPopupStyle.value = {
      position: 'fixed',
      top: '50%',
      left: '50%',
      transform: 'translate(-50%, -50%)',
    }
    return
  }
  const rect = el.getBoundingClientRect()
  labelPopupStyle.value = {
    position: 'fixed',
    top: `${rect.top + rect.height / 2}px`,
    left: `${rect.left - 8}px`,
    transform: 'translate(-100%, -50%)',
  }
}

watch(
  () => canvasContext.pendingLabelSelection.value,
  (val) => {
    if (val) nextTick(updateLabelPopupPosition)
  }
)

function pickLabel(opt, hide) {
  canvasContext.finalizeLabelSelection(opt.label, opt.branchId)
  if (typeof hide === 'function') hide()
}

function cancelLabelPick() {
  canvasContext.cancelLabelSelection()
}

function onLabelKeydown(e) {
  if (e.key === 'Escape' && canvasContext.pendingLabelSelection.value) {
    cancelLabelPick()
  }
}

onMounted(() => {
  window.addEventListener('keydown', onLabelKeydown)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onLabelKeydown)
})

// ---------------------------------------------------------------------------
// Edit drawer
// ---------------------------------------------------------------------------
function handleNodeEditCancel() {
  isEditDrawerOpen.value = false
  canvasContext.clearSelection()
}

// The edit panel is a persistent split-view now (not an overlay drawer), so a
// click on empty canvas must NOT dismiss it. We also must NOT clearSelection while
// it's open — that empties selectedNode and makes NodeEditDrawer fall back to the
// trigger node. Only deselect when no panel is open.
function handlePaneClick() {
  if (isEditDrawerOpen.value) return
  canvasContext.clearSelection()
}

// Breadcrumb "Go to <source> Node": reselect the source node — the drawer stays
// open and reloads in place to that node.
function handleGoToNode(nodeId) {
  const all = canvasContext.getAllNodes ? canvasContext.getAllNodes() : canvasContext.nodes || []
  const node = all.find((n) => n.id === nodeId)
  if (node) {
    // The node selected by a prior CLICK keeps Vue Flow's transient `selected`
    // flag (a black border), which `setSelectedNode` doesn't clear. Navigating
    // here would then show TWO selected borders — the clicked node and the
    // target. Clear Vue Flow's selection and select the target so VF and the app
    // agree on a single selected node (also keeps Delete/keyboard on the right one).
    const vf = vueFlowRef.value
    if (vf?.removeSelectedElements) vf.removeSelectedElements()
    const graphNode = vf?.findNode?.(nodeId)
    if (graphNode && vf?.addSelectedNodes) vf.addSelectedNodes([graphNode])

    canvasContext.setSelectedNode(node)
    isEditDrawerOpen.value = true
    // Pan the navigated-to node into view (same as a click) so it isn't under the drawer.
    focusNodeInView(nodeId)
  }
}

// Delete from the config drawer's header: remove the node and close the drawer.
function handleDeleteFromDrawer(nodeId) {
  canvasContext.deleteNode(nodeId)
  isEditDrawerOpen.value = false
  canvasContext.clearSelection()
}

function handleNodeEditSubmit(formData) {
  const selectedNode = canvasContext.selectedNode

  if (selectedNode && selectedNode.isNestedNode) {
    canvasContext.updateNode(formData)
  } else {
    const originalData = {
      title: selectedNode.title,
      description: selectedNode.description,
      executionNodeIdentifier: selectedNode.executionNodeIdentifier,
      configuration: selectedNode.configuration,
      output: selectedNode.output,
    }
    // Always call updateNode if the node isn't yet marked configured — even
    // if the form data equals the existing data (e.g. user opened drawer for
    // a freshly-added node and pressed Save without changes). This ensures
    // isConfigured flips to true and the red unconfigured border clears.
    if (!IsEqual(originalData, formData) || !selectedNode.isConfigured) {
      canvasContext.updateNode(formData)
    }
  }
  // Close the drawer after Save: committing should dismiss the drawer, not keep
  // it open or reload it to a blank node.
  isEditDrawerOpen.value = false
  canvasContext.clearSelection()
}
</script>

<style lang="less" scoped>
.workflow-builder {
  position: relative;
  width: 100%;
  height: 100%;
  // `clip` (not `hidden`): hidden still allows PROGRAMMATIC scrolling, so when the
  // Node Selection picker's search input autofocuses in the right-side pane, the
  // browser scroll-into-view shifted this container ~416px left and back (the canvas
  // "jumped"). `clip` makes it non-scrollable, so focus can't move it.
  overflow: clip;
  display: flex;

  // Canvas side: shrinks when the side pane opens.
  .wf-canvas-pane {
    position: relative;
    flex: 1 1 auto;
    min-width: 0;
    height: 100%;
  }

  // Inline panel host: drawers teleport their DOM here (get-container). Reserves
  // width only while open, so the canvas resizes beside it (not overlaid).
  .wf-side-pane {
    position: relative;
    flex: 0 0 0px;
    width: 0;
    height: 100%;
    // Query container: node config inside the drawer switches to a stacked 2-line
    // layout below ~500px (see condition-input / update-action `@container` rules).
    container: wf-pane / inline-size;
    transition:
      flex-basis 0.2s ease,
      width 0.2s ease;

    // The drawer (MDrawer) teleports here via getContainer — flatten it into a
    // panel that fills the pane: absolute within the pane, no overlay shadow.
    :deep(.ant-drawer) {
      position: absolute;
    }
    :deep(.ant-drawer-content-wrapper) {
      box-shadow: none !important;
      width: 100% !important;
    }
  }
  .wf-side-pane--open {
    // Width itself is inline (paneStyle) so it's drag-resizable; this only sets the divider.
    border-left: 1px solid var(--border-color);
    transition: border-color 0.15s ease;

    &:has(.wf-side-pane__resizer:hover),
    &:has(.wf-side-pane__resizer:active) {
      border-left-color: var(--primary);
    }
  }
  // While dragging the edge, the width tracks the cursor 1:1 — the open animation
  // would otherwise lag a frame behind and feel rubbery.
  .wf-side-pane--resizing {
    transition: none !important;
    border-left-color: var(--primary);
  }
  // Grab strip on the pane's left edge. Sits above the teleported ant-drawer
  // (z-index ~1000), so it stays clickable even though the drawer fills the pane.
  // Widened to comfortably hold the centred pill grip; the visible 1px divider is
  // the pane border, so the strip itself stays transparent.
  .wf-side-pane__resizer {
    position: absolute;
    top: 0;
    left: -7px;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 16px;
    height: 100%;
    z-index: 1001;
    cursor: col-resize;

    // Pill grip centred on the divider (the Figma handle): a rounded capsule holding
    // a 2×3 dot grid. Hidden until the strip is hovered / actively dragged, then it
    // fades in primary-tinted.
    .wf-side-pane__grip {
      display: grid;
      grid-template-columns: repeat(2, 2px);
      grid-auto-rows: 2px;
      gap: 3px 3px;
      align-content: center;
      justify-content: center;
      width: 16px;
      height: 30px;
      background: var(--page-background-color);
      border: 1px solid var(--border-color);
      border-radius: 8px;
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
      opacity: 0;
      transition: opacity 0.15s ease;
    }
    .wf-side-pane__grip-dot {
      width: 2px;
      height: 2px;
      background: var(--neutral-regular);
      border-radius: 50%;
    }
    &:hover .wf-side-pane__grip,
    &:active .wf-side-pane__grip {
      opacity: 1;
      border-color: var(--primary);
      .wf-side-pane__grip-dot {
        background: var(--primary);
      }
    }
  }
  // Once the pane is stably open, swapping drawers must not re-slide — the width
  // is unchanged, so the ant-drawer transform animation only causes an awkward
  // cross-slide. Kill it so swaps are instant; the first open still slides via the
  // flex-basis transition above.
  .wf-side-pane--stable {
    :deep(.ant-drawer-content-wrapper),
    :deep(.ant-drawer-content) {
      transition: none !important;
    }
  }

  .vue-flow-container {
    width: 100%;
    height: 100%;

    :deep(.vue-flow__pane) {
      background-color: var(--neutral-lightest);
      background-image: radial-gradient(
        circle at 1px 1px,
        var(--neutral-lighter) 1px,
        transparent 1px
      );
      background-size: 10px 10px;
    }
  }
}
</style>

<!-- Non-scoped (intentional global): Vue Flow SVG internals and the body-
     teleported label-select popover can't be reached by scoped styles. Kept in a
     sibling .less so these global overrides are explicit, not loose inline CSS. -->
<style lang="less" src="./WorkflowBuilder.less"></style>
