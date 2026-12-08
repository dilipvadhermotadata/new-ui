<template>
  <a-timeline :mode="mode" :reverse="reverse">
    <template #pending v-if="slots.pending">
      <slot name="pending" />
    </template>
    <template #pendingDot v-if="slots.pendingDot">
      <slot name="pendingDot" />
    </template>
    <slot />
  </a-timeline>
</template>

<script setup>
import { useSlots } from 'vue'
import { Timeline as ATimeline } from 'ant-design-vue'

const slots = useSlots()

defineOptions({
  name: 'MTimeline',
})

const { mode = 'alternate', reverse } = defineProps({
  mode: {
    type: String,
  },
  reverse: {
    type: Boolean,
  },
})
</script>
