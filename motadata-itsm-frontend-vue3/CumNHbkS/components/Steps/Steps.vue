<template>
  <a-steps
    :current="active"
    :direction="direction"
    :initial="initialActive"
    :size="size"
    :status="status"
  >
    <template #progressDot="slotData" v-if="$slots.progressDot">
      <slot name="progressDot" v-bind="slotData" />
    </template>
    <slot />
  </a-steps>
</template>

<script setup>
import { Steps as ASteps } from 'ant-design-vue'

defineOptions({ name: 'MSteps' })

const props = defineProps({
    initialActive: {
      type: Number
    },
    active: {
      type: Number
    },
    direction: {
      type: String
    },
    size: {
      type: String
    },
    status: {
      type: String
    }
  }
)
</script>
