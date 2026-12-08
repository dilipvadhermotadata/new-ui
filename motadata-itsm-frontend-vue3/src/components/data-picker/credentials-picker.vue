<template>
  <FlotoDropdownPicker
    :model-value="modelValue"
    v-bind="$attrs"
    :options="options"
    :unassigned-value="unassignedValue"
    @change="$emit('change', $event)"
    @update:modelValue="$emit('update:modelValue', $event)"
  />
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { getCredentialsApi } from '@/modules/asset-management/api/credentials-api'

defineOptions({ name: 'CredentialsPicker' })

// Props
const props = defineProps({
  searchable: { type: Boolean, default: true },
  discoveryType: { type: String, default: null },
  omittedTypes: {
    type: Array,
    default: () => [],
  },
  modelValue: [String, Number, Object, Array],
})

// Emits
const emit = defineEmits(['change', 'update:modelValue'])

// State
const unassignedValue = 0
const selectedEventName = 'credentialsSelected'
const loadedCredentials = ref([])

// Computed
const options = computed(() => loadedCredentials.value)

// Lifecycle
onMounted(async () => {
  const filters = props.discoveryType
    ? { discoveryType: props.discoveryType }
    : props.omittedTypes?.length
      ? { omittedTypes: props.omittedTypes }
      : {}

  try {
    const { items } = await getCredentialsApi(filters)
    loadedCredentials.value = items.map((t) => ({
      ...t,
      text: t.text || t.name,
      key: t.id,
    }))
  } catch (error) {
    console.error('Error loading credentials:', error)
  }
})
</script>
