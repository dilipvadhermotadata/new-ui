<script setup>
import { computed } from 'vue'
import { cloneDeep } from 'lodash-es'
import { getReportAccessLevelOptions } from '../helpers/report-access-level'

const props = defineProps({
  modelValue: { type: [String, Number, Array], default: null },
  asInput: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

const options = computed(() => cloneDeep(getReportAccessLevelOptions()))

const handleUpdate = (value) => {
  emit('update:modelValue', value)
}
</script>

<template>
  <FlotoDropdownPicker
    :model-value="modelValue"
    :options="options"
    :as-input="asInput"
    :disabled="disabled"
    @update:model-value="handleUpdate"
  />
</template>
