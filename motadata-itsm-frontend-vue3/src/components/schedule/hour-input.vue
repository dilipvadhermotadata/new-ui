<template>
  <FlotoDropdownPicker
    v-if="!disabled"
    v-model="currentValue"
    as-input
    searchable
    :options="options"
  />
  <span v-else>
    {{
      currentValue || currentValue === 0
        ? (options.find((o) => o.key === currentValue) || {}).text
        : '---'
    }}
  </span>
</template>

<script setup>
import { computed } from 'vue'
import Range from 'lodash/range'
import Moment from 'moment'

defineOptions({
  name: 'HourInput',
})

// Props
const props = defineProps({
  modelValue: { type: Number, default: undefined },
  disabled: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['update:modelValue'])

// Generate options
const options = (() => {
  const opts = [
    {
      text: Moment('24:00', 'H:mm').format('hh:mm A'),
      key: 0,
    },
  ]
  Range(1, 24).forEach((r) => {
    opts.push({
      text: Moment(`${r}:00`, 'H:mm').format('hh:mm A'),
      key: r,
    })
  })
  return opts
})()

// Computed for v-model
const currentValue = computed({
  get() {
    return props.modelValue
  },
  set(v) {
    emit('update:modelValue', v)
  },
})
</script>
