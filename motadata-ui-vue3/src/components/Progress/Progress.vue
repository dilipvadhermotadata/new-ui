<template>
    <div>
      <AProgress
        id="progress"
        :percent="Number(modelValue)"
        :type="props.type"
        :size="props.size"
        :format="props.format"
        v-bind="$attrs"
      />
    </div>
  </template>
  <script setup>
import { Progress as AProgress } from 'ant-design-vue'

defineOptions({ name: 'MProgress' })

const props = defineProps({
      type: { type: String, default: 'circle' },
      modelValue: { type: [String, Number], default: 0 },
      // A line bar also takes Ant's [width, height] pair.
      size: { type: [String, Number, Array], default: 10 },
      format: {
        type: Function,
        default: undefined,
         },
})
  </script>
  