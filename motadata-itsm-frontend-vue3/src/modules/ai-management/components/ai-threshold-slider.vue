<template>
  <div class="ai-threshold-slider">
    <div class="flex items-center text-sm">
      <span class="font-normal"
        >{{ label }}:
        <b class="text-neutral-black ml-1">{{ Number(modelValue).toFixed(1) }}</b></span
      >
      <MTooltip v-if="tooltipHint" class="ml-1">
        <template #trigger>
          <MIcon name="info-circle" class="text-primary cursor-pointer" />
        </template>
        {{ tooltipHint }}
      </MTooltip>
    </div>

    <div class="slider-container">
      <MSlider
        :model-value="modelValue"
        :min="min"
        :max="max"
        :step="step"
        :dots="true"
        :marks="sliderMarks"
        :disabled="disabled"
        :tooltip-visible="false"
        class="custom-ai-slider"
        @update:model-value="handleUpdate"
      >
      </MSlider>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

defineOptions({
  name: 'AiThresholdSlider',
  inheritAttrs: false,
})

const props = defineProps({
  modelValue: {
    type: [Number, String],
    default: 0.6,
  },
  label: {
    type: String,
    default: 'Scope Threshold',
  },
  tooltipHint: {
    type: String,
    default: '',
  },
  min: {
    type: Number,
    default: 0,
  },
  max: {
    type: Number,
    default: 1,
  },
  step: {
    type: Number,
    default: 0.1,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['update:modelValue'])

const handleUpdate = (val) => {
  emit('update:modelValue', val)
}

const sliderMarks = computed(() => {
  const marks = {}
  const count = Math.round((props.max - props.min) / props.step) + 1
  for (let i = 0; i < count; i++) {
    const val = Number((props.min + i * props.step).toFixed(1))
    marks[val] = val === 0 || val === 1 ? val.toString() : val.toFixed(1)
  }
  return marks
})
</script>
