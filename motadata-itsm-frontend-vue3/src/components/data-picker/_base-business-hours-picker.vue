<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :model-value="modelValue"
    :options="options"
    :as-input="asInput"
    :searchable="searchable"
    @change="$emit('change', $event)"
    @update:modelValue="$emit('update:modelValue', $event)"
  />
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { getBusinessHoursApi } from '@/modules/business-hours/business-hours-api'

defineOptions({
  name: 'FlotoBusinessHourPicker',
  inheritAttrs: false,
})

const props = defineProps({
  modelValue: {
    type: [Number, Array],
    default: undefined,
  },
  asInput: {
    type: Boolean,
    default: true,
  },
  searchable: {
    type: Boolean,
    default: true,
  },
})

const emit = defineEmits(['change', 'update:modelValue'])

const loadedBusinessHours = ref([])

const options = computed(() => loadedBusinessHours.value)

onMounted(() => {
  getBusinessHoursApi().then(({ items }) => {
    loadedBusinessHours.value = items
      .filter(({ enabled }) => enabled)
      .map((t) => ({
        label: t.name,
        key: t.id,
      }))
  })
})
</script>
