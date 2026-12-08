<template>
  <div class="item-action" :class="{ 'sticky-action': disabled ? true : actionSticked }">
    <slot :stick-action="stickAction" :unstick-action="unStickAction" />
  </div>
</template>

<script setup>
import { ref } from 'vue'

defineOptions({
  name: 'HoverableAction',
})

// Props
defineProps({
  disabled: { type: Boolean, default: false },
})

// Reactive data
const actionSticked = ref(false)

// Methods
const stickAction = () => {
  actionSticked.value = true
}

const unStickAction = () => {
  actionSticked.value = false
}
</script>
