<script setup>
import { computed } from 'vue'
import { cloneDeep } from 'lodash-es'
import { getDashboardAccessLevelOptions } from '../helpers/dashboard-access-level'

const props = defineProps({
  modelValue: { type: [String, Number, Array], default: null },
  asInput: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

const options = computed(() => cloneDeep(getDashboardAccessLevelOptions()))

const handleUpdate = (value) => {
  emit('update:modelValue', value)
}
</script>

<template>
  <FlotoDropdownPicker
    :model-value="modelValue"
    :options="options"
    :as-input="asInput"
    @update:model-value="handleUpdate"
  />
</template>
