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
      <MCol :size="6">
        <AutomaticPatchTestStatus :data="testStatusChartData" />
      </MCol>
      <MCol :size="6">
        <PatchTestSeverityDistribution :data="severityChartData" />
      </MCol>
    </MRow>

    <MRow>
      <MCol :size="12">
        <PatchTestResultsOverTime :data="patchTestResultsChartData" />
      </MCol>
    </MRow>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import AutomaticPatchTestStatus from './automatic-patch-test-status.vue'
import PatchTestSeverityDistribution from './patch-test-severity-distribution.vue'
import PatchTestResultsOverTime from './patch-test-results-over-time.vue'
import { getAutoPatchTestAnalyticsApi } from '@/modules/patch/patch-api'
import { getRemoteOfficesApi } from '@/modules/patch-management/api/remote-office-api'
import { summaryExecutionStatusPoints } from '@/data/execution-status-points'

defineOptions({ name: 'AutoPatchTestAnalyticsTab' })

const props = defineProps({
  patchTest: { type: Object, required: true },
})

const { t } = useI18n()

const timeFilter = ref('last_7_days')
const autoPatchTestAnalytics = ref({})
const loading = ref(false)
const remoteOfficeMap = ref({})

const dateTimeOptions = [
  { text: t('today'), key: 'today' },
  { text: t('last7days'), key: 'last_7_days' },
  { text: t('last15days'), key: 'last_15_days' },
  { text: t('last30days'), key: 'last_30_days' },
  { text: t('thisweek'), key: 'this_week' },
  { text: t('thismonth'), key: 'this_month' },
]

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

const formatNumber = (num) => {
  if (num === null || num === undefined) return '0'
  return Number(num).toLocaleString()
}

const formatPercentage = (num) => {
  if (num === null || num === undefined) return '0%'
  return `${Number(num).toFixed(2)}%`
}

const summaryMetrics = computed(() => {
  const analytics = autoPatchTestAnalytics.value
  return [
    {
      id: 'patches-tested',
      label: t('patches_tested'),
      value: formatNumber(analytics.patchesTested || 0),
      valueClass: 'text-secondary',
    },
    {
      id: 'successfully-tested',
      label: t('successfully_tested'),
      value: formatNumber(analytics.successfullyTested || 0),
      valueClass: 'text-success',
    },
    {
      id: 'failed-tests',
      label: t('failed_tests'),
      value: formatNumber(analytics.failedTests || 0),
      valueClass: 'text-error',
    },
    {
      id: 'in-progress-tests',
      label: t('in_progress_tests'),
      value: formatNumber(analytics.inProgressTests || 0),
      valueClass: 'text-primary',
    },
    {
      id: 'auto-approved',
      label: t('auto_approved'),
      value: formatPercentage(analytics.autoApprovedPercentage || 0),
      valueClass: 'text-success',
    },
    {
      id: 'active-tests',
      label: t('active_tests'),
      value: formatNumber(analytics.activeTests || 0),
      valueClass: 'text-primary',
    },
  ]
})

const testStatusChartData = computed(() => {
  const summary = autoPatchTestAnalytics.value.globalSummary || {}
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

const severityOrder = ['critical', 'important', 'moderate', 'low', 'unspecified']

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

const severityChartData = computed(() => {
  const severityCount = autoPatchTestAnalytics.value.severityCount || {}
  return severityOrder.map((key) => ({
    name: key.charAt(0).toUpperCase() + key.slice(1),
    y: severityCount[key] || 0,
    color: getSeverityColor(key),
  }))
})

// Keyed by execution status so the per-office breakdown reads the same as the Execution Status card.
const patchTestResultsChartData = computed(() => {
  const remoteOfficeSummary = autoPatchTestAnalytics.value.remoteOfficeSummary || {}
  const officeMap = remoteOfficeMap.value

  return Object.keys(remoteOfficeSummary).map((officeId) => ({
    name: officeMap[officeId]?.name || t('office_with_id', { id: officeId }),
    points: summaryExecutionStatusPoints(remoteOfficeSummary[officeId]?.statusdata || {}),
  }))
})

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
  } catch (error) {
    remoteOfficeMap.value = {}
  }
}

const fetchAnalytics = async () => {
  if (!props.patchTest?.id) return
  loading.value = true
  try {
    const timeFilterUpper = getTimeFilterForApi(timeFilter.value)
    const data = await getAutoPatchTestAnalyticsApi(props.patchTest.id, timeFilterUpper)
    autoPatchTestAnalytics.value = data

    if (data.remoteOfficeIds && data.remoteOfficeIds.length > 0) {
      await fetchRemoteOffices(data.remoteOfficeIds)
    } else {
      remoteOfficeMap.value = {}
    }
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchAnalytics()
})

watch(timeFilter, () => {
  fetchAnalytics()
})
</script>

<style scoped>
.chart-container {
  width: 100%;
}
</style>
