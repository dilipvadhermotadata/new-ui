<template>
  <div class="flex flex-col flex-1 mx-4">
    <PatchSelectionList
      :ids="resource.patchIds"
      :searchable="true"
      :show-no-data="true"
      :hidden-columns="['downloadStatus', 'testStatus']"
      :empty-subtitle="t('no_deployment_patches_subtitle')"
    />
  </div>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import PatchSelectionList from '@/components/item-selection-list/patch-list.vue'

// Component name
defineOptions({
  name: 'PatchTab',
})

const { t } = useI18n()

// Props
const props = defineProps({
  resourceId: { type: Number, required: true },
  resource: { type: Object, default: () => ({}) },
})
</script>
