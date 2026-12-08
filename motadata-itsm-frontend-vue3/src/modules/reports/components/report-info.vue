<template>
  <FlotoDrawer width="65%">
    <template #trigger="{ open, close }">
      <slot name="trigger" v-bind="{ open, close }">
        <MButton shape="circle" variant="transparent" :shadow="false" @click="open">
          <MIcon name="info-circle" size="md" />
        </MButton>
      </slot>
    </template>
    <template #title>
      {{ reportData.name }}
    </template>
    <FlotoContentLoader :loading="loading">
      <template v-if="!loading">
        <MCollapse
          :default-active-key="['columns', 'filters', 'chart', 'sorting']"
          :bordered="false"
          class="flex-1 size-large collapse-menu"
          :accordion="false"
        >
          <MCollapsePanel key="filters">
            <template #header>
              <small class="mb-0 font-500">{{ __t('filters') }}</small>
            </template>
            <Filters
              v-model="reportData"
              :disabled="true"
              :available-columns="availableColumns"
              :available-date-filters="availableDateFilters"
              :available-qualifications="qualificationOptions[reportData.reportType] || []"
            />
          </MCollapsePanel>
          <MCollapsePanel
            v-if="
              reportData.reportType !== 'summary' &&
              reportData.reportType !== 'plugin' &&
              reportData.chart?.enabled
            "
            key="chart"
          >
            <template #header>
              <small class="mb-0 font-500">{{ __t('chart') }}</small>
            </template>
            <MRow>
              <MCol :size="12">
                <FlotoFormItem>
                  <MCheckbox v-model:checked="reportData.chart.enabled" disabled>
                    {{ tc('include_chart') }}
                  </MCheckbox>
                </FlotoFormItem>
              </MCol>
            </MRow>
            <ChartDetails
              v-if="reportData.chart.enabled"
              v-model="reportData.chart"
              :date-filter="reportData.dateFilter"
              :disabled="true"
              :reset-form="resetForm"
              :support-data="allColumns.chart"
              :module-name="reportData.moduleName"
            />
          </MCollapsePanel>
          <MCollapsePanel v-if="reportData.reportType !== 'plugin'" key="columns">
            <template #header>
              <small class="mb-0 font-500">{{ tc('column', 2) }}</small>
            </template>
            <ColumnSelection
              :model-value="reportData.columns"
              :report-type="reportData.reportType"
              :disabled="true"
              :available-columns="columnSelectionAvailableColumns"
            />
          </MCollapsePanel>
          <MCollapsePanel
            v-if="reportData.sortOrder && reportData.reportType !== 'plugin'"
            key="sorting"
          >
            <template #header>
              <small class="mb-0 font-500">{{ __t('sorting') }}</small>
            </template>
            <Sorting
              :model-value="reportData"
              :disabled="true"
              :available-columns="columnSelectionAvailableColumns"
            />
          </MCollapsePanel>
        </MCollapse>
      </template>
    </FlotoContentLoader>
    <template #actions="{ hide }">
      <MButton variant="default" @click="hide">{{ t('close') }}</MButton>
    </template>
  </FlotoDrawer>
</template>

<script setup>
import { ref, computed, watch, onMounted, provide } from 'vue'
import Uniq from 'lodash/uniq'
import { useI18n } from '@/composables/useI18n'
import { getReportColumnValuesApi } from '../reports-api'
import Sorting from './form-components/sorting.vue'
import Filters from './form-components/filters.vue'
import ColumnSelection from './form-components/column-selection.vue'
import ChartDetails from './form-components/chart-details.vue'
import constants from '@constants'

defineOptions({ name: 'ReportInfo' })

const { t, tc, __t } = useI18n()

const props = defineProps({
  report: { type: Object, required: true },
  allColumns: { type: Object, required: true },
  allCoRelatedColumns: { type: Object, default: () => ({}) },
  qualificationOptions: { type: Object, required: true },
})

const loading = ref(true)
const columnValues = ref({})
const reportData = ref(props.report)

// Provide reportContext exactly like Vue 2 version
const reportContext = {}
Object.defineProperty(reportContext, 'columnValues', {
  enumerable: true,
  get: () => {
    return columnValues.value
  },
})
Object.defineProperty(reportContext, 'collapsibleColumnSelection', {
  enumerable: true,
  get: () => {
    return (
      [constants.ASSET, constants.SERVICE_CATALOG].indexOf(reportData.value.moduleName) >= 0 &&
      reportData.value.reportType === 'tabular'
    )
  },
})

provide('reportContext', reportContext)

const availableColumns = computed(() => props.allColumns[reportData.value.reportType] || [])
const availableCoRelatedColumns = computed(() => {
  if (
    reportData.value.coRelatedAssetTypeId ||
    reportData.value.coRelatedPatchType ||
    reportData.value.coRelatedVulnType
  ) {
    return props.allCoRelatedColumns[reportData.value.reportType] || []
  }
  return []
})
const columnSelectionAvailableColumns = computed(() => {
  if (
    reportData.value.coRelatedAssetTypeId ||
    reportData.value.coRelatedPatchType ||
    reportData.value.coRelatedVulnType
  ) {
    return availableCoRelatedColumns.value
  }
  return availableColumns.value
})
const availableDateFilters = computed(() => props.allColumns.dateFilters || [])

watch(
  () => props.report,
  (newValue) => {
    reportData.value = newValue
    if (newValue?.columns?.length) {
      adjustColumnDisplayName()
      syncColumnValues()
    }
    // Plugin reports have no columns; the loader only waits for the report itself.
    loading.value = !newValue?.id
  },
  { immediate: true }
)

function resetForm() {}

function getSelectionValuesForColumns() {
  const currentAvailableValueKeys = Object.keys(columnValues.value)
  const neededValueKeys = Uniq(
    (reportData.value.columns || [])
      .filter((c) => {
        return (columnSelectionAvailableColumns.value.find((x) => x.key === c.key) || {})
          .hasValueSelection
      })
      .map((x) => x.key)
  )
  const shouldRefreshValues =
    neededValueKeys.filter((c) => currentAvailableValueKeys.indexOf(c) === -1).length !== 0
  if (shouldRefreshValues) {
    if (neededValueKeys.length) {
      getReportColumnValuesApi(reportData.value.moduleName, neededValueKeys, {
        assetType: reportData.value.assetTypeId,
        patchType: reportData.value.patchType,
        agentType: reportData.value.agentType,
        remoteDeploymentType: reportData.value.remoteDeploymentType,
        vulnType: reportData.value.vulnType,
      }).then((data) => {
        columnValues.value = data
      })
    }
  }
}

function adjustColumnDisplayName() {
  reportData.value = {
    ...reportData.value,
    columns: (reportData.value.columns || []).map((c) => {
      const supportedColumn = columnSelectionAvailableColumns.value.find((x) => x.key === c.key)
      return { ...supportedColumn, ...c }
    }),
  }
}

function syncColumnValues() {
  // Call getSelectionValuesForColumns for all report types that need column values
  getSelectionValuesForColumns()
  if (reportData.value.reportType === 'matrix') {
    resetSortColumnValueIfNeeded()
  }
}

function resetSortColumnValueIfNeeded() {
  if (reportData.value.sortByColumn) {
    const c = (reportData.value.columns || []).find((c) => c.key === reportData.value.sortByColumn)
    if (!c) {
      reportData.value = {
        ...reportData.value,
        sortByColumn: undefined,
        sortByColumnValue: undefined,
        sortOrder: undefined,
        topCount: undefined,
      }
    } else {
      const availableValues = c.values || []
      if (
        reportData.value.sortByColumnValue &&
        availableValues.length &&
        availableValues.indexOf(reportData.value.sortByColumnValue) === -1
      ) {
        reportData.value = {
          ...reportData.value,
          sortByColumnValue: undefined,
        }
      }
    }
  }
}

onMounted(() => {
  if (reportData.value.reportType === 'matrix') {
    getSelectionValuesForColumns()
  }
})
</script>
