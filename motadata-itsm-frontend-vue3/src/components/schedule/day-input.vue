<template>
  <FlotoDropdownPicker
    v-if="!disabled"
    v-model="currentValue"
    as-input
    multiple
    :options="options"
  />
  <span v-else>
    {{
      currentValue && (currentValue || []).length > 0
        ? (currentValue.map((v) => (options.find((o) => o.key === v) || {}).text) || []).join(', ')
        : '---'
    }}
  </span>
</template>

<script setup>
import { computed } from 'vue'
import Range from 'lodash/range'
import Moment from 'moment'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'DayInput',
})

// Props
const props = defineProps({
  modelValue: { type: [Number, Array], default: undefined },
  disabled: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['update:modelValue'])

// Translation
const { t, __tc } = useI18n()

// Generate options
const options = (() => {
  const opts = []
  Range(1, 7).forEach((r) => {
    opts.push({
      text: t(Moment(`${r}`, 'd').format('dddd').toLowerCase()),
      key: r,
    })
  })
  opts.push({
    text: t(Moment(0, 'd').format('dddd').toLowerCase()),
    key: 7,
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
