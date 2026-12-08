<template>
  <MTooltip v-if="armed" v-bind="$attrs">
    <template #trigger="{ show }">
      <span class="inline-flex" @vue:mounted="show()"><slot name="trigger" /></span>
    </template>
    <slot />
  </MTooltip>
  <span v-else class="inline-flex" @mouseenter="armed = true"><slot name="trigger" /></span>
</template>

<script setup>
import { ref } from 'vue'

defineOptions({ name: 'LazyTooltip', inheritAttrs: false })

// A tooltip is a Trigger + Portal + transition tree; with hundreds of list rows each carrying
// several, mounting them eagerly dominates scroll cost. It only needs to exist once hovered.
const armed = ref(false)
</script>
