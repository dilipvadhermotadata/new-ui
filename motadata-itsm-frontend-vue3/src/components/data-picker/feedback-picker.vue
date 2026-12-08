<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :options="options"
    :unassigned-value="unassignedValue"
    :searchable="searchable"
  />
</template>

<script setup>
import { ref, computed } from 'vue'
import { useFormStore } from '@state/form'

defineOptions({ name: 'FeedbackPicker' })

// Props
const props = defineProps({
  searchable: {
    type: Boolean,
    default: true,
  },
})

// Data
const unassignedValue = ref(0)
const selectedEventName = ref('feedbackSelected')

const formStore = useFormStore()

// Computed: systemAsCustonField
const systemAsCustonField = computed(() => {
  const feedbackFields = formStore.feedbackFields()
  return feedbackFields.find((f) => f.canDelete === false) || {}
})

// Computed: options
const options = computed(() => {
  const scales = systemAsCustonField.value?.ratingScales || []
  return scales.map((t) => ({
    text: t.description,
    key: t.scaleNumber,
  }))
})
</script>
