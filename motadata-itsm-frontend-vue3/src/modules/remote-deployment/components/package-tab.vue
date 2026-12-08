<template>
  <div class="flex flex-col flex-1">
    <PackageSelectionList
      :ids="resource.packagesIds.map((i) => i.configId)"
      :searchable="true"
      :show-no-data="true"
      :hidden-columns="['fileType', 'osArchitecture']"
      :resource="resource"
      id-as-pill
    />
  </div>
</template>

<script setup>
import PackageSelectionList from '@/components/item-selection-list/packages-list.vue'

// Component name
defineOptions({
  name: 'PackageTab',
})

// Props
const props = defineProps({
  resourceId: { type: Number, required: true },
  resource: { type: Object, default: () => ({}) },
})
</script>
