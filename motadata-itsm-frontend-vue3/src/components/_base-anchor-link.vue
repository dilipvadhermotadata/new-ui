<template>
  <a
    tabindex="0"
    role="button"
    class="cursor-pointer"
    v-bind="attrs"
    @click="handleClick"
    @keydown.enter.prevent="handleKeydown"
    @keydown.space.prevent="handleKeydown"
  >
    <slot />
  </a>
</template>

<script setup>
import { defineEmits, useAttrs } from 'vue'

defineOptions({
  name: 'FlotoAnchorLink',
})

const emit = defineEmits(['click'])

const attrs = useAttrs()

const handleClick = (event) => {
  emit('click', event)
}

const handleKeydown = (event) => {
  handleClick(event)
}
</script>
