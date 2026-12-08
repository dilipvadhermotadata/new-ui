<template>
  <BaseEdge :id="id" :path="path" :style="edgeStyle" />
</template>

<script setup>
import { computed } from 'vue'
import { BaseEdge } from '@vue-flow/core'
import { elbowPath } from './superseded-layout.js'

defineOptions({ name: 'SupersededEdge' })

const props = defineProps({
  id: { type: String, default: '' },
  sourceX: { type: Number, required: true },
  sourceY: { type: Number, required: true },
  targetX: { type: Number, required: true },
  targetY: { type: Number, required: true },
  data: { type: Object, default: () => ({}) },
})

const path = computed(() => elbowPath(props.sourceX, props.sourceY, props.targetX, props.targetY))

// Inline style, not an SVG presentation attribute — var() resolves here.
const edgeStyle = computed(() => ({
  stroke: 'var(--border-color-hover)',
  strokeWidth: 1.5,
}))
</script>
