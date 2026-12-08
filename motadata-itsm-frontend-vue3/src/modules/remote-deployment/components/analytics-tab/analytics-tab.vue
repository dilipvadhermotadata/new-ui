<template>
  <FlotoContentLoader :loading="loading" class="rd-overview">
    <template #waiting>
      <FlotoOverviewSkeleton :sections="skeletonSections" />
    </template>

    <div class="flex min-w-0 flex-col gap-4">
      <!-- Deployment: headline counters with the breakdowns nested inside, as
           the prototype groups them. -->
      <AnalyticsCard
        icon="download"
        color="var(--chart-neon-purple)"
        :title="t('deployment')"
        title-size="lg"
        head-spacing="md"
        :view-more-tab="canOpen('installation') ? 'installation' : undefined"
        @view-more="emit('navigate-tab', 'installation')"
      >
        <!-- With a single breakdown card the prototype stacks the four counters
             2×2 beside it; with two (patch) the counters run in a row above. -->
        <div :class="{ 'rd-split-grid grid grid-cols-2 gap-4': isSplit }">
          <div class="rd-tiles grid gap-3" :class="isSplit ? 'grid-cols-2' : 'grid-cols-4'">
            <div
              v-for="row in globalRows"
              :key="row.key"
              class="rounded-[10px] border border-line bg-page-bg px-4 py-3 text-center"
              :class="{
                'cursor-pointer': row.interactive,
                'flex flex-col items-center justify-center': isSplit,
              }"
              :role="row.interactive ? 'button' : undefined"
              :tabindex="row.interactive ? 0 : undefined"
              @click="openOtherStatus(row)"
              @keydown.enter="openOtherStatus(row)"
              @keydown.space.prevent="openOtherStatus(row)"
            >
              <div class="inline-flex items-center gap-1.5 text-body text-muted">
                <FlotoDot :size="8" :bg="row.color" />
                {{ row.label }}
              </div>
              <div
                class="mt-1.5 text-display leading-none font-bold tabular-nums"
                :style="{ color: row.color }"
              >
                {{ row.count }}
              </div>
            </div>
          </div>

          <div
            class="rd-breakdown-grid grid gap-4"
            :class="isSplit ? 'grid-cols-1' : 'mt-4 grid-cols-2'"
          >
            <CategoryPatchStatus
              v-if="isPatchDeployment"
              :category-summary="remoteDeploymentAnalytics.categorySummary"
              :categories="remoteDeploymentAnalytics.categories"
            />
            <RemoteOfficeStatus
              v-model="selectedOffice"
              :remote-office-summary="remoteDeploymentAnalytics.remoteOfficeSummary"
              :remote-office-ids="remoteDeploymentAnalytics.remoteOfficeIds"
            />
          </div>
        </div>
      </AnalyticsCard>

      <!-- Each card claims width in proportion to its tiles, so two light cards
           share a row and a card with many tiles wraps onto its own. -->
      <div class="flex flex-wrap gap-4">
        <PlatformStatusCard
          :style="cardFlex(platformCount)"
          :platform-summary="remoteDeploymentAnalytics.platformSummary"
          :total-devices="remoteDeploymentAnalytics.totalDevices"
          :overall-success-rate="remoteDeploymentAnalytics.success_rate"
          :module-name="moduleName"
        />

        <SeverityStatusCard
          v-if="isPatchDeployment"
          :style="cardFlex(severityCount)"
          :severity-summary="remoteDeploymentAnalytics.severitySummary"
          :overall-success-rate="remoteDeploymentAnalytics.success_rate"
        />
      </div>
    </div>

    <ExecutionStatusBreakdownDrawer
      v-model:open="otherStatusDrawerVisible"
      :points="groupedExecutionStatus.other"
      :title="t('other_status_breakdown')"
    />
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import {
  groupExecutionStatusPoints,
  summaryExecutionStatusPoints,
} from '@/data/execution-status-points'
import { getPatchAnalyticsApi } from '@/modules/patch/patch-api'
import constants from '@/constants'
import AnalyticsCard from './analytics-card.vue'
import CategoryPatchStatus from './category-patch-status.vue'
import RemoteOfficeStatus from './remote-office-status.vue'
import ExecutionStatusBreakdownDrawer from './execution-status-breakdown-drawer.vue'
import PlatformStatusCard from './platform-status-card.vue'
import SeverityStatusCard from './severity-status-card.vue'

defineOptions({ name: 'AnalyticsTab' })

const props = defineProps({
  resourceId: { type: [String, Number], required: true },
  moduleName: { type: String, required: true },
  /** Passed to every tab by the detail shell; declared so it does not fall through to the DOM. */
  resource: { type: Object, default: () => ({}) },
  /** Ids of the tabs actually in the strip — a card only links to a live tab. */
  visibleTabIds: { type: Array, default: () => [] },
})

const emit = defineEmits(['navigate-tab'])

const { t } = useI18n()

const selectedOffice = ref('1')
const otherStatusDrawerVisible = ref(false)
const loading = ref(false)

// Every card reads straight off this shape, so a failed fetch has to restore it
// rather than leave a partial object behind.
const emptyAnalytics = () => ({
  executionStatusWiseCount: { statusdata: {}, successRate: 0 },
  platformSummary: {},
  severitySummary: {},
  categorySummary: {},
  categories: [],
  remoteOfficeSummary: {},
  remoteOfficeIds: [],
  totalDevices: 0,
  success_rate: 0,
})

const remoteDeploymentAnalytics = ref(emptyAnalytics())

const isPatchDeployment = computed(() => props.moduleName === constants.PATCH_REMOTE_DEPLOYMENT)

// Only patch deployments carry a second breakdown (by category); the rest put
// the counters beside the single Remote Office card.
const isSplit = computed(() => !isPatchDeployment.value)

// Mirrors the loaded layout: the deployment card, then one breakdown card per dimension.
const skeletonSections = computed(() => [
  { kind: 'deployment', count: 1, split: isSplit.value },
  { kind: 'card', count: 1, rows: 6 },
  ...(isPatchDeployment.value ? [{ kind: 'card', count: 1, rows: 6 }] : []),
])

const countBlocks = (summary) =>
  Object.values(summary || {}).filter((block) => block?.statusdata).length

const platformCount = computed(() => countBlocks(remoteDeploymentAnalytics.value.platformSummary))
const severityCount = computed(() => countBlocks(remoteDeploymentAnalytics.value.severitySummary))

// 320px tile + 16px gap per tile, plus the card's own padding.
const cardFlex = (tiles) => {
  const n = Math.max(tiles, 1)
  return { flex: `${n} 1 ${n * 336 + 32}px` }
}

const canOpen = (tabId) => (props.visibleTabIds || []).includes(tabId)

const executionStatusData = computed(
  () => remoteDeploymentAnalytics.value.executionStatusWiseCount?.statusdata || {}
)

const groupedExecutionStatus = computed(() => groupExecutionStatusPoints(executionStatusData.value))

const globalRows = computed(() =>
  summaryExecutionStatusPoints(executionStatusData.value).map((point) => ({
    key: point.key,
    label: point.name,
    color: point.color,
    count: point.y,
    // Only "Other" opens anything — the rest are plain counters.
    interactive: point.key === 'other',
  }))
)

const openOtherStatus = (row) => {
  if (row.interactive) otherStatusDrawerVisible.value = true
}

onMounted(() => {
  loading.value = true
  getPatchAnalyticsApi(props.moduleName, props.resourceId)
    .then((data) => {
      remoteDeploymentAnalytics.value = data
    })
    .catch(() => {
      remoteDeploymentAnalytics.value = emptyAnalytics()
    })
    .finally(() => {
      loading.value = false
    })
})
</script>

<style scoped>
/* The detail pane narrows to a fraction of the viewport (split view, sidebar
   drag handle), so every threshold below tracks the pane, not the window. */
.rd-overview {
  container-type: inline-size;
}

/* Un-layered, so these out-rank the grid-cols-* utilities in the template. */
@container (max-width: 720px) {
  .rd-breakdown-grid,
  .rd-split-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

@container (max-width: 640px) {
  .rd-tiles {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
