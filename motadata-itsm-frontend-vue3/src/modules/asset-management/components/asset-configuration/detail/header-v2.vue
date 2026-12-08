<template>
  <DetailHeaderV2
    :resource="resource"
    :module-name="moduleName"
    route-name="asset-management"
    route-action="asset-configuration-view"
    :pill-text="resource.name"
    :title-text="resource.displayName"
  >
    <template #before-title>
      <slot name="before-title" />
    </template>
    <!-- Status moves only through the action menu (cancel), as on the legacy
         page, so the header offers no status picker or edit link. -->
    <template #actions>
      <slot name="actions" />
    </template>
  </DetailHeaderV2>
</template>

<script setup>
import DetailHeaderV2 from '@/components/detail-card/detail-header-v2.vue'

defineOptions({ name: 'AssetConfigurationDetailHeaderV2' })

defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
})
</script>
