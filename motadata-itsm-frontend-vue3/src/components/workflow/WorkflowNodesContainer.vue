<template>
  <div
    class="nodes-container"
    :style="{
      transform: `translate(${position.x}px, ${position.y}px)`,
    }"
  >
    <component
      :is="node.type === 'loop' ? LoopNode : WorkflowNode"
      v-for="node in nodesWithConnections"
      :key="node.id"
      :ref="
        (el) => {
          if (el) nodeRefs[node.id] = el
        }
      "
      :node="node"
      :is-selected="selectedNode[node.id]"
      :view-mode="viewMode"
      @node-drag="handleNodeDrag"
      @node-drag-end="handleNodeDragEnd"
      @node-position-update="handleNodePositionUpdate"
      @node-select="onNodeSelect"
      @node-connect-start="canvasContext.handleConnectionStart"
      @node-connect-end="canvasContext.handleConnectionEnd"
      @node-hover="handleNodeHover(node.id)"
      @node-leave="handleNodeLeave(node.id)"
      @add-node-after="handleAddNodeAfter"
      @delete-node="handleDeleteNode"
      @edit-node="onEditNode"
      @view-node="onViewNode"
      @loop-resize="handleLoopResize"
    />
  </div>
</template>

<script setup>
import { ref, computed, inject, nextTick } from 'vue'
import WorkflowNode from './WorkflowNode.vue'
import LoopNode from './LoopNode.vue'

defineOptions({ name: 'WorkflowNodesContainer' })

const props = defineProps({
  viewMode: { type: Boolean, default: false },
})

const emit = defineEmits(['edit-node', 'view-node', 'add-node-and-edit'])

const canvasContext = inject('canvasContext')

// State
const hoveredNodeId = ref(null)
const draggingNodeId = ref(null)
const nodeRefs = ref({})

// Computed
const nodes = computed(() => canvasContext.nodes)
const selectedNode = computed(() => canvasContext.selectedNode)
const connections = computed(() => canvasContext.connections)
const activeConnection = computed(() => canvasContext.activeConnection)

const position = computed(() => canvasContext.canvasPosition)

const nodesWithConnections = computed(() => {
  return nodes.value.map((node) => ({
    ...node,
    hasInputConnection: connections.value.some((conn) => conn.to === node.id),
    isConnectionTarget: activeConnection.value && activeConnection.value.sourceNodeId !== node.id,
  }))
})

const nodesWithPicker = computed(() => {
  return nodesWithConnections.value.filter(shouldShowPicker)
})

// Methods
function handleNodeDrag(nodeId, newPosition) {
  draggingNodeId.value = nodeId
  canvasContext.handleNodeDrag(nodeId, newPosition)
}

function handleNodeDragEnd(nodeId, finalPosition) {
  draggingNodeId.value = null
  canvasContext.handleNodeDragEnd(nodeId, finalPosition)
}

function handleNodePositionUpdate(nodeId, position) {
  draggingNodeId.value = null
  canvasContext.handleNodePositionUpdate(nodeId, position)
}

function getNodeConnectionPoint(node, type) {
  const nodeWidth = 240
  const nodeHeight = 65
  const x = type === 'input' ? node.position.x : node.position.x + nodeWidth
  const y = node.position.y + nodeHeight / 2
  return { x, y }
}

function shouldShowPicker(node) {
  return selectedNode.value[node.id] || hoveredNodeId.value === node.id
}

function pickerStyle(node) {
  const output = getNodeConnectionPoint(node, 'output')
  return {
    position: 'absolute',
    left: `${output.x - 24}px`,
    top: `${output.y - 36}px`, // 24px for half picker, 12px above
    zIndex: 20,
    pointerEvents: 'auto',
  }
}

function handleNodeHover(nodeId) {
  hoveredNodeId.value = nodeId
  canvasContext.handleNodeHover(nodeId)
}

function handleNodeLeave(nodeId) {
  if (hoveredNodeId.value === nodeId) {
    hoveredNodeId.value = null
  }
  canvasContext.handleNodeLeave(nodeId)
}

/**
 * Insert a node after a given node using the provider
 * @param {Object} node
 * @param {String} afterNodeId
 */
function handleAddNodeAfter(node, afterNodeId) {
  // Pass connectionLabel if present (for trigger nodes)
  if (node && node.connectionLabel) {
    canvasContext.handleAddNodeAt(node, afterNodeId, node.connectionLabel)
  } else {
    canvasContext.handleAddNodeAt(node, afterNodeId)
  }

  // Find the new node (assume it's last or after afterNodeId)
  nextTick(() => {
    let newNode = null
    if (afterNodeId) {
      const idx = (nodes.value || []).findIndex((n) => n.id === afterNodeId)
      newNode = nodes.value[idx + 1]
    } else {
      newNode = nodes.value[nodes.value.length - 1]
    }

    // If this is a smart positioned node from a loop, ensure it's visible
    if (newNode && node._smartPosition) {
      ensureNodeVisibility(newNode)
    }

    if (newNode) {
      emit('add-node-and-edit', newNode.id)
    }
  })
}

/**
 * Ensure a node is visible by adjusting canvas position if needed
 * @param {Object} node - The node to ensure visibility for
 */
function ensureNodeVisibility(node) {
  const canvasEl = canvasContext.canvasEl
  if (!canvasEl) return

  const canvasRect = canvasEl.getBoundingClientRect()
  const nodeWidth = 240
  const nodeHeight = 65
  const margin = 100

  // Calculate if node is outside visible area
  const nodeRight = node.position.x + nodeWidth
  const nodeBottom = node.position.y + nodeHeight
  const canvasRight = canvasContext.canvasPosition.x + canvasRect.width / canvasContext.zoom
  const canvasBottom = canvasContext.canvasPosition.y + canvasRect.height / canvasContext.zoom

  let newCanvasPosition = { ...canvasContext.canvasPosition }
  let needsUpdate = false

  // Check if node is outside right edge
  if (nodeRight > canvasRight - margin) {
    newCanvasPosition.x = nodeRight - canvasRect.width / canvasContext.zoom + margin
    needsUpdate = true
  }

  // Check if node is outside bottom edge
  if (nodeBottom > canvasBottom - margin) {
    newCanvasPosition.y = nodeBottom - canvasRect.height / canvasContext.zoom + margin
    needsUpdate = true
  }

  // Check if node is outside left edge
  if (node.position.x < canvasContext.canvasPosition.x + margin) {
    newCanvasPosition.x = node.position.x - margin
    needsUpdate = true
  }

  // Check if node is outside top edge
  if (node.position.y < canvasContext.canvasPosition.y + margin) {
    newCanvasPosition.y = node.position.y - margin
    needsUpdate = true
  }

  // Update canvas position if needed
  if (needsUpdate) {
    canvasContext.handleCanvasPositionUpdate(newCanvasPosition)
  }
}

/**
 * Delete a node and its connections. If intermediate, reconnect previous to next.
 * @param {Object} node
 */
function handleDeleteNode(node) {
  // Remove node from provider
  const nodesList = canvasContext.nodes
  const connectionsList = canvasContext.connections
  const nodeIdx = nodesList.findIndex((n) => n.id === node.id)
  if (nodeIdx === -1) return
  // Find all incoming and outgoing connections
  const incoming = connectionsList.filter((c) => c.to === node.id)
  const outgoing = connectionsList.filter((c) => c.from === node.id)
  // If intermediate, connect previous to next
  if (incoming.length && outgoing.length) {
    incoming.forEach((inc) => {
      outgoing.forEach((out) => {
        // Prevent duplicate connection
        if (!connectionsList.some((c) => c.from === inc.from && c.to === out.to)) {
          connectionsList.push({
            id: `conn-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
            from: inc.from,
            to: out.to,
            type: 'default',
            // Preserve the label/reference/branchId from the incoming connection
            label: inc.label || '',
            reference: inc.reference || '',
            ...(inc.branchId ? { branchId: inc.branchId } : {}),
          })
        }
      })
    })
  }
  // Remove all connections to and from node
  for (let i = connectionsList.length - 1; i >= 0; i--) {
    if (connectionsList[i].from === node.id || connectionsList[i].to === node.id) {
      connectionsList.splice(i, 1)
    }
  }
  // Remove node
  nodesList.splice(nodeIdx, 1)

  if (canvasContext && typeof canvasContext.cleanupDanglingExecutionReferences === 'function') {
    canvasContext.cleanupDanglingExecutionReferences()
  }

  // Save to history if available
  if (typeof canvasContext.saveToHistory === 'function') {
    canvasContext.saveToHistory()
  }
}

function onNodeSelect(node) {
  emit('edit-node', node)
}

function onEditNode(node) {
  emit('edit-node', node)
}

function onViewNode(node) {
  emit('view-node', node)
}

function handleLoopResize(resizeData) {
  // Delegate to the provider's handleLoopResize method with edit mode flag
  if (canvasContext && canvasContext.handleLoopResize) {
    canvasContext.handleLoopResize({
      ...resizeData,
      isEditMode: canvasContext.isEditMode,
    })
  }
}

function updateNestedNode(parentNodeId, updatedNodeData) {
  const loopNode = nodeRefs.value[parentNodeId]
  if (loopNode && loopNode.updateNestedNode) {
    loopNode.updateNestedNode(updatedNodeData)
  }
}

defineExpose({ updateNestedNode })
</script>

<style lang="less" scoped src="./WorkflowNodesContainer.less"></style>
