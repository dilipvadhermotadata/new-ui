<template>
  <div>
    <MProgress
      id="progress"
      :percent="normalizedValue"
      :type="type"
      :size="size"
      :format="format"
      :stroke-color="strokeColor"
      :stroke-width="strokeWidth"
      v-bind="$attrs"
    />
  </div>
</template>

<script setup>
import { computed } from 'vue'

defineOptions({
  name: 'ProgressViewer',
  inheritAttrs: false,
})

// Props
const props = defineProps({
  type: {
    type: String,
    default: 'circle',
    validator: (value) => ['line', 'circle', 'dashboard'].includes(value),
  },
  modelValue: {
    type: [String, Number],
    default: 0,
  },
  // A line bar also takes Ant's [width, height] pair.
  size: {
    type: [String, Number, Array],
    default: 40,
  },
  format: {
    type: Function,
    default: undefined,
  },
  strokeColor: {
    type: String,
    default: '',
  },
  strokeWidth: {
    type: [String, Number],
    default: 10,
  },
})

// Computed properties for better type safety and validation
const normalizedValue = computed(() => {
  const numValue = Number(props.modelValue)
  return isNaN(numValue) ? 0 : Math.max(0, Math.min(100, numValue))
})
</script>

<style lang="less" scoped>
:deep(.ant-progress-text) {
  color: var(--primary) !important;
}
</style>
