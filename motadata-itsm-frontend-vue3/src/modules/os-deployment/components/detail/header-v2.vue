<template>
  <DetailHeaderV2
    :resource="resource"
    :module-name="moduleName"
    route-name="os-deployment"
    route-action="deployment-detail"
    :pill-text="resource.name"
    :title-text="resource.displayName"
  >
    <template #before-title>
      <slot name="before-title" />
    </template>
    <template #pill-prefix>
      <MIcon name="monitor-cog" size="md" class="mr-1" />
    </template>
    <template #actions>
      <slot name="actions" />
    </template>
  </DetailHeaderV2>
</template>

<script setup>
import DetailHeaderV2 from '@/components/detail-card/detail-header-v2.vue'

defineOptions({ name: 'OsDeploymentDetailHeaderV2' })

defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
})
</script>
