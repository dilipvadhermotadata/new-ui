<template>
  <a
    :class="{
      'mx-2': iconName !== 'question',
      'ml-2': iconName === 'question',
    }"
    v-on="$attrs"
  >
    <MIcon
      :style="{ visibility: iconName === 'question' ? 'hidden' : 'visible' }"
      :name="iconName"
      class="text-light"
    />
  </a>
</template>

<script setup>
import { computed } from 'vue'

defineOptions({
  name: 'TreeNodeToggle',
})

// Props
const props = defineProps({
  state: {
    type: String,
    default: undefined,
  },
})

// Computed
const iconName = computed(() => {
  const state = props.state
  if (state === 'closed') {
    return 'chevron-right'
  } else if (state === 'opened') {
    return 'chevron-down'
  }
  return 'question'
})
</script>
