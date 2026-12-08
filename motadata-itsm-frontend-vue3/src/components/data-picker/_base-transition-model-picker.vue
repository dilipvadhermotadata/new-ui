<script setup>
import { ref, computed, onMounted } from 'vue'
import { getChangeModelsApi } from '@/modules/change-model/change-model-api'

defineOptions({
  name: 'FlotoTransitionModelPicker',
})

const props = defineProps({
  moduleName: { type: String, required: true, default: undefined },
  searchable: { type: Boolean, default: true },
  serviceCatalogId: { type: [Number, String], default: undefined },
  overlayClassName: {
    type: String,
    default: 'picker-overlay wide-picker-overlay',
  },
})

const emit = defineEmits(['change', 'update:modelValue'])

const unassignedValue = 0
const loadedOptions = ref([])

const options = computed(() => loadedOptions.value)

onMounted(async () => {
  const params = {
    moduleName: props.moduleName,
    transform: false,
    ...(props.serviceCatalogId ? { parentId: +props.serviceCatalogId } : {}),
  }

  const { items } = await getChangeModelsApi(params)
  loadedOptions.value = items.map((t) => ({ ...t, key: t.id }))
})
</script>

<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :options="options"
    :searchable="searchable"
    :overlay-class-name="overlayClassName"
    :unassigned-value="unassignedValue"
    @change="emit('change', $event)"
    @update:modelValue="emit('update:modelValue', $event)"
  />
</template>
