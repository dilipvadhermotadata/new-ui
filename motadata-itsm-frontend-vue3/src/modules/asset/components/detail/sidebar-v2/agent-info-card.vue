<template>
  <div
    v-if="hasAgent && agent.name"
    class="apv2-agent group relative flex items-center gap-3 p-3 bg-[var(--detail-surface)]"
  >
    <IconTile icon="bot" icon-size="lg" tone="primary-alt" size="auto" class="p-3" />

    <div class="min-w-0 flex-1">
      <div class="flex items-center gap-1.5 text-body font-semibold text-regular">
        <FlotoDot v-if="statusColor" :bg="statusColor" :size="10" />
        <MTooltip placement="top">
          <template #trigger>
            <span class="truncate">{{ agent.name }}</span>
          </template>
          {{ agent.name }}
        </MTooltip>
        <span
          v-if="agent.agentVersion"
          class="apv2-agent-version shrink-0 rounded px-1.5 py-px text-micro font-500 text-primary-alt"
        >
          {{ versionLabel }}
        </span>
      </div>
      <div class="mt-0.5 flex items-center gap-1.5 text-caption text-neutral-regular">
        <MIcon name="sync" size="sm" />
        <MTooltip placement="top">
          <template #trigger>
            <span class="truncate">{{ lastSyncedLabel }}</span>
          </template>
          {{ lastSyncedLabel }}
        </MTooltip>
      </div>
    </div>

    <!-- Same action the header's ⋮ menu offers, rendered as the shared outline
         button; it carries its own confirm modal and network-selection drawer. -->
    <ScanNow
      v-if="!disabled"
      as-button
      class="apv2-agent-scan"
      :resource-id="resource.id"
      :module-name="moduleName"
      :asset="resource"
      :update-api="updateApi"
    />
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import constants from '@/constants'
import { formatDateTime } from '@/utils/date'
import { getAgentByAssetApi } from '@modules/asset-management/api/discovery-agents-api'
import ScanNow from '../../action-menu-items/scan-now.vue'
import IconTile from '@/components/icon-tile.vue'

defineOptions({ name: 'AssetAgentInfoCard' })

const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  updateApi: { type: Function, required: true },
})

const agent = ref({})

// Same predicate the Agent Information tab used to decide whether it applied,
// so the card appears on exactly the assets that tab did.
const hasAgent = computed(
  () =>
    [constants.ASSET_HARDWARE, constants.CMDB].indexOf(props.moduleName) >= 0 &&
    (props.resource.origin === 'agent' ||
      (!!props.resource.agentActiveStatus && props.resource.agentActiveStatus !== 'not_applicable'))
)

const statusColor = computed(() => {
  if (props.resource.agentActiveStatus === 'active') return '#6bda7b'
  if (props.resource.agentActiveStatus === 'not_active') return '#ffe000'
  return ''
})

const versionLabel = computed(() => {
  const version = String(agent.value.agentVersion || '')
  return version.startsWith('v') ? version : `v${version}`
})

const lastSyncedLabel = computed(
  () => `Last synced ${formatDateTime(agent.value.lastRefreshCallTime) || '---'}`
)

watch(
  () => [hasAgent.value, props.resource.id],
  () => {
    if (!hasAgent.value || !props.resource.id) {
      agent.value = {}
      return
    }
    getAgentByAssetApi(props.resource.id).then((data) => {
      agent.value = data || {}
    })
  },
  { immediate: true }
)
</script>

<style scoped>
/* The panel's own inset/rhythm tokens (detail-v2-sidebar-shell.less), so the
   card moves with the collapse cards below it. */
.apv2-agent {
  margin: var(--sv2-panel-gap) var(--sv2-panel-inset) 0;
  border-radius: var(--sv2-card-radius);
}

.apv2-agent-version {
  background: var(--primary-faded-bg);
}

/* Hover reveal stays in CSS: the UI kit ships an un-layered .opacity-0 that
   beats Tailwind's layered group-hover:opacity-100. Focusable for keyboard. */
.apv2-agent-scan {
  /* MButton root: un-layered .ant-btn { position: relative } beats layered `absolute`. */
  position: absolute;
  top: 8px;
  right: 8px;
  opacity: 0;
  transition: opacity 0.15s ease;
}
.apv2-agent:hover .apv2-agent-scan,
.apv2-agent-scan:focus-within {
  opacity: 1;
}
</style>
