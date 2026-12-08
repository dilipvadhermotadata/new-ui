<template>
  <!-- interactionWidth is the invisible hit-target around the path. A generous
       width makes the WHOLE line hoverable (not just near the midpoint), so the
       delete affordance reveals when hovering anywhere along the connector. -->
  <BaseEdge
    :id="id"
    :path="path"
    :marker-end="markerEnd"
    :style="edgeStyle"
    :interaction-width="40"
  />
  <!-- Transparent wide hit-path we control directly: hovering ANYWHERE along the
       edge reveals the delete affordance — the same behaviour as hovering the
       label/button. pointer-events:stroke makes the (invisible) stroke hoverable. -->
  <path
    :d="path"
    class="workflow-edge-hover-path"
    fill="none"
    stroke="transparent"
    stroke-width="40"
    pointer-events="stroke"
    @mouseenter="isHovered = true"
    @mouseleave="isHovered = false"
  />
  <EdgeLabelRenderer>
    <div
      :style="{
        position: 'absolute',
        transform: isLabeled
          ? `translate(0, -50%) translate(${labelX}px, ${labelY}px)`
          : `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
        pointerEvents: 'all',
      }"
      class="nodrag nopan workflow-edge-overlay"
      :class="{
        'is-visible': isHovered || overlayHovered || selected,
        'has-label': Boolean(data && data.label),
      }"
      @mouseenter="overlayHovered = true"
      @mouseleave="overlayHovered = false"
    >
      <span v-if="data && data.label" ref="pillRef" class="wf-edge-pill-measure inline-flex">
        <FlotoPill class="wf-edge-label-pill" background truncate :color="getPortColor(data.label)">
          {{ labelText(data.label) || data.label }}
        </FlotoPill>
      </span>
      <!-- Hover toolbar (Figma): two separate tiles — "+" then delete. "+" inserts a
           node between the two nodes this edge connects (reusing the canvas picker). -->
      <div v-if="!canvasContext?.viewMode" class="connection-edge-toolbar" @mousedown.stop>
        <!-- The trigger already carries its own add-node "+", so an insert "+" on
             its outgoing edge is redundant — show only delete there. -->
        <WorkflowNodePicker v-if="!isFromTrigger" replaces-panel @node-selected="onInsert">
          <template #trigger="{ open }">
            <MTooltip>
              <template v-slot:trigger>
                <div
                  class="connection-tool-btn connection-tool-add"
                  role="button"
                  tabindex="0"
                  :aria-label="t('add_node')"
                  @click.stop="open"
                  @keydown.enter.space.prevent="open"
                  @mousedown.stop
                >
                  <MIcon name="plus" class="connection-tool-icon" size="sm" />
                </div>
              </template>
              {{ t('add_node') }}
            </MTooltip>
          </template>
        </WorkflowNodePicker>
        <MTooltip>
          <template v-slot:trigger>
            <div
              class="connection-tool-btn connection-tool-delete"
              role="button"
              tabindex="0"
              :aria-label="t('delete')"
              @click.stop.prevent="onDelete"
              @keydown.enter.space.prevent="onDelete"
              @mousedown.stop
            >
              <MIcon name="trash-alt" class="connection-tool-icon" size="sm" />
            </div>
          </template>
          {{ t('delete') }}
        </MTooltip>
      </div>
    </div>
  </EdgeLabelRenderer>
</template>

<script setup>
import { computed, inject, ref, onMounted, onBeforeUnmount } from 'vue'
import {
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
  Position,
  useVueFlow,
} from '@vue-flow/core'
import { useI18n } from '@/composables/useI18n'
import WorkflowNodePicker from './new-ui/WfNodePicker.vue'
import { getPortColor } from './new-ui/tokens'

defineOptions({ name: 'WorkflowEdge' })

const { t, __t } = useI18n()
const canvasContext = inject('canvasContext', () => ({}), true)

// The label/delete overlay is teleported to a separate layer (EdgeLabelRenderer),
// so the CSS `.vue-flow__edge:hover .overlay` selector can't reach it. Track the
// edge's own hover via Vue Flow's edge events (fired anywhere along the whole
// interaction path) and drive the reveal in JS instead — so hovering ANYWHERE on
// the edge shows the delete, not just over the label.
const { onEdgeMouseEnter, onEdgeMouseLeave } = useVueFlow()
const isHovered = ref(false)
// `overlayHovered` keeps the delete button visible while the pointer is over the
// label or the button itself (its DOM subtree), so moving from the line onto the
// button never hides it — matching the persistent feel of hovering the icon.
const overlayHovered = ref(false)
onEdgeMouseEnter(({ edge }) => {
  if (edge && edge.id === props.id) isHovered.value = true
})
onEdgeMouseLeave(({ edge }) => {
  if (edge && edge.id === props.id) isHovered.value = false
})

const props = defineProps({
  id: { type: String, required: true },
  sourceX: { type: Number, required: true },
  sourceY: { type: Number, required: true },
  targetX: { type: Number, required: true },
  targetY: { type: Number, required: true },
  sourcePosition: { type: String, required: true },
  targetPosition: { type: String, required: true },
  data: { type: Object, required: false, default: null },
  markerEnd: { type: String, required: false, default: '' },
  style: { type: Object, required: false, default: null },
  selected: { type: Boolean, default: false },
})

const isLabeled = computed(() => !!(props.data && props.data.label))

const pillRef = ref(null)
const pillWidth = ref(0)
let pillObserver = null
function measurePill() {
  pillWidth.value = pillRef.value?.offsetWidth || 0
}
onMounted(() => {
  measurePill()
  if (pillRef.value && typeof ResizeObserver !== 'undefined') {
    pillObserver = new ResizeObserver(measurePill)
    pillObserver.observe(pillRef.value)
  }
})
onBeforeUnmount(() => pillObserver?.disconnect())

const LABEL_SOURCE_OFFSET = 16
const PILL_END_GAP = 14
const MIN_TARGET_APPROACH = 48

const LEVEL_THRESHOLD = 40
const pillClearance = computed(() => {
  if (!isLabeled.value) return 0

  const ideal = LABEL_SOURCE_OFFSET + (pillWidth.value || 120) + PILL_END_GAP
  if (Math.abs(props.targetY - props.sourceY) >= LEVEL_THRESHOLD) return ideal
  const available = props.targetX - props.sourceX - MIN_TARGET_APPROACH
  return Math.max(0, Math.min(ideal, available))
})

const pathData = computed(() => {
  const startX = props.sourceX + pillClearance.value
  const opts = {
    sourceX: startX,
    sourceY: props.sourceY,
    sourcePosition: Position.Right,
    targetX: props.targetX,
    targetY: props.targetY,
    targetPosition: Position.Left,
    borderRadius: 20,
  }

  if (isLabeled.value && props.targetX - startX > 60) {
    opts.centerX = startX + 20
  }
  return getSmoothStepPath(opts)
})

const path = computed(() => {
  if (!isLabeled.value) return pathData.value[0]
  // Prepend the straight run from the source port to where the curve begins.
  return `M${props.sourceX},${props.sourceY}L${props.sourceX + pillClearance.value},${props.sourceY}${pathData.value[0]}`
})

// A labeled edge (Branch / If-Else / Wait / Merge output) anchors its pill to the
// SOURCE port — a fixed column just right of the node, at the port's Y — instead of
// the path midpoint. Ports are spaced wider than the pills, so the labels stack in a
// clean column rather than piling on top of each other where several edge midpoints
// happen to coincide. Unlabeled edges keep the midpoint so their hover-delete stays
// centered on the line.
const labelX = computed(() =>
  isLabeled.value ? props.sourceX + LABEL_SOURCE_OFFSET : pathData.value[1]
)
const labelY = computed(() => (isLabeled.value ? props.sourceY : pathData.value[2]))

// Semantic path colour (Figma): the if/else true/false (and wait success/timeout)
// edges take their label colour — green for true/success, red for false, amber for
// timeout. Branch/other labels keep the neutral default. This is the edge's DEFAULT
// stroke, NOT a hover highlight (hover highlighting stays removed per Sr 4).
const SEMANTIC_EDGE_LABELS = ['true', 'false', 'success', 'timeout']
const labelStroke = computed(() => {
  const lbl = String((props.data && props.data.label) || '').toLowerCase()
  return SEMANTIC_EDGE_LABELS.includes(lbl) ? getPortColor(lbl) : ''
})

const edgeStyle = computed(() => ({
  ...props.style,
  cursor: 'pointer',
  ...(labelStroke.value ? { stroke: labelStroke.value } : {}),
}))

// Map true/false connection labels to the design's "Is True" / "Is False" copy;
// The edge pill colours them green/red. Other labels (branch names, success/timeout)
// render as-is.
function labelText(label) {
  if (label === 'true') return __t('is_true')
  if (label === 'false') return __t('is_false')
  return label
}

function onDelete() {
  if (canvasContext && canvasContext.removeConnection) {
    canvasContext.removeConnection(props.id)
  }
}

// Hide the insert "+" when this edge starts at the trigger node (it has its own
// add-node "+", so a second one is redundant).
const isFromTrigger = computed(() => {
  const fromId = props.data && props.data.from
  const src = fromId && canvasContext && canvasContext.findNodeById?.(fromId)
  return Boolean(src && src.type === 'trigger')
})

// Insert the picked node onto THIS edge — splits A->B into A->N->B.
function onInsert(node) {
  if (canvasContext && canvasContext.insertNodeOnConnection) {
    canvasContext.insertNodeOnConnection(props.id, node)
  }
}
</script>

<!-- Unscoped: .vue-flow__edge:hover selector can't be reached by scoped styles -->
<style src="./WorkflowEdge.css"></style>
