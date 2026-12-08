<template>
  <div class="flex flex-col flex-1">
    <RegistrySelectionList :ids="resource.registryIds" :searchable="true" :show-no-data="true" />
  </div>
</template>

<script setup>
import RegistrySelectionList from '@/components/item-selection-list/registry-list.vue'

// Component name
defineOptions({
  name: 'RegistryTab',
})

// Props
const props = defineProps({
  resourceId: { type: Number, required: true },
  resource: { type: Object, default: () => ({}) },
})
</script>
