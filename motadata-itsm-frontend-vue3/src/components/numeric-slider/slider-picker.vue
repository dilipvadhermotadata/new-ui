<template>
  <div class="w-full py-2 slider-picker-wrap">
    <MSlider
      id="slider"
      :model-value="modelValue"
      :min="min"
      :max="max"
      :dots="dots"
      :disabled="disabled"
      :step="step"
      v-bind="$attrs"
      @update:model-value="handleChange"
      @change="handleChange"
    />
  </div>
</template>

<script setup>
import { computed } from 'vue'

defineOptions({
  name: 'SliderPicker',
  inheritAttrs: false,
})

// Props
const props = defineProps({
  modelValue: {
    type: [Number, String],
    default: 0,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  min: {
    type: Number,
    default: 0,
  },
  max: {
    type: Number,
    default: 10,
    validator: (value) => value > 0,
  },
  dots: {
    type: Boolean,
    default: false,
  },
  step: {
    type: Number,
    default: 1,
    validator: (value) => value > 0,
  },
})

// Emits
const emit = defineEmits(['update:modelValue', 'change', 'blur'])

// Methods
const handleChange = (value) => {
  const numValue = Number(value)

  // Emit Vue 3 standard v-model event
  emit('update:modelValue', numValue)

  // Emit change event for additional handling
  emit('change', numValue)
  emit('blur', numValue)
}

// Validate min/max relationship
if (props.min >= props.max) {
  console.warn('SliderPicker: min value should be less than max value')
}
</script>

<style lang="less" scoped>
// Room for the handle and end-mark labels that overhang the rail; scoped padding
// because px-* utilities are flattened by the admin shell (admin-ui.less).
.slider-picker-wrap {
  // 1rem: half the widest end-mark label ("70%") so centered labels stay unclipped
  padding-inline: 1rem;
}
</style>
