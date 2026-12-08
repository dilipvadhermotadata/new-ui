<template>
  <svg
    ref="pathRef"
    :viewBox="`0 0 ${width} ${height}`"
    version="1.1"
    xmlns="http://www.w3.org/2000/svg"
    class="svg"
  >
    <SvgLine v-for="(point, index) in links" :key="index" :points="[point.start, point.end]" />
  </svg>
</template>

<script setup>
import SvgLine from './svg-line.vue'

defineOptions({ name: 'BrainConnector' })

defineProps({
  links: { type: Array, default: () => [] },
  width: { type: [Number, String], default: 0 },
  height: { type: [Number, String], default: 0 },
})
</script>
