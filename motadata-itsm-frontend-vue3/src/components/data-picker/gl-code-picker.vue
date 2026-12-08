<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :options="options"
    :unassigned-value="unassignedValue"
    :searchable="searchable"
    @change="$emit('change', $event)"
    @update:modelValue="$emit('update:modelValue', $event)"
  />
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { getGlCodesApi } from '@/modules/purchase-management/api/gl-code-api'

defineOptions({
  name: 'GlCodePicker',
})

defineEmits(['change', 'update:modelValue'])

defineProps({
  searchable: { type: Boolean, default: true },
})

const loadedGlCode = ref([])
const unassignedValue = 0
const selectedEventName = 'glCodeSelected'

const options = computed(() => loadedGlCode.value)

onMounted(async () => {
  const { items } = await getGlCodesApi({ transform: false })
  loadedGlCode.value = items.map((t) => ({
    ...t,
    key: t.id,
    name: t.glCode,
  }))
})
</script>
