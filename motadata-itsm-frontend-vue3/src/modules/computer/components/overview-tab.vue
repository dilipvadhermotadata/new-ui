<template>
  <FlotoContentLoader :loading="loading" skeleton="overview">
    <!-- 300px keeps a card intact (140px donut + legend); wraps on the grid's own
         width, not the viewport — this tab also renders in a ~540px panel. -->
    <div class="grid grid-cols-[repeat(auto-fit,minmax(max(300px,calc((100%-2rem)/3)),1fr))] gap-4">
      <AnalyticsCard
        v-if="canOpen('vulnerabilities')"
        icon="shield-check"
        color="var(--secondary-red)"
        :title="tc('vulnerability', 2)"
        view-more-tab="vulnerabilities"
        @view-more="emit('navigate-tab', 'vulnerabilities')"
      >
        <!-- Shared ob-* donut markup, so this card reads exactly like the patch
             and asset overview donuts (label/count sizing and spacing). -->
        <div class="ob-body ob-body--donut">
          <div class="ob-donut">
            <MiniDonutChart :values="vulnerabilitySlices" />
            <div class="ob-donut-center pointer-events-none">
              <div class="ob-donut-total">{{ vulnerabilityTotal }}</div>
              <div class="ob-donut-label">{{ tc('total') }}</div>
            </div>
          </div>
          <div class="ob-legend">
            <div v-for="row in vulnerabilityRows" :key="row.key" class="ob-legend-row">
              <span class="ob-legend-dot" :style="{ background: row.color }" />
              <span class="ob-legend-label" :title="row.label">{{ row.label }}</span>
              <span class="ob-legend-count">{{ row.count }}</span>
            </div>
          </div>
        </div>
      </AnalyticsCard>

      <AnalyticsCard
        v-if="canOpen('patches')"
        icon="package"
        color="var(--page-link-color)"
        :title="tc('patch', 2)"
        view-more-tab="patches"
        @view-more="emit('navigate-tab', 'patches')"
      >
        <div class="mt-2.5 flex items-baseline gap-1.5">
          <span class="text-display leading-none font-semibold tabular-nums text-detail">
            {{ patchTotal }}
          </span>
          <span class="text-caption text-soft">{{ tc('total') }}</span>
        </div>
        <div class="mt-3 flex-1">
          <MiniProgressList :rows="patchRows" />
        </div>
      </AnalyticsCard>

      <AnalyticsCard
        v-if="canOpen('deployment')"
        icon="download"
        color="var(--chart-neon-purple)"
        :title="t('deployment')"
        view-more-tab="deployment"
        @view-more="emit('navigate-tab', 'deployment')"
      >
        <template #title-extra>
          <MTooltip placement="top">
            <template #trigger>
              <MIcon
                name="info-circle"
                size="sm"
                class="shrink-0 cursor-pointer text-[var(--neutral-light)]"
              />
            </template>
            {{ t('data_for_last_n_months', { count: 3 }) }}
          </MTooltip>
        </template>
        <div class="mt-2.5 flex items-baseline gap-1.5">
          <span class="text-display leading-none font-semibold tabular-nums text-detail">
            {{ deploymentTotal }}
          </span>
          <span class="text-caption text-soft">{{ tc('total') }}</span>
        </div>
        <div class="mt-1 flex-1">
          <MiniBarChart :bars="deploymentBars" />
        </div>
      </AnalyticsCard>
    </div>

    <AnalyticsCard
      icon="monitor"
      color="var(--primary-alt)"
      :title="t('system_overview')"
      title-size="lg"
      head-spacing="md"
      class="mt-5 !rounded-[14px]"
    >
      <div
        class="grid grid-cols-[repeat(auto-fit,minmax(max(200px,calc((100%-4.5rem)/4)),1fr))] gap-x-6 gap-y-4"
      >
        <div v-for="field in systemFields" :key="field.key" class="min-w-0">
          <div class="text-sm text-muted">{{ field.label }}</div>
          <div class="mt-1 truncate text-body font-medium text-detail" :title="field.value">
            {{ field.value }}
          </div>
        </div>
      </div>
    </AnalyticsCard>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import { orNoValue } from '@components/overview/overview-helpers'
import { architectureOptions } from '@/modules/computer/helpers/options-map'
import { deploymentStatusColor } from '@/modules/remote-deployment/helpers/options-map'
import {
  getEndpointDeploymentCountApi,
  getEndpointVulnerabilityCountApi,
} from '@/modules/computer/computer-api'
import AnalyticsCard from '@/modules/remote-deployment/components/analytics-tab/analytics-card.vue'
import MiniDonutChart from '@components/overview/mini-donut-chart.vue'
import MiniProgressList from '@components/overview/mini-progress-list.vue'
import MiniBarChart from '@components/overview/mini-bar-chart.vue'

defineOptions({ name: 'ComputerOverviewTab' })

const props = defineProps({
  resourceId: { type: [String, Number], required: true },
  moduleName: { type: String, required: true },
  resource: { type: Object, default: () => ({}) },
  /** Ids of the tabs actually in the strip — a card only links to a live tab. */
  visibleTabIds: { type: Array, default: () => [] },
})

const emit = defineEmits(['navigate-tab'])

const { t, tc } = useI18n()

const loading = ref(false)
const vulnerabilityCounts = ref({ approved: 0, declined: 0, total: 0 })
const deploymentCounts = ref({ success: 0, failed: 0, inProgress: 0, other: 0, total: 0 })

const toCount = (value) => Number(value) || 0
const canOpen = (tabId) => (props.visibleTabIds || []).includes(tabId)

const vulnerabilityRows = computed(() => [
  {
    key: 'approved',
    label: t('approved'),
    color: 'var(--secondary-green)',
    count: vulnerabilityCounts.value.approved,
  },
  {
    key: 'declined',
    label: t('declined'),
    color: 'var(--neutral-regular)',
    count: vulnerabilityCounts.value.declined,
  },
])
const vulnerabilitySlices = computed(() =>
  vulnerabilityRows.value.map((row) => ({ value: row.count, color: row.color }))
)
const vulnerabilityTotal = computed(() => vulnerabilityCounts.value.total)

const patchRows = computed(() => [
  {
    label: tc('missing'),
    count: toCount(props.resource.missingPatch),
    color: 'var(--secondary-orange)',
  },
  {
    label: tc('installed'),
    count: toCount(props.resource.installedPatch),
    color: 'var(--secondary-green)',
  },
  {
    label: tc('ignored'),
    count: toCount(props.resource.declinedPatch),
    color: 'var(--neutral-regular)',
  },
])
const patchTotal = computed(() => toCount(props.resource.totalPatch))

const DEPLOYMENT_COLOR = deploymentStatusColor()
const deploymentBars = computed(() =>
  [
    { key: 'success', label: t('success') },
    { key: 'failed', label: t('failed') },
    { key: 'inProgress', label: t('in_progress') },
    { key: 'other', label: t('other') },
  ].map((bar) => ({
    ...bar,
    color: DEPLOYMENT_COLOR[bar.key],
    count: deploymentCounts.value[bar.key],
  }))
)
const deploymentTotal = computed(() => deploymentCounts.value.total)

const ARCHITECTURE_LABEL = Object.fromEntries(architectureOptions().map((o) => [o.key, o.text]))

// The reference lists asset hardware here (manufacturer, CPU, RAM…); an
// endpoint record carries none of that, so this shows what the agent reports.
const systemFields = computed(() => {
  const r = props.resource
  return [
    { key: 'hostName', label: tc('host_name'), value: orNoValue(r.hostName) },
    { key: 'osName', label: tc('os_name'), value: orNoValue(r.osName) },
    { key: 'osVersion', label: tc('os_version'), value: orNoValue(r.osVersion) },
    {
      key: 'architecture',
      label: tc('architecture'),
      value: orNoValue(ARCHITECTURE_LABEL[r.architecture] || r.architecture),
    },
    { key: 'ipAddress', label: tc('ip_address'), value: orNoValue(r.ipAddress) },
    { key: 'macAddress', label: tc('mac_address'), value: orNoValue(r.macAddress) },
    { key: 'domainName', label: tc('domain_name'), value: orNoValue(r.domainName) },
    { key: 'servicePack', label: tc('service_pack'), value: orNoValue(r.servicePack) },
    { key: 'agentVersion', label: tc('agent_version'), value: orNoValue(r.agentVersion) },
    {
      key: 'lastLoggedInUser',
      label: tc('last_logged_in_user'),
      value: orNoValue(r.lastLoggedInUser),
    },
    {
      key: 'lastLoginDate',
      label: tc('last_login_date'),
      value: r.lastLoginDate ? datetime(r.lastLoginDate) : orNoValue(),
    },
    { key: 'language', label: tc('language'), value: orNoValue(r.language) },
    {
      key: 'lastRebootTime',
      label: tc('last_reboot_time'),
      value: r.lastRebootTime ? datetime(r.lastRebootTime) : orNoValue(),
    },
  ]
})

function fetchVulnerabilityCounts() {
  return getEndpointVulnerabilityCountApi(props.resourceId)
    .catch(() => ({}))
    .then((data) => {
      vulnerabilityCounts.value = {
        approved: toCount(data?.approved),
        declined: toCount(data?.declined),
        total: toCount(data?.total),
      }
    })
}

// The endpoint analytics API covers patch installations from the last 3 months.
function fetchDeploymentCounts() {
  return getEndpointDeploymentCountApi(props.resourceId)
    .catch(() => ({}))
    .then((data) => {
      deploymentCounts.value = {
        success: toCount(data?.successful),
        failed: toCount(data?.failed),
        inProgress: toCount(data?.installing),
        other: toCount(data?.other),
        total: toCount(data?.total),
      }
    })
}

const load = () => {
  loading.value = true
  return Promise.all([
    canOpen('vulnerabilities') ? fetchVulnerabilityCounts() : null,
    canOpen('deployment') ? fetchDeploymentCounts() : null,
  ]).finally(() => {
    loading.value = false
  })
}

onMounted(load)
// The shell live-binds resource/resourceId onto this same instance, so prev/next
// navigation changes the endpoint without remounting — refetch or the counts
// stay on the endpoint the user just left.
watch(() => props.resourceId, load)
</script>
