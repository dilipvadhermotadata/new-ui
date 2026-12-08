<!--
  Proposed Stack ("Suggested" mode). One-dimensional layout with a gap from
  the spacing scale. Replaces most MRow/MCol pairs (a row of things, or a
  column of fields).

  direction  vertical | horizontal                       (default: vertical)
  gap        0 | 4 | 8 | 12 | 16 | 24 | 32               (default: 16)
  align      start | center | end | stretch | baseline   (cross axis)
  justify    start | center | end | between              (main axis)
  wrap       wrap horizontal stacks
  as         element (div, ul, form …)
-->
<template>
  <component
    :is="as"
    class="ds-stack"
    :class="[`ds-stack--${direction}`, wrap && 'ds-stack--wrap']"
    :style="{ gap: `${gap}px`, alignItems: alignMap[align], justifyContent: justifyMap[justify] }"
  >
    <slot />
  </component>
</template>

<script setup>
defineOptions({ name: 'DsStack' })
defineProps({
  direction: { type: String, default: 'vertical', validator: (v) => ['vertical', 'horizontal'].includes(v) },
  gap: { type: [Number, String], default: 16, validator: (v) => [0, 4, 8, 12, 16, 24, 32].includes(Number(v)) },
  align: { type: String, default: undefined },
  justify: { type: String, default: undefined },
  wrap: { type: Boolean, default: false },
  as: { type: String, default: 'div' },
})
const alignMap = { start: 'flex-start', center: 'center', end: 'flex-end', stretch: 'stretch', baseline: 'baseline' }
const justifyMap = { start: 'flex-start', center: 'center', end: 'flex-end', between: 'space-between' }
</script>

<style>
.ds-stack { display: flex; min-width: 0; }
.ds-stack--vertical { flex-direction: column; }
.ds-stack--horizontal { flex-direction: row; align-items: center; }
.ds-stack--wrap { flex-wrap: wrap; }
</style>
