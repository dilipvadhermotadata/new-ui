<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :options="options"
    :searchable="searchable"
    :unassigned-value="unassignedValue"
    @change="$emit('change', $event)"
    @update:modelValue="$emit('update:modelValue', $event)"
  />
</template>

<script setup>
import { useSoftwareTypeComputed, useSoftwareTypeMethods } from '@/state/software-type/helpers'
import { computed, defineProps, defineEmits, onMounted } from 'vue'

defineOptions({
  name: 'SoftwareTypePicker',
})

const props = defineProps({
  searchable: { type: Boolean, default: true },
})

const { softwareTypeOptions } = useSoftwareTypeComputed()
const { fetchSoftwareType } = useSoftwareTypeMethods()
defineEmits(['change', 'update:modelValue'])

const unassignedValue = 0
const selectedEventName = 'softwareTypeSelected'

const options = computed(() => softwareTypeOptions.value)

onMounted(() => {
  fetchSoftwareType()
})
</script>
