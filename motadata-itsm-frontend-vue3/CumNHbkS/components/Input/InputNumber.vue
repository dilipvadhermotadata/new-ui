<template>
  <a-input-number
    :autoFocus="autoFocus"
    :decimalSeparator="decimalSeparator"
    :defaultValue="defaultValue"
    :disabled="disabled"
    :max="max"
    :min="min"
    :precision="precision"
    :readOnly="readOnly"
    :size="size"
    :step="step"
    @change="handleChange"
    @blur="handleBlur"
    v-bind="attrs"
  />
</template>
<script setup>
import { InputNumber as AInputNumber } from 'ant-design-vue'
import { computed, useAttrs } from 'vue'

defineOptions({
  name: 'MInputNumber',
})
const props = defineProps({
  modelValue: [Number, String],
  value: [Number, String],
  autoFocus: Boolean,
  readOnly: Boolean,
  defaultValue: {
    type: Number,
    default: 0,
  },
  disabled: Boolean,
  formatter: Function,
  max: {
    type: Number,
    default() {
      return undefined
    },
  },
  min: {
    type: Number,
    default() {
      return undefined
    },
  },
  parser: {
    type: Function,
    default(s) {
      return s
    },
  },
  precision: {
    type: Number,
    default: 2,
  },
  decimalSeparator: {
    type: String,
    default: '.',
  },
  size: {
    type: String,
  },
  step: {
    type: [Number, String],
    default: 1,
  },
})
const emit = defineEmits(['update:value', 'change', 'blur'])
const handleChange = (value) => {
  emit('update:modelValue', value) // Emit for v-model
  emit('update:value', value) // Emit for :value
  emit('change', value)
}
const handleBlur = (e) => {
  emit('blur', e)
}

const $attrs = useAttrs()

const attrs = computed(() => {
  const attrs = { ...$attrs }
  if (innerValue.value !== undefined) {
    attrs.value = innerValue.value
  }
  return attrs
})

const innerValue = computed(() => {
  return props.modelValue ?? props.value // Prefer modelValue over value
})
</script>
