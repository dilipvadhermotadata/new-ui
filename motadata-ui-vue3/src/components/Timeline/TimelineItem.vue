<template>
  <a-timeline-item :color="color">
    <template #dot v-if="$slots.dot">
      <slot name="dot" />
    </template>
    <slot />
  </a-timeline-item>
</template>

<script setup>
import { TimelineItem as ATimelineItem } from 'ant-design-vue'

defineOptions({
  name: 'MTimelineItem',
})

const { color } = defineProps({
  color: {
    type: String,
  },
})
</script>
