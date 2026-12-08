<template>
  <!-- Visual connection port (the coloured dot). Presentation ONLY — the actual
       Vue Flow <Handle> must be rendered directly by the node component (see
       advanced-workflow skill, VueFlow rule §3). Align this dot to the Handle. -->
  <span
    class="wf-port inline-block box-border border-[1.5px] rounded-[50%] transition-colors"
    :class="sizeClass"
    :style="dotStyle"
  />
</template>

<script setup>
import { computed } from 'vue'
import { getPortColor } from './tokens'

defineOptions({ name: 'WfPort' })

const props = defineProps({
  // Connection label this port emits ('true' | 'false' | 'success' | 'timeout' | branch | '').
  // Used to derive the colour when `color` is not given.
  label: {
    type: String,
    default: '',
  },
  // Explicit colour override; wins over label-derived colour.
  color: {
    type: String,
    default: '',
  },
  // Whether an edge is attached — connected ports are filled, empty are hollow.
  connected: {
    type: Boolean,
    default: false,
  },
  size: {
    type: String,
    default: 'md', // 'sm' (input) | 'md' (output)
    validator: (v) => ['sm', 'md'].includes(v),
  },
})

const resolvedColor = computed(() => props.color || getPortColor(props.label))

// Keep the `wf-port--*` hook class (JS/tests) alongside Tailwind sizing.
const sizeClass = computed(() => {
  const map = { sm: 'wf-port--sm w-2.5 h-2.5', md: 'wf-port--md w-3.5 h-3.5' }
  const cls = map[props.size]
  return props.connected ? `${cls} wf-port--connected` : cls
})

const dotStyle = computed(() => {
  if (props.connected) {
    return { backgroundColor: resolvedColor.value, borderColor: resolvedColor.value }
  }
  // Hollow when empty: page-background centre with a coloured ring.
  return { backgroundColor: 'var(--page-background-color, #fff)', borderColor: resolvedColor.value }
})
</script>
