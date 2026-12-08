<template>
  <FlotoDropdownPicker
    v-if="(!disabled && !onlyText) || usePicker"
    :model-value="modelValue"
    :multiple="multiple"
    :options="timezoneOptions"
    as-input
    immediate-search
    searchable
    :placeholder="placeholder"
    :bordered="bordered"
    @update:modelValue="$emit('update:modelValue', $event)"
    @change="handleChange"
    @selected="$emit('selected', $event)"
  />
  <span v-else class="text-ellipsis">
    {{ (selectedItem || {}).text }}
  </span>
</template>

<script setup>
import { useTimezoneComputed } from '@/state/timezone'
import { computed } from 'vue'

defineOptions({
  name: 'FlotoTimeZonePicker',
  inheritAttrs: false,
})

const props = defineProps({
  modelValue: { type: [Array, String], default: undefined },
  multiple: { type: Boolean, default: false },
  usePicker: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  onlyText: { type: Boolean, default: false },
  placeholder: { type: String, default: undefined },
  bordered: { type: Boolean, default: true }, // Add bordered prop with default true
})

const emit = defineEmits(['update:modelValue', 'change', 'selected'])

const { timezoneOptions } = useTimezoneComputed()

const selectedItem = computed(() => {
  if (props.modelValue) {
    return timezoneOptions.value.find((t) => t.key === props.modelValue)
  }
  return {}
})

function handleChange(value) {
  if (value === undefined || value === '') {
    emit('update:modelValue', undefined)
    emit('change', undefined)
  }
  emit('update:modelValue', value)
  emit('change', value)
}
</script>
