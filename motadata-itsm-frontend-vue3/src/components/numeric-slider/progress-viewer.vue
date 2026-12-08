<template>
  <div>
    <AProgress
      id="progress"
      :percent="Number(modelValue)"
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
import { Progress as AProgress } from 'ant-design-vue'

defineProps({
  type: { type: String, default: 'circle' },
  modelValue: { type: [String, Number], default: 0 },
  size: { type: [String, Number], default: 40 },
  format: {
    type: Function,
    default: undefined,
  },
  strokeColor: { type: String, default: '' },
  strokeWidth: { type: [String, Number], default: 10 },
})
</script>

<style lang="less" scoped>
:deep(.ant-progress-text) {
  color: var(--primary) !important;
}
</style>
