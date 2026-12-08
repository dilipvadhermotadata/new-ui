<template>
  <FlotoDropdownPicker
    :model-value="modelValue"
    v-bind="$attrs"
    :options="options"
    :unassigned-value="unassignedValue"
    @change="$emit('change', $event)"
    :searchable="searchable"
    @update:modelValue="$emit('update:modelValue', $event)"
  />
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { getCostCentersApi } from '@/modules/purchase-management/api/cost-center-api'

defineOptions({ name: 'CostCenterPicker' })

// Props
const props = defineProps({
  searchable: { type: Boolean, default: true },
  modelValue: [String, Number, Object, Array],
})

// Emits
const emit = defineEmits(['change', 'update:modelValue'])

// State
const unassignedValue = 0
const selectedEventName = 'costCenterSelected'
const loadedCostCenter = ref([])

// Computed
const options = computed(() => loadedCostCenter.value)

// Lifecycle
onMounted(async () => {
  try {
    const { items } = await getCostCentersApi({ transform: false })
    loadedCostCenter.value = items.map((t) => ({ ...t, key: t.id }))
  } catch (error) {
    console.error('Error loading cost centers:', error)
  }
})
</script>
