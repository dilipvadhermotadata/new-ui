<template>
  <!-- -mx-6 -my-3 cancels .detail-v2-tab-content's inset so the canvas bleeds to
       the pane edges, as the superseded graph does. -->
  <div ref="graphRootRef" class="relative flex flex-1 min-h-0 -mx-6 -my-3" style="direction: ltr">
    <RelationshipGraphV2
      :style="{ height: v2Height, width: '100%' }"
      class="flex-1 min-h-0 w-full"
      :tree="relations"
      :source="source"
      :can-add-relation="canAddRelation"
      :disabled="disabled"
      :node-type-options="NODE_TYPES"
      :model-colours="MODEL_COLOURS"
      :legend="LEGEND"
      :module-name="moduleName"
      :node-details="nodeDetails"
      @add-relation="emit('add-relation')"
      @node-click="emit('node-click', $event)"
      @node-open="emit('node-open', $event)"
    >
      <template #toolbar-lead><slot name="toolbar-lead" /></template>
      <template #toolbar-extra><slot name="toolbar-extra" /></template>
      <template #list-view><slot name="list-view" /></template>
    </RelationshipGraphV2>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import RelationshipGraphV2 from '@/components/relationship-graph/relationship-graph-v2.vue'
import { NODE_TYPES, MODEL_COLOURS, LEGEND } from './asset-graph.js'

defineOptions({ name: 'RelationshipGraph' })

defineProps({
  moduleName: { type: String, required: true },
  relations: { type: Array, default: () => [] },
  source: { type: Object, required: true },
  canAddRelation: { type: Boolean, default: false },
  // Read-only hosts (approval) hide the display-settings control.
  disabled: { type: Boolean, default: false },
  nodeDetails: { type: Function, default: null },
})

const emit = defineEmits(['add-relation', 'node-click', 'node-open'])

const graphRootRef = ref(null)
const MIN_HEIGHT = 300
const v2Height = ref(`${MIN_HEIGHT}px`)

// The Ant MRow/MCol + flex-1 chain above collapses to 0px, so the graph cannot
// size itself — measure from the container's top to the viewport bottom instead.
// No trailing gap: the canvas runs to the bottom edge, and the -mb-3 above
// absorbs the pane's own bottom padding so nothing overflows into a scrollbar.
const measureV2Height = () => {
  const el = graphRootRef.value
  if (!el) return
  const top = el.getBoundingClientRect().top
  v2Height.value = `${Math.max(Math.round(window.innerHeight - top), MIN_HEIGHT)}px`
}

onMounted(() => {
  measureV2Height()
  window.addEventListener('resize', measureV2Height)
})
onBeforeUnmount(() => window.removeEventListener('resize', measureV2Height))
</script>
