<template>
  <Handle
    type="target"
    :position="targetPosition"
    class="graph-handles__handle"
    :style="targetStyle"
  />
  <Handle
    type="source"
    :position="sourcePosition"
    class="graph-handles__handle"
    :style="sourceStyle"
  />
</template>

<script setup>
import { Handle, Position } from '@vue-flow/core'

defineOptions({ name: 'GraphHandles' })

// Kept in the DOM so edges have something to attach to, but never seen: a node
// that draws its own card has no use for Vue Flow's default dots.
defineProps({
  targetPosition: { type: String, default: Position.Top },
  sourcePosition: { type: String, default: Position.Bottom },
  // Where the anchor sits within the node. A node whose visual centre is not
  // its edge has to say so, or edges meet it at the wrong point.
  targetStyle: { type: Object, default: () => ({}) },
  sourceStyle: { type: Object, default: () => ({}) },
})
</script>

<style lang="less" scoped>
// Scoped CSS rather than utilities: plain classes lose to Vue Flow's own handle
// rules, and `top` here must lose to a caller's inline style.
.graph-handles__handle {
  min-width: 0;
  min-height: 0;
  width: 1px;
  height: 1px;
  border: 0;
  background: transparent;
  opacity: 0;
  // Nothing connects by hand in these graphs, so an invisible 1px anchor must
  // never intercept a click meant for the card behind it.
  pointer-events: none;
}
</style>
