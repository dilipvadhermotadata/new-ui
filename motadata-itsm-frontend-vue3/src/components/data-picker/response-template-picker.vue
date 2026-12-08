<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :model-value="modelValue"
    :searchable="searchable"
    :options="options"
    :as-input="asInput"
    :overlay-class-name="overlayClassName"
    @change="$emit('change', $event)"
    @update:model-value="$emit('update:modelValue', $event)"
  />
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { getResponseTemplatesApi } from '@/modules/response-template/response-template-api'

defineOptions({
  name: 'ResponseTemplatePicker',
})

// Props
const props = defineProps({
  modelValue: {
    type: [Number, String, Array],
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
  moduleName: {
    type: String,
    required: true,
  },
  overlayClassName: {
    type: String,
    default: 'picker-overlay wide-picker-overlay',
  },
})

// Emits
const emit = defineEmits(['change', 'update:modelValue'])

// State
const loadedResponseTemplates = ref([])

// Computed
const options = computed(() => loadedResponseTemplates.value)

// Methods
const getResponseTemplates = async (limit, offset) => {
  try {
    const { items } = await getResponseTemplatesApi({ enabled: true }, limit, offset)
    loadedResponseTemplates.value = items.map((t) => ({
      ...t,
      text: t.name,
      key: t.id,
    }))
  } catch (error) {
    console.error('Error loading response templates:', error)
    loadedResponseTemplates.value = []
  }
}

// Lifecycle
onMounted(() => {
  getResponseTemplates()
})
</script>
