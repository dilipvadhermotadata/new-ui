<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :options="options"
    :searchable="searchable"
    :unassigned-value="unassignedValue"
    :model-value="modelValue"
    @update:modelValue="emit('update:modelValue', $event)"
    @change="emit('change', $event)"
  />
</template>

<script setup>
import { computed, onMounted } from 'vue'
import {
  useSoftwareLicenseTypeComputed,
  useSoftwareLicenseTypeMethods,
} from '@/state/software-license-type/helpers'

defineOptions({
  name: 'SoftwareLicenseTypePicker',
})

const props = defineProps({
  modelValue: {
    type: [String, Number],
    default: undefined,
  },
  searchable: {
    type: Boolean,
    default: true,
  },
})

const emit = defineEmits(['update:modelValue', 'change'])

const { softwareLicenseTypeOptions } = useSoftwareLicenseTypeComputed()
const { fetchSoftwareLicenseType } = useSoftwareLicenseTypeMethods()

const unassignedValue = 0
const options = computed(() => softwareLicenseTypeOptions.value)

onMounted(() => {
  fetchSoftwareLicenseType()
})
</script>
