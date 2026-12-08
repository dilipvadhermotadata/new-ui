<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :searchable="searchable"
    :options="options"
    :unassigned-value="unassignedValue"
    :overlay-class-name="overlayClassName"
    @change="handleChange"
    @update:modelValue="handleUpdate"
  />
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { getTemplatesApi } from '@/modules/template/templates-api'

defineOptions({
  name: 'FlotoTemplatePicker',
})

const props = defineProps({
  moduleName: {
    type: String,
    required: true,
    default: undefined,
  },
  searchable: {
    type: Boolean,
    default: true,
  },
  overlayClassName: {
    type: String,
    default: 'picker-overlay wide-picker-overlay',
  },
})

// Emits
const emit = defineEmits(['change', 'update:modelValue', 'templateSelected'])

// State
const unassignedValue = 0
const loadedTemplates = ref([])
const selectedEventName = 'templateSelected'

// Computed
const options = computed(() => loadedTemplates.value)

// Lifecycle
onMounted(async () => {
  try {
    const { items } = await getTemplatesApi(
      {
        moduleName: props.moduleName,
        filter: { enabled: true },
        transform: false,
      },
      1000, // limit
      0 // offset
    )
    loadedTemplates.value = items.map((t) => ({
      ...t,
      text: t.text || t.name,
      key: t.id,
    }))
  } catch (error) {
    console.error('Error loading templates:', error)
  }
})

// Handlers
const handleChange = (val) => {
  emit('change', val)
  const selected = loadedTemplates.value.find((t) => t.id === val || t.key === val)
  if (selected) {
    emit('templateSelected', selected)
  } else {
    emit('templateSelected', null)
  }
}

const handleUpdate = (val) => {
  emit('update:modelValue', val)
  const selected = loadedTemplates.value.find((t) => t.id === val || t.key === val)
  if (selected) {
    emit('templateSelected', selected)
  } else if (val === 0 || val === undefined || val === null || val === '') {
    emit('templateSelected', null)
  }
}
</script>
