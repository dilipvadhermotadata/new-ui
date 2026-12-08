<template>
  <FlotoFormItem
    v-model="internalValue"
    :label="columnName"
    :rules="required ? 'required|nonzero' : undefined"
    :label-col="{ xxl: 3, xl: 4, lg: 4 }"
    :wrapper-col="{ xxl: 9, xl: 8, lg: 8 }"
  >
    <FlotoDropdownPicker v-model="internalValue" searchable as-input :options="columnOptions" />
  </FlotoFormItem>
</template>

<script setup>
import { computed } from 'vue'

defineOptions({
  name: 'ColumnMappingPicker',
})

// Props
const props = defineProps({
  modelValue: { type: String, default: undefined },
  required: { type: Boolean, default: false },
  columnName: { type: String, required: true },
  columnOptions: { type: Array, required: true },
})

// Emits
const emit = defineEmits(['update:modelValue', 'change'])

// Computed
const internalValue = computed({
  get() {
    return props.modelValue
  },
  set(value) {
    emit('update:modelValue', value)
    emit('change', value)
  },
})
</script>
