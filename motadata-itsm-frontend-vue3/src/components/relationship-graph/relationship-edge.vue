<template>
  <BaseEdge
    :id="id"
    :path="path"
    :marker-end="markerEnd"
    :style="style"
    :label="label"
    :label-x="labelPos.x"
    :label-y="labelPos.y"
  />
</template>

<script setup>
import { computed } from 'vue'
import { BaseEdge } from '@vue-flow/core'

defineOptions({ name: 'RelationshipSwirlEdge' })

// Control point = midpoint pushed 22% perpendicular, same direction for every
// edge — the uniform bow is what reads as the swirl.
const BOW = 0.22

const props = defineProps({
  id: { type: String, default: '' },
  sourceX: { type: Number, required: true },
  sourceY: { type: Number, required: true },
  targetX: { type: Number, required: true },
  targetY: { type: Number, required: true },
  label: { type: [String, Object], default: undefined },
  markerEnd: { type: String, default: undefined },
  style: { type: Object, default: undefined },
})

const ctrl = computed(() => {
  const dx = props.targetX - props.sourceX
  const dy = props.targetY - props.sourceY
  return {
    x: (props.sourceX + props.targetX) / 2 - BOW * dy,
    y: (props.sourceY + props.targetY) / 2 + BOW * dx,
  }
})

const path = computed(
  () =>
    `M ${props.sourceX},${props.sourceY} Q ${ctrl.value.x},${ctrl.value.y} ${props.targetX},${props.targetY}`
)

// Quadratic midpoint (t = 0.5) so the label rides the arc, not the chord.
const labelPos = computed(() => ({
  x: 0.25 * props.sourceX + 0.5 * ctrl.value.x + 0.25 * props.targetX,
  y: 0.25 * props.sourceY + 0.5 * ctrl.value.y + 0.25 * props.targetY,
}))
</script>
