<template>
  <FlotoDropdownPicker
    v-if="!disabled"
    v-model="currentValue"
    as-input
    multiple
    show-checkbox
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
  name: 'MonthInput',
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
  Range(1, 13).forEach((r) => {
    opts.push({
      text: t(Moment(`${r}`, 'M').format('MMMM').toLowerCase()),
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
