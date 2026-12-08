<template>
  <FlotoContentLoader :loading="loading" skeleton="chart" class="px-4">
    <!-- Header Section -->
    <div class="flex items-center justify-end mb-4">
      <FlotoDropdownPicker
        v-model="timeFilter"
        as-input
        :options="dateTimeOptions"
        :allow-clear="false"
      />
    </div>

    <!-- Summary Metrics Cards -->
    <MRow class="mb-4">
      <MCol :size="4" v-for="metric in summaryMetrics" :key="metric.id" class="mt-2">
        <div
          class="rounded border border-neutral-lighter p-4 flex flex-col items-center justify-center h-24"
        >
          <div class="text-secondary font-semibold text-sm mb-1">
            {{ metric.label }}
          </div>
          <div class="font-semibold text-xl mb-1" :class="metric.valueClass">
            <!-- summaryMetrics entry, not a ref -->
            <!-- nosemgrep: semgrep.no-value-in-template -->
            {{ metric.value }}
          </div>
        </div>
      </MCol>
    </MRow>

    <!-- Charts Section -->
    <MRow class="mb-4">
      <!-- Overall Deployment Status -->
      <MCol :size="6">
        <OverallDeploymentStatus :data="deploymentStatusData" />
      </MCol>

      <!-- Patches by Severity -->
      <MCol :size="6">
        <PatchesBySeverity :data="severityData" />
      </MCol>
    </MRow>

    <!-- Remote Office Status -->
    <PatchStatusByRemoteOffice :data="remoteOfficeData" />
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import OverallDeploymentStatus from './overall-deployment-status.vue'
import PatchesBySeverity from './patches-by-severity.vue'
import PatchStatusByRemoteOffice from './patch-status-by-remote-office.vue'
import { getAutoPatchDeploymentAnalyticsApi } from '@/modules/patch/patch-api'
import { getRemoteOfficesApi } from '@/modules/patch-management/api/remote-office-api'
import { summaryExecutionStatusPoints } from '@/data/execution-status-points'

defineOptions({ name: 'AutoPatchDeploymentAnalyticsTab' })

const props = defineProps({
  patchDeployment: { type: Object, required: true },
})

const { t } = useI18n()

// State
const timeFilter = ref('last_7_days')
const autoPatchDeploymentAnalytics = ref({})
const loading = ref(false)
const remoteOfficeMap = ref({})

// Date Time Options
const dateTimeOptions = [
  { text: t('today'), key: 'today' },
  { text: t('last7days'), key: 'last_7_days' },
  { text: t('last15days'), key: 'last_15_days' },
  { text: t('last30days'), key: 'last_30_days' },
  { text: t('thisweek'), key: 'this_week' },
  { text: t('thismonth'), key: 'this_month' },
]

// Convert timeFilter key to uppercase for API
const getTimeFilterForApi = (key) => {
  const map = {
    today: 'TODAY',
    last_7_days: 'LAST_7_DAYS',
    last_15_days: 'LAST_15_DAYS',
    last_30_days: 'LAST_30_DAYS',
    this_week: 'THIS_WEEK',
    this_month: 'THIS_MONTH',
  }
  return map[key] || 'LAST_7_DAYS'
}

// Format number with commas
const formatNumber = (num) => {
  if (num === null || num === undefined) return '0'
  return num.toLocaleString()
}

// Format percentage
const formatPercentage = (num) => {
  if (num === null || num === undefined) return '0%'
  return `${Number(num).toFixed(2)}%`
}

// Summary Metrics - computed from analytics data
const summaryMetrics = computed(() => {
  const analytics = autoPatchDeploymentAnalytics.value
  return [
    {
      id: 'success-rate',
      label: t('patch_success_rate'),
      value: formatPercentage(analytics.patchSuccessRate || 0),
      valueClass: 'text-success',
    },
    {
      id: 'patches-deployed',
      label: t('patches_deployed'),
      value: formatNumber(analytics.patchesDeployed || 0),
      valueClass: 'text-primary',
    },
    {
      id: 'devices-patched',
      label: t('devices_patched'),
      value: formatNumber(analytics.devicesPatched || 0),
      valueClass: 'text-primary',
    },
    {
      id: 'pending-patches',
      label: t('pending_patches'),
      value: formatNumber(analytics.pendingPatches || 0),
      valueClass: 'text-warning',
    },
    {
      id: 'failed-deployments',
      label: t('failed_patch_installations'),
      value: formatNumber(analytics.failedDeployments || 0),
      valueClass: 'text-error',
    },
    {
      id: 'expired-deployments',
      label: t('expired_patch_installations'),
      value: formatNumber(analytics.expiredDeployments || 0),
      valueClass: 'text-secondary',
    },
  ]
})

// Deployment Status Data - from globalSummary (show all statuses even if 0)
const deploymentStatusData = computed(() => {
  const summary = autoPatchDeploymentAnalytics.value.globalSummary || {}
  return [
    { name: t('draft'), y: summary.draft || 0, color: 'var(--neutral-regular)' },
    { name: t('ready_to_deploy'), y: summary.readyToDeploy || 0, color: 'var(--secondary-orange)' },
    { name: t('in_progress'), y: summary.inProgress || 0, color: 'var(--primary-alt)' },
    { name: t('completed'), y: summary.completed || 0, color: 'var(--secondary-green)' },
    { name: t('expired'), y: summary.expired || 0, color: 'var(--page-text-color)' },
    { name: t('cancelled'), y: summary.cancelled || 0, color: 'var(--secondary-red)' },
    {
      name: t('partial_completed'),
      y: summary.partialCompleted || 0,
      color: 'var(--secondary-yellow)',
    },
  ]
})

// Severity Data - from severityDirectCount (show all severities even if 0)
const severityData = computed(() => {
  const severityDirectCount = autoPatchDeploymentAnalytics.value.severityWiseCount || {}

  // Define all possible severities
  const allSeverities = ['critical', 'important', 'moderate', 'low', 'unspecified']

  return allSeverities.map((severityKey) => {
    const count = severityDirectCount[severityKey] || 0
    return {
      name: severityKey.charAt(0).toUpperCase() + severityKey.slice(1),
      y: count,
      color: getSeverityColor(severityKey),
    }
  })
})

// Get color for severity
const getSeverityColor = (severityKey) => {
  const colorMap = {
    critical: 'var(--secondary-red)',
    important: 'var(--secondary-orange)',
    moderate: 'var(--secondary-yellow)',
    low: 'var(--secondary-green)',
    unspecified: 'var(--page-text-color)',
  }
  return colorMap[severityKey.toLowerCase()] || 'var(--page-text-color)'
}

// Remote Office Data - from remoteOfficeSummary, keyed by execution status so the office
// breakdown reads the same as the Execution Status card.
const remoteOfficeData = computed(() => {
  const remoteOfficeSummary = autoPatchDeploymentAnalytics.value.remoteOfficeSummary || {}
  const officeMap = remoteOfficeMap.value

  return Object.keys(remoteOfficeSummary).map((officeId) => ({
    name: officeMap[officeId]?.name || t('office_with_id', { id: officeId }),
    points: summaryExecutionStatusPoints(remoteOfficeSummary[officeId]?.statusdata || {}),
  }))
})

// Fetch remote office names
const fetchRemoteOffices = async (officeIds) => {
  if (!officeIds || officeIds.length === 0) return
  const uniqueIds = [...new Set(officeIds)]
  try {
    const data = await getRemoteOfficesApi({ ids: uniqueIds }, undefined, undefined, {
      archived: true,
    })
    const map = {}
    data.items?.forEach((office) => {
      map[String(office.id)] = { name: office.name, id: office.id }
    })
    remoteOfficeMap.value = map
  } catch {
    remoteOfficeMap.value = {}
  }
}

// Fetch analytics data
const fetchAnalytics = async () => {
  if (!props.patchDeployment?.id) return
  loading.value = true
  try {
    const timeFilterUpper = getTimeFilterForApi(timeFilter.value)
    const data = await getAutoPatchDeploymentAnalyticsApi(props.patchDeployment.id, timeFilterUpper)
    autoPatchDeploymentAnalytics.value = data

    // Fetch remote office names if we have office IDs
    if (data.remoteOfficeIds && data.remoteOfficeIds.length > 0) {
      await fetchRemoteOffices(data.remoteOfficeIds)
    }
  } finally {
    loading.value = false
  }
}

// Watch for timeFilter changes
watch(
  timeFilter,
  () => {
    fetchAnalytics()
  },
  { immediate: true }
)
</script>
