<template>
  <div
    class="loop-visual-container"
    :class="{
      'is-unconfigured': shouldShowUnconfiguredHighlight,
    }"
    :style="nodeStyle"
    :aria-label="t('loop')"
    @mouseenter="handleHover(true)"
    @mouseleave="handleHover(false)"
  >
    <div
      class="loop-square"
      :class="{ 'is-expanded': isLoopExpanded && internalNodes.length > 0 }"
      :style="loopSquareStyle"
    >
      <!-- Loop header -->
      <div class="loop-header">
        <div class="loop-icon">
          <MIcon :name="nodeIcon" type="fal" size="sm" />
        </div>
        <span class="text-sm font-medium loop-title">{{ t('loop') }}</span>
        <div class="loop-actions nodrag">
          <MButton
            variant="transparent"
            class="loop-expand-btn nodrag"
            :title="isLoopExpanded ? t('collapse') : t('expand')"
            :aria-label="isLoopExpanded ? t('collapse') : t('expand')"
            @click.stop="toggleLoopExpansion"
          >
            <MIcon
              :name="isLoopExpanded ? 'chevron-up' : 'chevron-down'"
              type="fal"
              size="sm"
              aria-hidden="true"
            />
          </MButton>
          <NodeActionMenu
            :can-delete="true"
            :view-mode="viewMode"
            @edit="$emit('edit-node', node)"
            @delete="$emit('delete-node', node)"
            @view="$emit('view-node', node)"
          />
        </div>
      </div>

      <Handle type="target" :position="Position.Left" id="default" class="connection-point input" />

      <Handle
        id="source-default"
        type="source"
        :position="Position.Right"
        class="loop-source-handle nodrag nopan"
      >
        <div v-if="!hasOutgoingConnection && !viewMode" class="loop-add-node-overlay">
          <WorkflowNodePicker replaces-panel @node-selected="handleAddNodeAfter">
            <template #trigger="{ open }">
              <div
                class="loop-add-node-btn"
                role="button"
                tabindex="0"
                :aria-label="t('add_node')"
                @click.stop="open"
                @keydown.enter.space.prevent="open"
              >
                <MIcon name="plus" size="sm" aria-hidden="true" />
              </div>
            </template>
          </WorkflowNodePicker>
        </div>
      </Handle>

      <!-- Empty state / collapsed state inside the box -->
      <div v-if="internalNodes.length === 0" class="loop-content-empty">
        <WorkflowNodePicker
          replaces-panel
          :disabled="viewMode"
          @node-selected="handleNodeSelected"
          class="nodrag"
        >
          <template #trigger="{ open }">
            <div
              class="loop-empty-add flex items-center gap-2"
              role="button"
              tabindex="0"
              :aria-label="__t('add_nodes_to_loop')"
              @click.stop="open"
              @keydown.enter.space.prevent="open"
            >
              <MIcon name="plus-circle" type="fal" size="sm" aria-hidden="true" />
              <span class="text-sm font-medium">{{ __t('add_nodes_to_loop') }}</span>
            </div>
          </template>
        </WorkflowNodePicker>
      </div>
      <div v-else-if="!isLoopExpanded" class="loop-content-collapsed">
        <MIcon name="layer-group" type="fal" size="sm" />
        <span class="text-sm font-medium">
          {{ __t('n_nodes_in_loop', { count: internalNodes.length }) }}
        </span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, inject } from 'vue'
import CloneDeep from 'lodash/cloneDeep'
import { Position, Handle } from '@vue-flow/core'
import {
  NODE_TYPES,
  NODE_TYPES_DEFAULT_CONFIGURATION,
  nodeTypeFromAction,
} from '@constants/workflowTypes'
import { NODE_TYPE_ICON_MAP } from './helpers/option-map'
import { estimateNodeSize } from './helpers/layout.js'
// New-UI cover: drop-in replacement for the legacy picker (same data + emit).
import WorkflowNodePicker from './new-ui/WfNodePicker.vue'
import NodeActionMenu from './NodeActionMenu.vue'
import { useI18n } from '@/composables/useI18n'
import { getActionDisplayName } from '@data/advanced-workflow'

defineOptions({ name: 'LoopNode' })

const props = defineProps({
  node: { type: Object, required: true },
  isSelected: { type: Boolean, default: false },
  viewMode: { type: Boolean, default: false },
})

const emit = defineEmits([
  'edit-node',
  'delete-node',
  'view-node',
  'node-hover',
  'node-leave',
  'add-node-after',
])

const { t, __t, __tc } = useI18n()
const workflowContext = inject('workflowContext', () => ({}), true)
const canvasContext = inject('canvasContext', () => ({}), true)

const internalNodes = computed(() => props.node.configuration?.nodes || [])

const shouldShowUnconfiguredHighlight = computed(
  () => workflowContext?.validationAttempted && !props.node.isConfigured
)

const connections = computed(() => {
  return canvasContext?.allConnections || canvasContext?.connections || []
})

const hasOutgoingConnection = computed(() =>
  connections.value.some((c) => c.from === props.node.id)
)

// Let the container size itself based on .loop-square dimensions (which
// resize with content). We avoid 100%/100% so the Vue Flow __node wrapper
// shrinks to the loop's visible bounds — target/source handles then sit
// exactly on the dashed border, not inside it.
const nodeStyle = computed(() => ({}))

const isLoopExpanded = computed({
  get() {
    return props.node.configuration?.isLoopExpanded ?? false
  },
  set(val) {
    if (!props.node.configuration) props.node.configuration = {}
    props.node.configuration.isLoopExpanded = val
    if (canvasContext && canvasContext.updateNodeById) {
      canvasContext.updateNodeById(props.node.id, {
        ...props.node,
        configuration: { ...props.node.configuration },
      })
    }
    // Expanding changes the loop's rendered size; Vue Flow's dimensions-change then
    // drives the overlap-only reflow (relayoutForSizeChange), which nudges just the
    // downstream node clear of the grown loop. No manual repositioning needed.
  },
})

const sizeOfChild = (child) => canvasContext.nodeSize?.(child) || estimateNodeSize(child)

const loopSquareStyle = computed(() => {
  if (internalNodes.value.length > 0) {
    if (isLoopExpanded.value) {
      let maxX = 0
      let maxY = 0
      internalNodes.value.forEach((child) => {
        const cx = child.position?.x || 100
        const cy = child.position?.y || 100
        const { width, height } = sizeOfChild(child)

        const rightAffordance = 160
        maxX = Math.max(maxX, cx + width + rightAffordance)
        maxY = Math.max(maxY, cy + height)
      })
      const finalWidth = Math.max(440, maxX + 40)
      const finalHeight = Math.max(200, maxY + 50)

      return {
        width: `${finalWidth}px`,
        height: `${finalHeight}px`,
      }
    } else {
      return { width: '240px', height: '65px' }
    }
  } else {
    // Empty state: match the COLLAPSED box exactly (same 240×65 compact bar) so a
    // loop with no nodes reads identically to a closed loop, just with an
    // "Add nodes to loop" prompt instead of the "N nodes" count.
    return { width: '240px', height: '65px' }
  }
})

const nodeIcon = computed(() => NODE_TYPE_ICON_MAP[props.node.type] || 'loop')

function handleHover(isHoveredVal) {
  if (isHoveredVal) {
    emit('node-hover', props.node.id)
  } else {
    emit('node-leave', props.node.id)
  }
}

function toggleLoopExpansion() {
  isLoopExpanded.value = !isLoopExpanded.value
}

function handleAddNodeAfter(nodeData) {
  const nodeDataWithPosition = {
    ...nodeData,
    _smartPosition: true,
    _parentLoopNodeId: props.node.id,
  }
  emit('add-node-after', nodeDataWithPosition, props.node.id)
}

function getDefaultConfigurationForType(nodeType) {
  // A BRANCH node needs its default branch + first branch committed at creation
  // (real IDs) so it's usable without first saving — matching branch-node.vue's
  // auto-init and the provider's initialConfigurationFor.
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

const getNodeTypeFromData = (nodeData) => nodeTypeFromAction(nodeData.action)

function getNodeTitleFromData(nodeData, nodeType) {
  if (nodeType === 'action' && nodeData.action) {
    return getActionDisplayName(nodeData.action, nodeData.moduleName)
  }
  if (nodeData.category && nodeData.action) {
    return `${__tc((NODE_TYPES_DEFAULT_CONFIGURATION[nodeType] || {}).title || nodeData.action)}`
  } else if (nodeData.action) {
    return __tc(nodeData.action)
  }
  return __t('new_node', { type: nodeType })
}

function handleNodeSelected(nodeData) {
  const nodeType = getNodeTypeFromData(nodeData)
  const currentDate = Date.now()
  const newNode = {
    id: `loop-internal-${currentDate}`,
    nodeIdentifier: `loop-internal-${currentDate}`,
    type: nodeType,
    moduleName: nodeData.moduleName || '',
    title: getNodeTitleFromData(nodeData, nodeType),
    description: '',
    isDescriptionDirty: false,
    position: { x: 50, y: 50 },
    configuration: getDefaultConfigurationForType(nodeType),
    attributes: {
      nodeActionCategory: nodeData.category || {},
      nodeActionPropKey: nodeData.action || '',
    },
    output: nodeData.output || {},
    isConfigured: false,
    parentNodeId: props.node.id,
  }

  if (nodeType === NODE_TYPES.loop) {
    newNode.configuration = {
      ...newNode.configuration,
      nodes: [],
      connections: [],
      isLoopExpanded: true,
    }
  }

  // To insert inside loop natively from the button, we trigger add-node-after using the loop node as parent
  // BUT the provider expects the node to be injected inside loop ID
  emit('add-node-after', newNode, props.node.id, 'loop_inner_first_node')
}
</script>

<style lang="less" scoped src="./LoopNode.less"></style>

<!-- Non-scoped (intentional global): see LoopNodeGlobal.less — targets the Vue
     Flow loop wrapper, which scoped styles cannot reach. -->
<style lang="less" src="./LoopNodeGlobal.less"></style>
