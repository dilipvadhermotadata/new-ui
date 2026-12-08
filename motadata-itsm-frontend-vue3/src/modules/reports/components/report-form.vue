<template>
  <FlotoFixedView>
    <MRow>
      <MCol auto-size :xxl="9" :xl="12">
        <FlotoPageHeader
          :back-link="{ name: 'reports', state: { selectedModule: report.moduleName } }"
          :title="`${
            report.id ? `${__t('edit_report')} : ${report.name}` : `${__t('create_report')}`
          }`"
          use-divider
        >
          <template #after-title>
            <div class="inline-flex justify-end">
              <MButton
                id="create-update-btn"
                :loading="processing"
                type="submit"
                @click="submitForm"
              >
                {{ t(report.id ? 'update' : 'create') }}
              </MButton>
              <FlotoLink
                id="cancel-btn"
                :to="{ name: 'reports', state: { selectedModule: report.moduleName } }"
                variant="default"
                as-button
              >
                {{ t('cancel') }}
              </FlotoLink>
            </div>
          </template>
        </FlotoPageHeader>
      </MCol>
    </MRow>
    <FlotoScrollView v-floto-popup-scroll>
      <FlotoContentLoader :loading="loading" skeleton="form">
        <MRow v-if="!loading" class="px-4" :gutter="0">
          <MCol auto-size :xxl="9" :xl="12">
            <FlotoForm ref="formRef" :key="reportFormKey" @submit="handleSubmit">
              <MCollapse
                :default-active-key="['basic-details', 'columns', 'chart', 'filters']"
                :bordered="false"
                class="flex-1 size-large collapse-menu"
                :accordion="false"
              >
                <MCollapsePanel key="basic-details">
                  <template #header>
                    <small class="mb-0 font-500">
                      {{ __t('basic_details') }}
                    </small>
                  </template>
                  <MRow>
                    <MCol>
                      <BasicDetails
                        v-model="report"
                        :disabled="disabled && !reportCloneId"
                        :report-clone-id="reportCloneId"
                      />
                    </MCol>
                  </MRow>
                </MCollapsePanel>
                <template v-if="report.reportType !== 'query'">
                  <MCollapsePanel key="filters">
                    <template #header>
                      <small class="mb-0 font-500">
                        {{ __t('filters') }}
                      </small>
                    </template>
                    <Filters
                      v-model="report"
                      :disabled="disabled && !reportCloneId"
                      :available-columns="availableColumns"
                      :available-date-filters="availableDateFilters"
                      :available-qualifications="availableQualifications"
                    />
                  </MCollapsePanel>
                  <MCollapsePanel
                    v-if="
                      report.reportType !== 'summary' &&
                      report.reportType !== 'plugin' &&
                      availableModulesChart.indexOf(report.moduleName) >= 0
                    "
                    key="chart"
                  >
                    <template #header>
                      <small class="mb-0 font-500">
                        {{ __t('chart') }}
                      </small>
                    </template>
                    <MRow>
                      <MCol :size="12">
                        <FlotoFormItem id="include-chart-checkbox">
                          <MCheckbox
                            v-model:checked="report.chart.enabled"
                            :disabled="disabled && !reportCloneId"
                          >
                            {{ __t('include_chart') }}
                          </MCheckbox>
                        </FlotoFormItem>
                      </MCol>
                    </MRow>
                    <ChartDetails
                      v-if="report.chart.enabled"
                      v-model="report.chart"
                      :details="report"
                      :date-filter="report.dateFilter"
                      :disabled="disabled && !reportCloneId"
                      :reset-form="resetChartData"
                      :support-data="allColumns.chart || []"
                      :co-related-support-data="allCoRelatedColumns.chart || []"
                      :module-name="report.moduleName"
                    />
                  </MCollapsePanel>
                  <MCollapsePanel v-if="report.reportType !== 'plugin'" key="columns">
                    <template #header>
                      <small class="mb-0 font-500">
                        {{ tc('column', 2) }}
                      </small>
                    </template>
                    <FlotoFormItem
                      :rules="columnSelectionValidation"
                      v-model="report.columns"
                      :validation-label="tc('column')"
                    >
                      <ColumnSelection
                        v-model="report.columns"
                        :report-type="report.reportType"
                        :disabled="disabled && !reportCloneId"
                        :available-columns="columnSelectionAvailableColumns"
                        :black-listed-columns="report.groupBy ? [report.groupBy] : []"
                      />
                    </FlotoFormItem>
                  </MCollapsePanel>
                  <MCollapsePanel
                    v-if="showSortingSection && report.reportType !== 'plugin'"
                    key="sorting"
                  >
                    <template #header>
                      <small class="mb-0 font-500">
                        {{ __t('sorting') }}
                      </small>
                    </template>
                    <FlotoFormItem>
                      <Sorting
                        v-model="report"
                        :disabled="disabled && !reportCloneId"
                        :available-columns="columnSelectionAvailableColumns"
                      />
                    </FlotoFormItem>
                  </MCollapsePanel>
                </template>
              </MCollapse>
              <template #submit>
                <span />
              </template>
            </FlotoForm>
          </MCol>
        </MRow>
      </FlotoContentLoader>
    </FlotoScrollView>
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed, provide, watch, onMounted, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Merge from 'lodash/merge'
import Uniq from 'lodash/uniq'
import {
  getAvailableColumnsApi,
  getAvailableQualificationsApi,
  getReportColumnValuesApi,
} from '../reports-api'
import BasicDetails from './form-components/basic-details.vue'
import ColumnSelection from './form-components/column-selection.vue'
import Filters from './form-components/filters.vue'
import Sorting from './form-components/sorting.vue'
import ChartDetails from './form-components/chart-details.vue'
import constants from '@constants'

defineOptions({ name: 'ReportForm' })

const { t, tc, __t } = useI18n()

const props = defineProps({
  defaultValue: { type: Object, default: undefined },
  processing: { type: Boolean, default: false },
  reportCloneId: { type: Number, default: undefined },
})

const emit = defineEmits(['submit'])

const formRef = ref(null)
const loading = ref(true)
const columnValues = ref({})
const report = ref({ ...(props.defaultValue || {}) })
const allColumns = ref({})
const allCoRelatedColumns = ref({})
const allQualifications = ref({})
const reportFormKey = ref(1)

const availableModulesChart = [
  constants.REQUEST,
  constants.SERVICE_CATALOG,
  constants.PROBLEM,
  constants.CHANGE,
  constants.RELEASE,
  constants.ASSET,
  constants.ASSET_HARDWARE,
  constants.ASSET_SOFTWARE,
  constants.ASSET_NON_IT,
  constants.ASSET_CONSUMABLE,
  constants.CMDB,
  constants.PATCH,
  constants.PROJECT,
  constants.VULN,
]

const defaultData = {
  reportType: 'tabular',
  reportAccessLevel: 'private',
  qualifications: {
    groups: [],
    operators: [],
  },
  columns: [],
  chart: {
    enabled: false,
    topType: 'none',
    visulizationType: 'line',
  },
  coRelatedModuleName: null,
  coRelatedQualifications: {
    groups: [],
    operators: [],
  },
}

const disabled = computed(() => {
  return report.value.canEdit === false
})

const showSortingSection = computed(() => {
  if (report.value.reportType === 'matrix') {
    if (report.value.canEdit === false && !report.value.sortOrder) {
      return false
    }
    const keys = report.value.columns.map((c) => c.key)
    return columnSelectionAvailableColumns.value.filter(
      (c) => keys.indexOf(c.key) >= 0 && c.sorting
    ).length
  }
  return false
})

const availableDateFilters = computed(() => {
  return allColumns.value.dateFilters || []
})

const availableColumns = computed(() => {
  return allColumns.value[report.value.reportType] || []
})

const availableCoRelatedColumns = computed(() => {
  if (
    report.value.coRelatedAssetTypeId ||
    report.value.coRelatedPatchType ||
    report.value.coRelatedVulnType
  ) {
    return allCoRelatedColumns.value[report.value.reportType] || []
  }
  return []
})

// const collapsibleColumnSelection = computed(() => {
//   return (
//     [
//       constants.ASSET_HARDWARE,
//       constants.ASSET_SOFTWARE,
//       constants.ASSET_NON_IT,
//       constants.ASSET_CONSUMABLE,
//       constants.CMDB,
//       constants.SERVICE_CATALOG,
//     ].indexOf(report.value.moduleName) >= 0 &&
//     report.value.reportType === 'tabular'
//   )
// })

const availableQualifications = computed(() => {
  return allQualifications.value[report.value.reportType] || []
})

const columnSelectionAvailableColumns = computed(() => {
  if (
    report.value.coRelatedAssetTypeId ||
    report.value.coRelatedPatchType ||
    report.value.coRelatedVulnType
  ) {
    return availableCoRelatedColumns.value
  }
  return availableColumns.value.filter((c) => c.selectableColumn)
})

const columnSelectionValidation = computed(() => {
  let rules = { required: true }
  if (report.value.reportType === 'tabular') {
    rules = {
      required: true,
      // array_max_length: 25,
    }
  } else if (report.value.reportType === 'matrix') {
    rules = {
      required: true,
      array_max_length: 5,
    }
  }
  return rules
})

// Provide context for child components
const reportContext = {}
Object.defineProperty(reportContext, 'columnValues', {
  enumerable: true,
  get() {
    return columnValues.value
  },
})
Object.defineProperty(reportContext, 'collapsibleColumnSelection', {
  enumerable: true,
  get() {
    return (
      [
        constants.ASSET_HARDWARE,
        constants.ASSET_SOFTWARE,
        constants.ASSET_NON_IT,
        constants.ASSET_CONSUMABLE,
        constants.CMDB,
        constants.SERVICE_CATALOG,
      ].indexOf(report.value.moduleName) >= 0 && report.value.reportType === 'tabular'
    )
  },
})

provide('reportContext', reportContext)

// Watchers - following Vue 2 structure
watch(
  () => report.value.moduleName,
  (newValue, prevValue) => {
    changeModule(newValue, prevValue)
  },
  { immediate: true }
)

watch(
  () => report.value.reportType,
  (newValue, prevValue) => {
    changeReportType(newValue, prevValue)
  }
)

watch(
  () => report.value.columns,
  () => {
    syncColumnValues()
  },
  { immediate: true }
)

watch(
  () => report.value.groupBy,
  () => {
    adjustColumnsForGroupBy()
  }
)

watch(
  () => report.value.assetTypeId,
  (newValue, prevValue) => {
    changeAssetType(newValue, prevValue)
  },
  { immediate: true }
)

watch(
  () => report.value.ciTypeId,
  (newValue, prevValue) => {
    changeCiType(newValue, prevValue)
  },
  { immediate: true }
)

watch(
  () => report.value.coRelatedModuleName,
  (newValue, prevValue) => {
    changeCoRelatedModuleName(newValue, prevValue)
  }
)

watch(
  () => report.value.coRelatedAssetTypeId,
  (newValue, prevValue) => {
    changeCoRelatedAssetType(newValue, prevValue)
  },
  { immediate: true }
)

watch(
  () => report.value.patchType,
  (newValue, prevValue) => {
    changePatchType(newValue, prevValue)
  },
  { immediate: true }
)

watch(
  () => report.value.agentType,
  (newValue, prevValue) => {
    changeAgentType(newValue, prevValue)
  },
  { immediate: true }
)

watch(
  () => report.value.vulnType,
  (newValue, prevValue) => {
    changeVulnType(newValue, prevValue)
  },
  { immediate: true }
)

watch(
  () => report.value.definedPropertyType,
  (newValue, prevValue) => {
    changeDefinedPropertyType(newValue, prevValue)
  },
  { immediate: true }
)

watch(
  () => report.value.coRelatedPatchType,
  (newValue, prevValue) => {
    changeCoRelatedPatchType(newValue, prevValue)
  },
  { immediate: true }
)

watch(
  () => report.value.coRelatedVulnType,
  (newValue, prevValue) => {
    changeCoRelatedVulnType(newValue, prevValue)
  },
  { immediate: true }
)

watch(
  () => report.value.remoteDeploymentType,
  (newValue, prevValue) => {
    changeRemoteDeploymentType(newValue, prevValue)
  },
  { immediate: true }
)

watch(
  () => report.value.serviceCatalogId,
  () => {
    changeServiceCatalog()
  }
)

watch(
  () => report.value.dateFilter,
  () => {
    changeDateFilter()
  }
)

watch(
  () => report.value.sortByColumn,
  () => {
    changeSortByColumn()
  }
)

onMounted(() => {
  // Initial data loading is handled by the moduleName watcher
})

// Methods - following Vue 2 structure
function adjustColumnsForGroupBy() {
  // remove column having same key as group by column
  report.value = {
    ...report.value,
    columns: report.value.columns.filter((c) => c.key !== report.value.groupBy),
  }
}

function adjustColumnDisplayName() {
  // adjust column display name and etc. when support data is arrived.
  report.value.columns = report.value.columns.map((c) => {
    const supportedColumn = columnSelectionAvailableColumns.value.find((x) => x.key === c.key)
    return { ...supportedColumn, ...c }
  })
}

function syncColumnValues() {
  if (report.value.reportType === 'matrix') {
    getSelectionValuesForColumns()
    resetSortColumnValueIfNeeded()
  }
}

function resetSortColumnValueIfNeeded() {
  if (report.value.sortByColumn) {
    // reset sorting values if the columns are changed.
    const c = report.value.columns.find((c) => c.key === report.value.sortByColumn)
    if (!c) {
      report.value.sortByColumn = undefined
      report.value.sortByColumnValue = undefined
      report.value.sortOrder = undefined
      report.value.topCount = undefined
    } else {
      const availableValues = c.values || []
      if (
        report.value.sortByColumnValue &&
        availableValues.length &&
        availableValues.indexOf(report.value.sortByColumnValue) === -1
      ) {
        report.value.sortByColumnValue = undefined
      }
    }
  }
}

function getSelectionValuesForColumns() {
  const currentAvailableValueKeys = Object.keys(columnValues.value)
  const neededValueKeys = Uniq(
    report.value.columns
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
      getReportColumnValuesApi(report.value.moduleName, neededValueKeys, {
        assetType: report.value.assetTypeId,
        patchType: report.value.patchType,
        agentType: report.value.agentType,
        remoteDeploymentType: report.value.remoteDeploymentType,
        vulnType: report.value.vulnType,
      }).then((data) => {
        columnValues.value = data
      })
    }
  }
}

function changeReportType() {
  report.value = {
    ...report.value,
    columns: [],
    sortOrder: undefined,
    sortByColumn: undefined,
    sortByColumnValue: undefined,
    topCount: undefined,
    groupBy: undefined,
    groupSelectedValues: [],
    // remove corelation details
    coRelatedAssetTypeId: undefined,
    coRelatedPatchType: undefined,
    coRelatedVulnType: undefined,
    coRelatedModuleName: undefined,
    coRelatedQualifications: {
      groups: [],
      operators: [],
    },
    chart:
      report.value.reportType !== 'summary' &&
      report.value.reportType !== 'plugin' &&
      availableModulesChart.indexOf(report.value.moduleName) >= 0
        ? report.value.chart
        : {},
  }
}

function changeDateFilter() {
  report.value = {
    ...report.value,
    groupBy: undefined,
    groupSelectedValues: [],
  }
}

function changeModule(newValue, prevValue) {
  if (!report.value.id && !props.reportCloneId) {
    report.value = {
      ...Merge(report.value, defaultData),
      assetTypeId: null,
      coRelatedAssetTypeId: null,
      remoteDeploymentType: null,
      patchType: null,
      agentType: null,
      vulnType: null,
      coRelatedPatchType: null,
      coRelatedVulnType: null,
      groupSelectedValues: [],
      ...(newValue === constants.VULN ? { vulnType: 'cve_view' } : {}),
      ...(newValue === constants.PATCH ? { patchType: 'patch' } : {}),
      ...(newValue === constants.AGENT ? { agentType: 'agent' } : {}),
      ...(newValue === constants.REMOTE_DEPLOYMENT
        ? { remoteDeploymentType: 'packages_remote_deployment' }
        : {}),
      chart: {
        enabled: false,
        topType: 'none',
        visulizationType: 'line',
      },
      columns: [],
    }
  }
  getSupportData()
}

function changeAssetType(newValue, prevValue) {
  nextTick(() => {
    if (
      newValue !== prevValue &&
      [
        constants.ASSET_HARDWARE,
        constants.ASSET_SOFTWARE,
        constants.ASSET_NON_IT,
        constants.ASSET_CONSUMABLE,
        constants.ASSET,
      ].indexOf(report.value.moduleName) >= 0
    ) {
      if (!report.value.id && !props.reportCloneId) {
        report.value = {
          ...Merge(report.value, defaultData),
          coRelatedAssetTypeId: null,
          coRelatedPatchType: null,
          coRelatedVulnType: null,
          groupBy: undefined,
          groupSelectedValues: [],
        }
      }
    }
    if (newValue) {
      getSupportData()
    }
  })
}

function changeDefinedPropertyType(newValue, prevValue) {
  nextTick(() => {
    if (!newValue && report.value.moduleName === constants.AGENT) {
      report.value.definedPropertyType = 'discovery_agent'
    }
    if (newValue) {
      getSupportData(true)
    }
  })
}

function changeCiType(newValue, prevValue) {
  nextTick(() => {
    if (newValue !== prevValue && [constants.CMDB].indexOf(report.value.moduleName) >= 0) {
      if (!report.value.id && !props.reportCloneId) {
        report.value = {
          ...Merge(report.value, defaultData),
          coRelatedAssetTypeId: null,
          coRelatedPatchType: null,
          coRelatedVulnType: null,
          groupBy: undefined,
          groupSelectedValues: [],
        }
      }
    }
    if (newValue) {
      getSupportData()
    }
  })
}

function changeCoRelatedModuleName(newValue, prevValue) {
  if (prevValue && !newValue) {
    report.value = {
      ...report.value,
      coRelatedAssetTypeId: null,
      coRelatedPatchType: null,
      coRelatedVulnType: null,
    }
  }
}

function changeCoRelatedAssetType(newValue, prevValue) {
  nextTick(() => {
    if (!report.value.id && !props.reportCloneId) {
      report.value = {
        ...report.value,
        columns: [],
        sortOrder: undefined,
        sortByColumn: undefined,
        sortByColumnValue: undefined,
        topCount: undefined,
        // co-relation report fields
        coRelatedQualifications: {
          groups: [],
          operators: [],
        },
      }
    }
    if (newValue) {
      getSupportData(true)
    }
  })
}

function changePatchType(newValue, prevValue) {
  nextTick(() => {
    if (newValue !== prevValue && report.value.moduleName === constants.PATCH) {
      if (!report.value.id && !props.reportCloneId) {
        report.value = {
          ...Merge(report.value, defaultData),
          coRelatedAssetTypeId: null,
          coRelatedPatchType: null,
          coRelatedVulnType: null,
          groupBy: undefined,
          groupSelectedValues: [],
        }
      }
    }
    if (newValue) {
      getSupportData()
    }
  })
}

function changeAgentType(newValue, prevValue) {
  nextTick(() => {
    if (newValue !== prevValue && report.value.moduleName === constants.AGENT) {
      if (!report.value.id && !props.reportCloneId) {
        report.value = {
          ...Merge(report.value, defaultData),
          definedPropertyType: null,
          groupBy: undefined,
          groupSelectedValues: [],
        }
      }
    }
    if (newValue) {
      getSupportData()
    }
  })
}

function changeVulnType(newValue, prevValue) {
  nextTick(() => {
    if (newValue !== prevValue && report.value.moduleName === constants.VULN) {
      if (!report.value.id && !props.reportCloneId) {
        report.value = {
          ...Merge(report.value, defaultData),
          coRelatedAssetTypeId: null,
          coRelatedPatchType: null,
          coRelatedVulnType: null,
          groupBy: undefined,
          groupSelectedValues: [],
        }
      }
    }
    if (newValue) {
      getSupportData()
    }
  })
}

function changeRemoteDeploymentType(newValue, prevValue) {
  nextTick(() => {
    if (newValue !== prevValue && report.value.moduleName === constants.REMOTE_DEPLOYMENT) {
      if (!report.value.id && !props.reportCloneId) {
        report.value = {
          ...Merge(report.value, defaultData),
          coRelatedAssetTypeId: null,
          coRelatedPatchType: null,
          coRelatedVulnType: null,
          groupBy: undefined,
          groupSelectedValues: [],
        }
      }
    }
    if (newValue) {
      getSupportData()
    }
  })
}

function changeCoRelatedPatchType(newValue, prevValue) {
  nextTick(() => {
    if (!report.value.id && !props.reportCloneId) {
      report.value = {
        ...report.value,
        columns: [],
        sortOrder: undefined,
        sortByColumn: undefined,
        sortByColumnValue: undefined,
        topCount: undefined,
        // co-relation report fields
        coRelatedQualifications: {
          groups: [],
          operators: [],
        },
      }
    }
    if (newValue) {
      getSupportData(true)
    }
  })
}

function changeCoRelatedVulnType(newValue, prevValue) {
  nextTick(() => {
    if (!report.value.id && !props.reportCloneId) {
      report.value = {
        ...report.value,
        columns: [],
        sortOrder: undefined,
        sortByColumn: undefined,
        sortByColumnValue: undefined,
        topCount: undefined,
        // co-relation report fields
        coRelatedQualifications: {
          groups: [],
          operators: [],
        },
      }
    }
    if (newValue) {
      getSupportData(true)
    }
  })
}

function changeServiceCatalog() {
  nextTick(() => {
    changeModule()
  })
}

function changeSortByColumn() {
  report.value = {
    ...report.value,
    sortByColumnValue: null,
  }
}

function getSupportData(isCoRelation = false) {
  // loading.value = true
  const promiseList = [
    getAvailableColumnsApi(report.value.moduleName, {
      assetType: report.value.assetTypeId,
      ciType: report.value.ciTypeId,
      patchType: report.value.patchType,
      agentType: report.value.agentType,
      vulnType: report.value.vulnType,
      ...(report.value.agentType === 'agent'
        ? { definedPropertyType: report.value.definedPropertyType }
        : {}),
      remoteDeploymentType: report.value.remoteDeploymentType,
      serviceCatalogId: report.value.serviceCatalogId,
    }),
    getAvailableQualificationsApi(report.value.moduleName, {
      assetType: report.value.assetTypeId,
      ciType: report.value.ciTypeId,
      patchType: report.value.patchType,
      agentType: report.value.agentType,
      vulnType: report.value.vulnType,
      ...(report.value.agentType === 'agent'
        ? { definedPropertyType: report.value.definedPropertyType }
        : {}),
      remoteDeploymentType: report.value.remoteDeploymentType,
      serviceCatalogId: report.value.serviceCatalogId,
    }),
  ]
  if (
    props.defaultValue?.coRelatedAssetTypeId ||
    props.defaultValue?.coRelatedPatchType ||
    props.defaultValue?.coRelatedVulnType ||
    isCoRelation
  ) {
    promiseList.push(
      getAvailableColumnsApi(report.value.moduleName, {
        assetType: props.defaultValue?.coRelatedAssetTypeId || report.value.coRelatedAssetTypeId,
        patchType: props.defaultValue?.coRelatedPatchType || report.value.coRelatedPatchType,
        vulnType: props.defaultValue?.coRelatedVulnType || report.value.coRelatedVulnType,
        serviceCatalogId: report.value.serviceCatalogId,
        coRelatedColumns: true,
      })
    )
  }
  Promise.all(promiseList).then(([columns, qualifications, coRelatedColumns]) => {
    const previousOptions = availableQualifications.value
    allColumns.value = columns
    allCoRelatedColumns.value = coRelatedColumns || {}
    allQualifications.value = qualifications || {}
    nextTick(() => {
      const reportData = { ...report.value }
      if (reportData.qualifications) {
        reportData.qualifications = resetInapplicableConditions(
          reportData.qualifications,
          previousOptions,
          availableQualifications.value
        )
      }
      if (!reportData.id && availableDateFilters.value.length && !props.reportCloneId) {
        reportData.dateFilter = availableDateFilters.value[0].key
      }
      report.value = reportData
      loading.value = false
      if (report.value.columns.length) {
        adjustColumnDisplayName()
        syncColumnValues()
      }
    })
    reportFormKey.value++
  })
}

// A field offered before the reload but not after wasn't deleted, it stopped applying
// (e.g. asset type changed on clone). Reset it so it isn't shown as archived.
function resetInapplicableConditions(qualifications, previousOptions, options) {
  const offered = new Set(options.map((o) => o.value))
  const dropped = new Set(previousOptions.map((o) => o.value).filter((v) => !offered.has(v)))
  if (!options.length || !dropped.size) return qualifications
  return {
    ...qualifications,
    groups: (qualifications.groups || []).map((group) => ({
      ...group,
      operands: (group.operands || []).map((operand) =>
        dropped.has(operand.qualification)
          ? { ...operand, qualification: undefined, operator: undefined, value: undefined }
          : operand
      ),
    })),
  }
}

function submitForm() {
  if (formRef.value) {
    formRef.value.submit()
  }
}

function handleSubmit() {
  emit('submit', report.value)
}

function resetChartData(data) {
  report.value = {
    ...report.value,
    chart: {
      ...data,
    },
  }
}
</script>
