<template>
  <DetailHeaderV2
    :resource="resource"
    :module-name="moduleName"
    route-name="computer"
    :route-params="{ configType: moduleName }"
    :pill-text="resource.name"
    :title-text="resource.hostName"
  >
    <template #before-title>
      <slot name="before-title" />
      <!-- OS family tile with agent reachability on its corner, as the
           reference leads the title — same green/amber the legacy dot used. -->
      <EntityIconBadge
        :icon="osIconName(resource.osName)"
        :status-color="agentStatusColor"
        class="mr-3"
      />
    </template>
    <template #actions>
      <slot name="actions" />
    </template>
  </DetailHeaderV2>
</template>

<script setup>
import { computed } from 'vue'
import DetailHeaderV2 from '@/components/detail-card/detail-header-v2.vue'
import EntityIconBadge from '@components/entity-icon-badge.vue'
import { osIconName } from '@components/os-icon'

defineOptions({ name: 'ComputerDetailHeaderV2' })

const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
})

const agentStatusColor = computed(() =>
  props.resource.active ? 'var(--secondary-green)' : 'var(--secondary-yellow)'
)
</script>
