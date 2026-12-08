<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :options="options"
    :unassigned-value="unassignedValue"
    :model-value="modelValue"
    @change="$emit('change', $event)"
    @update:modelValue="$emit('update:modelValue', $event)"
  />
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { getFileServerListApi } from '@/modules/patch-management/patch-management-api'

defineOptions({
  name: 'FileServerPicker',
})

const props = defineProps({
  searchable: { type: Boolean, default: false },
  modelValue: [String, Number, Object, Array],
})

const emit = defineEmits(['change', 'update:modelValue'])

const unassignedValue = ref(null)
const loadedFileServers = ref([])

const options = computed(() => loadedFileServers.value)

onMounted(async () => {
  try {
    const { items } = await getFileServerListApi()
    loadedFileServers.value = (items || []).map((t) => ({
      ...t,
      text: t.text || t.name,
      key: t.id,
    }))
  } catch (err) {
    console.error('Error loading file servers:', err)
  }
})
</script>
