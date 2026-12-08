<template>
  <FlotoContentLoader
    classes="h-100"
    :transition="useTransition ? undefined : 'none'"
    :loading="loading"
    skeleton="detail-v2"
    :skeleton-props="{ tabs: 0, showSidebar: false }"
  >
    <ReportDetailV2
      v-if="report.id"
      :resource="report"
      :module-name="moduleName"
      v-bind="{ ...$attrs }"
    >
      <template #before-title>
        <FlotoBackButton
          v-if="isPage"
          :to="backLink || defaultBackLink"
          class="text-neutral-light mx-2 mt-0.5"
          @click.prevent="goBack"
        />
        <span v-else><slot /></span>
      </template>

      <template #actions>
        <FlotoTimeRangePicker
          v-if="isDateFilterSupported"
          :model-value="dateRange"
          @change="handleRangeChange"
        />

        <!-- Report configuration drawer: no prototype counterpart, kept so nothing is lost. -->
        <ReportInfo
          :all-columns="allColumns"
          :all-co-related-columns="allCoRelatedColumns"
          :qualification-options="qualificationOptions"
          :report="report"
        >
          <template #trigger="{ open }">
            <MTooltip>
              <template #trigger>
                <MButton
                  id="report-info-btn"
                  shape="circle"
                  variant="neutral-lighter"
                  :shadow="false"
                  :aria-label="t('details')"
                  @click="open"
                >
                  <MIcon name="info-circle" size="md" />
                </MButton>
              </template>
              {{ t('details') }}
            </MTooltip>
          </template>
        </ReportInfo>

        <!-- One icon, Download | Email tabs, as in the prototype. -->
        <ExportButton
          :header="t('download_report')"
          :button-text="t('download')"
          :file-name="report.name"
          :modes="exportModes"
          :email-defaults="{ kind: 'report', name: report.name }"
          @submit="handleExportSubmit"
        >
          <template #trigger>
            <MTooltip>
              <template #trigger>
                <MButton
                  id="download-report-btn"
                  shape="circle"
                  variant="neutral-lighter"
                  :shadow="false"
                  :aria-label="t('download')"
                >
                  <MIcon name="download" size="md" />
                </MButton>
              </template>
              {{ t('download') }}
            </MTooltip>
          </template>
        </ExportButton>

        <ScheduleBtn v-if="canManage" :report="report" />

        <MTooltip v-if="canManage">
          <template #trigger>
            <MButton
              id="edit-report-btn"
              shape="circle"
              variant="neutral-lighter"
              :shadow="false"
              :aria-label="t('edit')"
              @click="goToEdit"
            >
              <MIcon name="square-pen" size="md" />
            </MButton>
          </template>
          {{ t('edit') }}
        </MTooltip>

        <ActionMenu v-if="canManage" :report="report" @delete="handleDeleteReport" />
      </template>

      <!-- Not `.detail-v2-tab-content--in-scroll-col` like the tabbed detail
           pages. Measured: that class's only effect here is `padding: 12px
           var(--detail-gutter)`, and this page's prototype body is a uniform
           24px. The shell rule is un-layered, so it beats these utilities —
           adopting it would mean `py-6!` to win back the inset it just took.
           Same horizontal gutter either way, so cards line up with the title. -->
      <div class="flex flex-1 flex-col px-(--detail-gutter) py-6">
        <div v-if="report.description" class="mb-4">
          <small
            class="text-detail mb-1 block text-(length:--text-sm) font-semibold uppercase tracking-wide"
          >
            {{ t('description') }}
          </small>
          <FlotoReadMore :height="20 * 3">
            <div class="detail-text-secondary text-body">
              {{ report.description }}
            </div>
          </FlotoReadMore>
        </div>

        <FlotoContentLoader :loading="previewLoading" class="flex min-h-0 flex-1 flex-col">
          <template v-if="hasPreview">
            <!-- Not DetailFieldCard: the prototype's chart card has no grey title bar. -->
            <div
              v-if="showChart"
              class="mb-4 rounded-lg border border-solid border-(--detail-border) bg-page-bg p-4"
            >
              <div class="mb-2 flex h-8 items-center justify-between gap-2">
                <span class="detail-title truncate">{{ report.name }}</span>
                <ChartTypeSwitcher v-model="chartType" :exclude-types="excludedChartTypes" />
              </div>
              <FlotoNoData v-if="noData" class="w-full">
                <template #message>{{ tc('no_chart_data') }}</template>
              </FlotoNoData>
              <ChartOptions
                v-else-if="chartData"
                :key="chartType"
                :data="chartData.series"
                :widget-type="chartType"
                :widget="report.chart"
                :vertical="vertical"
                :height="chartHeight"
                enable-legend
                :enable-export="false"
                :legend-options="CHART_LEGEND_OPTIONS"
                :categories="chartData.categories || []"
              >
                <template #default="{ options }">
                  <Chart v-if="options.series.length" :options="options" />
                  <div v-else class="flex flex-1 flex-col items-center justify-center">
                    <MPlaceholder />
                    <h5>{{ t('loading') }}</h5>
                  </div>
                </template>
              </ChartOptions>
            </div>

            <!-- Summary: one card per record. Other types: one table in one card. -->
            <template v-if="previewData.length">
              <template v-if="isSummary">
                <DetailFieldCard v-for="(preview, index) in previewData" :key="index" class="mb-4">
                  <template #title>{{ preview.title }}</template>
                  <PreviewTable :report-type="report.reportType" :data="preview" />
                </DetailFieldCard>
              </template>
              <div
                v-else
                class="flex-1 grow overflow-hidden rounded-lg border border-solid border-(--detail-border)"
              >
                <PreviewTable
                  v-for="(preview, index) in previewData"
                  :key="index"
                  :report-type="report.reportType"
                  :data="preview"
                  class="sticky-header"
                />
              </div>
            </template>
            <FlotoNoData v-else class="flex-1" />
          </template>
        </FlotoContentLoader>
      </div>
    </ReportDetailV2>
    <FlotoLoadError
      v-if="error"
      class="flex-1"
      :authorization-error="error.response && error.response.status === 403"
    />
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import Moment from 'moment'
import FindIndex from 'lodash/findIndex'
import { isCxoTechnician } from '@utils/auth'
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@state/modulesStore'
import { usePreferenceComputed } from '@/state/preference'
import { useInitConditionGroup } from '@/composables/useInitConditionGroup'
import { usePanelTabInfo } from '@/composables/usePanelTabInfo'
import { getDateRangeFromOption } from '@/modules/dashboard/helpers/data-filters.js'
import { getEncryptedPassword } from '@utils/password'
import { attachmentFileGenerationApi } from '@data/attachment'
import buildChartSeries from '@/components/chart/chart-series-builder'
import { WidgetTypeConstants } from '@/components/chart/helper'
import ChartOptions from '@/components/chart/options/chart-options.vue'
import Chart from '@/components/chart/chart.vue'
import {
  getReportApi,
  exportReportApi,
  getReportPreviewApi,
  deleteReportApi,
  getAvailableColumnsApi,
  getAvailableQualificationsApi,
} from '../reports-api'
import DetailFieldCard from '@/components/detail-card/detail-field-card.vue'
import PreviewTable from './preview-table.vue'
import ReportInfo from './report-info.vue'
import ExportButton from './export-button.vue'
import ReportDetailV2 from './detail/detail-v2.vue'
import ChartTypeSwitcher from './detail/chart-type-switcher.vue'
import ScheduleBtn from './detail/schedule-btn.vue'
import ActionMenu from './detail/action-menu.vue'

defineOptions({ name: 'ReportDetail', inheritAttrs: false })

const props = defineProps({
  /** The reported-on module (request, asset_hardware, …) — the reports API is keyed by it. */
  moduleName: { type: String, required: true },
  resourceId: { type: [String, Number], required: true },
  useTransition: { type: Boolean, default: false },
  backLink: { type: Object, default: undefined },
  // false inside the split panel (DetailPane), whose tab strip already closes it.
  isPage: { type: Boolean, default: true },
})

const emit = defineEmits(['delete'])

const { t, tc } = useI18n()
const router = useRouter()
const modulesStore = useModulesStore()
const initConditionGroup = useInitConditionGroup()
const { attachmentPassword } = usePreferenceComputed()

const report = ref({})
const allColumns = ref({})
const allCoRelatedColumns = ref({})
const qualificationOptions = ref({})
const loading = ref(true)
const error = ref(null)
const previewLoading = ref(false)
const hasPreview = ref(false)
const noData = ref(false)
const rawChart = ref(null)
const previewData = ref([])
const chartTypeOverride = ref(null)

// { timeType, startDate, endDate } — the shape FlotoTimeRangePicker reads and emits.
const dateRange = ref(presetRange('today'))

usePanelTabInfo(() => props.moduleName, report)

const canManage = computed(() => !isCxoTechnician())

const defaultBackLink = computed(() => modulesStore.getModuleRoute('reports', ''))

// View-only: the switcher never writes back to report.chart.visulizationType.
const chartType = computed({
  get: () => chartTypeOverride.value || report.value.chart?.visulizationType,
  set: (v) => (chartTypeOverride.value = v),
})

const vertical = computed(() => chartType.value === WidgetTypeConstants.VERTICAL_BAR)

// The prototype's 343px chart card leaves 270px for plot, axis and one legend row.
const CHART_HEIGHT = 270

// One legend entry per series, so it can run to dozens; capped and paged instead.
const CHART_LEGEND_OPTIONS = {
  maxHeight: 84,
  navigation: { activeColor: 'var(--primary)' },
}

// Extra legend rows get their own room rather than taking it from the plot.
const chartHeight = computed(() => {
  const extraSeries = Math.max(0, (chartData.value?.series?.length || 0) - 8)
  return CHART_HEIGHT + Math.min(extraSeries, 24) * 3
})

// Mirrors chart-details.vue's selectedYAxisColumn, co-related support data included.
const selectedYAxisColumn = computed(() => {
  const r = report.value
  const supportData =
    (r.coRelatedAssetTypeId || r.coRelatedPatchType || r.coRelatedVulnType
      ? allCoRelatedColumns.value.chart
      : allColumns.value.chart) || []
  const yAxisColumn = r.chart?.yAxisColumn
  return supportData.find((x) => x.selectableColumn && yAxisColumn === x.key) || {}
})

// chart-details.vue refuses a pie for a value-selected column; the switcher must too.
const excludedChartTypes = computed(() =>
  selectedYAxisColumn.value.hasValueSelection ? [WidgetTypeConstants.PIE] : []
)

const showChart = computed(() => Boolean(report.value.chart && report.value.chart.enabled))

const isSummary = computed(() => report.value.reportType === 'summary')

const chartData = computed(() => {
  if (!rawChart.value || rawChart.value.noData) return null
  return buildChartSeries(rawChart.value, chartType.value)
})

const isDateFilterSupported = computed(() => {
  if (report.value.reportType === 'query' && !report.value.dateFilterSupported) return false
  if (report.value.reportType !== 'query' && report.value.dateFilter === 'noDate') return false
  return true
})

// The page always sent preset windows ending "now"; the shared picker ends them at
// end of day, so presets are re-resolved to keep the request unchanged.
function presetRange(timeType) {
  return { timeType, ...getDateRangeFromOption(timeType, true) }
}

function handleRangeChange(range) {
  dateRange.value = range.timeType === 'custom' ? range : presetRange(range.timeType)
  getReportPreview()
}

const requestRange = computed(() =>
  isDateFilterSupported.value
    ? { startDate: dateRange.value.startDate, endDate: dateRange.value.endDate }
    : { startDate: 0, endDate: 0 }
)

const exportModes = computed(() => [
  { key: 'download', text: t('download'), submitText: t('download') },
  {
    key: 'email',
    text: t('email'),
    submitText: t('send'),
    takeEmails: true,
    takeAttachment: true,
  },
])

function getReport() {
  loading.value = true
  error.value = null
  report.value = {}
  hasPreview.value = false
  chartTypeOverride.value = null
  // Awaited: it also fills the technician store, which the owner avatar needs on a
  // cold panel load. Cached, and a failure must not block the report.
  const metadataReady = Promise.resolve(initConditionGroup(props.moduleName, false)).catch(() => {})

  return Promise.all([metadataReady, getReportApi(props.moduleName, props.resourceId)])
    .then(([, data]) => {
      const typeParams = {
        assetType: data.assetTypeId,
        ciType: data.ciTypeId,
        patchType: data.patchType,
        agentType: data.agentType,
        vulnType: data.vulnType,
        remoteDeploymentType: data.remoteDeploymentType,
        serviceCatalogId: data.serviceCatalogId,
      }
      const promiseList = [
        getAvailableColumnsApi(data.moduleName, typeParams),
        getAvailableQualificationsApi(data.moduleName, typeParams),
      ]
      if (data.coRelatedAssetTypeId || data.coRelatedPatchType || data.coRelatedVulnType) {
        promiseList.push(
          getAvailableColumnsApi(data.moduleName, {
            assetType: data.coRelatedAssetTypeId,
            patchType: data.coRelatedPatchType,
            vulnType: data.coRelatedVulnType,
            serviceCatalogId: data.serviceCatalogId,
            coRelatedColumns: true,
          })
        )
      }
      return Promise.all(promiseList).then(([columns, qualifications, coRelatedColumns]) => {
        allColumns.value = Object.freeze(columns)
        allCoRelatedColumns.value = Object.freeze(coRelatedColumns)
        qualificationOptions.value = Object.freeze(qualifications)
        report.value = Object.freeze(withResolvedSummaryColumns(data))
        loading.value = false
        // No Preview button: the result loads with the report, as in the prototype.
        getReportPreview()
      })
    })
    .catch((e) => {
      error.value = e
      loading.value = false
      // A panel has no page to replace, so only the full page redirects.
      if (props.isPage) router.replace({ name: '404' })
    })
}

// Saved summary columns carry only keys; the config drawer needs availableColumns.
function withResolvedSummaryColumns(data) {
  if (data.reportType !== 'summary') return { ...data }
  const selectedColumns = data.columns.map((c) => c.key)
  const allCols = data.coRelatedAssetTypeId ? allCoRelatedColumns.value : allColumns.value
  const editingColumns = allCols.summary.filter((ac) => selectedColumns.indexOf(ac.key) >= 0)
  return {
    ...data,
    columns: data.columns.map((dc) => {
      const index = FindIndex(editingColumns, { key: dc.key })
      if (index !== -1) {
        return { ...dc, availableColumns: editingColumns[index].availableColumns }
      }
      return dc
    }),
  }
}

function getReportPreview() {
  if (!report.value.id) return
  previewLoading.value = true
  return getReportPreviewApi(
    props.moduleName,
    report.value.id,
    report.value.reportType,
    requestRange.value
  )
    .then((data) => {
      noData.value = !data.chart || data.chart.noData
      rawChart.value = data.chart || null
      previewData.value = Object.freeze(data.report)
    })
    .catch(() => {
      // Already toasted by the api layer; land on the empty state, not a blank body.
      noData.value = true
      rawChart.value = null
      previewData.value = []
    })
    .finally(() => {
      hasPreview.value = true
      previewLoading.value = false
    })
}

function getAvailableAttachmentPassword(data) {
  const availableAttachmentPassword = data.protectedPassword
    ? getEncryptedPassword(data.protectedPassword)
    : getEncryptedPassword(attachmentPassword.value)
  return data.enabled ? availableAttachmentPassword : ''
}

function handleExportSubmit(data, ext, mode) {
  if (mode === 'email') return handleExportReport(data)
  return handleDownloadReport(data, ext)
}

function handleExportReport(data) {
  return exportReportApi(report.value.id, {
    ...data,
    ...requestRange.value,
    protectedPassword: getAvailableAttachmentPassword(data),
  })
}

function handleDownloadReport(data, ext) {
  const { startDate, endDate } = requestRange.value
  const password = btoa(getAvailableAttachmentPassword(data))
  const url = `analytics/report/download/${report.value.moduleName}/${report.value.id}?exporttype=${data.exportFormat}&startDate=${startDate}&endDate=${endDate}&attachmentPassword=${password}`
  return attachmentFileGenerationApi(
    url,
    `${report.value.name}_${Moment().format('D-M-YYYY_H-m-s_a')}.${ext}`,
    true
  )
}

// Popping restores the list's scroll/search/filter; only pop when the previous
// entry really is the list, or detail <-> report-history ping-pongs.
function goBack() {
  const backPath = router.options?.history?.state?.back
  if (backPath && router.resolve(backPath).name === 'reports') {
    router.back()
    return
  }
  router.push({ name: 'reports', state: { selectedModule: report.value.moduleName } })
}

// Params are explicit: in the panel the current route is the list, with none to
// inherit. The page replaces so Back from edit skips the report it just left.
function goToEdit() {
  const to = {
    name: 'reports.edit',
    params: { moduleName: report.value.moduleName, id: report.value.id },
    state: { id: report.value.id, selectedModule: report.value.moduleName },
  }
  return props.isPage ? router.replace(to) : router.push(to)
}

function handleDeleteReport() {
  return deleteReportApi(report.value.moduleName, report.value.id).then(() => emit('delete'))
}

watch(() => [props.moduleName, props.resourceId], getReport, { immediate: true })
</script>
