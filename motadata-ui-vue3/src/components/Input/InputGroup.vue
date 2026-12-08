<template>
  <a-input-group :compact="compact" :size="size">
    <slot />
  </a-input-group>
</template>

<script setup>
import { InputGroup as AInputGroup } from 'ant-design-vue'
defineOptions({
  name: 'MInputGroup',
})
const props = defineProps({
  compact: {
    type: Boolean,
  },
  size: {
    type: String,
  },
})
const { compact, size } = props
</script>
