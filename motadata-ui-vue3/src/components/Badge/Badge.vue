<template>
  <a-badge
    v-if="shouldShowBadge"
    :count="count"
    :dot="dot"
    :numberStyle="numberStyle"
    :offset="offset"
    :overflowCount="overflowCount"
    :showZero="showZero"
    :status="status"
    :text="text"
    :title="title"
  >
    <template #count v-if="!count">
      <slot name="count"></slot>
    </template>
    <slot />
  </a-badge>
  <div v-else>
    <slot />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { Badge as ABadge } from 'ant-design-vue'

defineOptions({
  name: 'MBadge',
})
const props = defineProps({
  count: {
    type: [String, Number],
  },
  dot: {
    type: Boolean,
    default: false,
  },
  offset: {
    type: Array,
  },
  overflowCount: {
    type: Number,
    default: 99,
  },
  showZero: {
    type: Boolean,
    default: false,
  },
  status: {
    type: String,
  },
  text: {
    type: String,
  },
  numberStyle: {
    type: Object,
  },
  title: {
    type: String,
  },
})

// Computed property to determine if badge should be shown
const shouldShowBadge = computed(() => {
  // If it's a dot badge, show it
  if (props.dot) {
    return true
  }
  
  // If it's a status badge, show it
  if (props.status) {
    return true
  }
  
  // If it's a text badge, show it
  if (props.text) {
    return true
  }
  
  // For count badges, check if count is 0 and showZero is false
  if (props.count === 0 || props.count === '0') {
    return props.showZero
  }
  
  // For any other count, show the badge
  return true
})
</script>
