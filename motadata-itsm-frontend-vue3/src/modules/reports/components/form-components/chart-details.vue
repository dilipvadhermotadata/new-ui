<template>
  <MRow>
    <MCol v-if="grouped && hasT('axes')" :size="12">
      <h6 class="mt-4 mb-1 pt-3 text-sm font-semibold text-regular border-t border-line">
        {{ t('axes') }}
      </h6>
    </MCol>
    <MCol :size="grouped ? 12 : 4">
      <FlotoFormItem
        id="x-axis-picker"
        v-model="xAxisColumn"
        rules="required"
        :label="__t('xAxis')"
      >
        <FlotoDropdownPicker
          v-model="xAxisColumn"
          :disabled="disabled"
          class="w-full"
          :options="xAxisOptions"
          as-input
          searchable
        />
      </FlotoFormItem>
      <a
        v-if="
          selectedXAxisColumn.hasValueSelection &&
          (xColumnValues[selectedXAxisColumn.key] || []).length
        "
        class="float-right -mt-2"
        @click="showXValueSelection = true"
      >
        {{ t(disabled ? 'view_values' : 'select_values') }}
      </a>
    </MCol>
    <MCol :size="grouped ? 6 : 4">
      <FlotoFormItem
        id="y-axis-picker"
        v-model="chart.yAxisFunction"
        rules="required"
        :label="`${t('yAxis_function')}`"
      >
        <FlotoDropdownPicker
          v-model="chart.yAxisFunction"
          :disabled="disabled"
          as-input
          :options="yAxisAvailableFunctionOptions"
        />
      </FlotoFormItem>
    </MCol>
    <MCol :size="grouped ? 6 : 4">
      <FlotoFormItem
        id="y-axis-column-picker"
        v-model="yAxisColumn"
        rules="required"
        :label="`${t('yAxis_column')}`"
      >
        <FlotoDropdownPicker
          v-model="yAxisColumn"
          :disabled="disabled"
          class="w-full"
          :options="yAxisOptions"
          as-input
          searchable
        />
      </FlotoFormItem>
      <a
        v-if="
          selectedYAxisColumn.hasValueSelection &&
          (columnValues[selectedYAxisColumn.key] || []).length
        "
        class="float-right -mt-2"
        @click="showValueSelection = true"
      >
        {{ t(disabled ? 'view_values' : 'select_values') }}
      </a>
    </MCol>
    <MCol v-if="!hideVisualization" :size="4">
      <FlotoFormItem id="visualization-radio" :label="__t('visulization')">
        <MRadioGroup
          variant="white"
          v-model="visulizationType"
          :disabled="disabled"
          as-button
          :options="visulizationTypeOptions"
        >
          <template #option="{ option }">
            <MTooltip>
              <template #trigger>
                <MIcon
                  v-if="typeof option.icon === 'string'"
                  :name="option.icon"
                  size="lg"
                  :class="{
                    'text-neutral-light': visulizationType !== option.value,
                  }"
                />
              </template>
              {{ option.text }}
            </MTooltip>
          </template>
        </MRadioGroup>
      </FlotoFormItem>
    </MCol>
    <MCol v-if="grouped" :size="12">
      <h6 class="mt-4 mb-1 pt-3 text-sm font-semibold text-regular border-t border-line">
        {{ t('display') }}
      </h6>
    </MCol>
    <MCol :size="12">
      <!-- one row, not two grid columns: the radio group keeps its natural width so a narrow
           panel cannot squeeze it under the value input -->
      <div
        class="flex items-start"
        :class="grouped ? 'justify-between gap-4' : 'justify-start gap-8'"
      >
        <FlotoFormItem id="sort-order-radio" :label="t('sort_order')" class="flex-none">
          <MRadioGroup
            v-model="topType"
            variant="white"
            as-button
            :disabled="disabled"
            :options="topTypeOptions"
          />
        </FlotoFormItem>
        <FlotoFormItem
          v-if="topType !== 'none'"
          id="top-value"
          v-model="top"
          type="number"
          :precision="0"
          :label="`${t('top_value')}`"
          :disabled="disabled"
          :rules="{ min_value: 0 }"
          class="chart-sort-row__top flex-none w-[140px]"
        />
      </div>
    </MCol>
    <!-- extra Display toggles a caller owns (the dashboard's legend switch) -->
    <MCol v-if="$slots['display-extra']" :size="12">
      <slot name="display-extra" />
    </MCol>
    <MCol :size="12">
      <SwitchRow
        id="exclude-zero-count-values"
        :title="t('exclude_zero_count_values')"
        :description="t('exclude_zero_count_values_info')"
        :checked="chart.excludeZeroValue"
        :disabled="disabled"
        @change="chart = { ...chart, excludeZeroValue: $event }"
      />
    </MCol>
    <MCol
      v-if="
        topType !== 'none' &&
        selectedYAxisColumn.hasValueSelection &&
        (columnValues[selectedYAxisColumn.key] || []).length
      "
      :size="6"
    >
      <FlotoFormItem
        id="column-calue-picker"
        v-model="chart.sortByColumnValue"
        :label="`${tc('column_value')}`"
        rules="required"
      >
        <FlotoDropdownPicker
          v-model="chart.sortByColumnValue"
          :disabled="disabled"
          as-input
          :options="sortByColumnValueOptions"
        />
      </FlotoFormItem>
    </MCol>
    <FlotoDrawer :open="showValueSelection" @hide="showValueSelection = false">
      <template #title>
        {{ t('select_column_value') }}
      </template>
      <ValueSelection
        v-if="showValueSelection"
        v-model="chart.columnValues"
        :disabled="disabled"
        sortable
        type="values"
        :available-values="chart.yAxisColumn ? columnValues[chart.yAxisColumn] || [] : []"
      />
      <template #actions="{ hide }">
        <MButton v-if="!disabled" id="done-btn" class="mx-1" @click="updateSelectedColumnValues">
          {{ t('done') }}
        </MButton>
        <MButton id="close-cancel-btn" variant="default" @click="hide">
          {{ t(disabled ? 'close' : 'cancel') }}
        </MButton>
      </template>
    </FlotoDrawer>
    <FlotoDrawer :open="showXValueSelection" @hide="showXValueSelection = false">
      <template #title>
        {{ t('select_column_value') }}
      </template>
      <ValueSelection
        v-if="showXValueSelection"
        v-model="chart.xColumnValues"
        :disabled="disabled"
        sortable
        type="values"
        :available-values="chart.xAxisColumn ? xColumnValues[chart.xAxisColumn] || [] : []"
      />
      <template #actions="{ hide }">
        <MButton v-if="!disabled" id="done-btn" class="mx-1" @click="updateSelectedXColumnValues">
          {{ t('done') }}
        </MButton>
        <MButton id="close-cancel-btn" variant="default" @click="hide">
          {{ t(disabled ? 'close' : 'cancel') }}
        </MButton>
      </template>
    </FlotoDrawer>
  </MRow>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Uniq from 'lodash/uniq'
import Flatten from 'lodash/flatten'
import { getReportColumnValuesApi } from '../../reports-api'
import SwitchRow from '@/components/switch-row.vue'
import ValueSelection from './value-selection.vue'

defineOptions({ name: 'ChartDetails' })

const { t, tc, te, __t } = useI18n()

const hasT = (key) => typeof te === 'function' && te(key)

const props = defineProps({
  modelValue: { type: Object, required: true },
  moduleName: { type: String, required: true },
  resetForm: { type: Function, required: true },
  disabled: { type: Boolean, default: false },
  // set when the parent renders its own chart-type picker, so the choice isn't offered twice
  hideVisualization: { type: Boolean, default: false },
  // narrow single-column panel (the create-widget modal): titled sections, wider fields
  grouped: { type: Boolean, default: false },
  dateFilter: { type: String, default: undefined },
  // Dashboard-only: see applyDefaultColumnValues.
  fillDefaultColumnValues: { type: Boolean, default: false },
  details: {
    type: Object,
    default() {
      return {}
    },
  },
  supportData: {
    type: Array,
    default() {
      return []
    },
  },
  coRelatedSupportData: {
    type: Array,
    default() {
      return []
    },
  },
})

const emit = defineEmits(['update:model-value'])

const showValueSelection = ref(false)
const showXValueSelection = ref(false)
const columnValues = ref({})
const xColumnValues = ref({})

const topTypeOptions = [
  { value: 'none', text: __t('none') },
  { value: 'asc', text: t('asc') },
  { value: 'desc', text: t('desc') },
]

const visulizationType = computed({
  get() {
    return (props.modelValue || {}).visulizationType
  },
  set(visulizationType) {
    emit('update:model-value', {
      ...(props.modelValue || {}),
      visulizationType,
    })
  },
})

const topType = computed({
  get() {
    return (props.modelValue || {}).topType
  },
  set(topType) {
    emit('update:model-value', { ...(props.modelValue || {}), topType })
  },
})

const top = computed({
  get() {
    return (props.modelValue || {}).top
  },
  set(top) {
    emit('update:model-value', { ...(props.modelValue || {}), top })
  },
})

const xAxisColumn = computed({
  get() {
    return (props.modelValue || {}).xAxisColumn
  },
  set(xAxisColumn) {
    emit('update:model-value', { ...(props.modelValue || {}), xAxisColumn })
  },
})

const yAxisColumn = computed({
  get() {
    return (props.modelValue || {}).yAxisColumn
  },
  set(yAxisColumn) {
    emit('update:model-value', { ...(props.modelValue || {}), yAxisColumn })
  },
})

const chart = computed({
  get() {
    return props.modelValue || {}
  },
  set(v) {
    return emit('update:model-value', v)
  },
})

const columnValueParams = computed(() => ({
  assetType: props.details.assetTypeId,
  patchType: props.details.patchType,
  agentType: props.details.agentType,
  remoteDeploymentType: props.details.remoteDeploymentType,
  vulnType: props.details.vulnType,
}))

const visulizationTypeOptions = computed(() => {
  const o = [
    {
      icon: 'dashboard-line-chart',
      value: 'line',
      text: __t('line-chart'),
    },
    {
      icon: 'dashboard-bar-chart',
      value: 'bar',
      text: __t('bar-chart'),
    },
    {
      icon: 'dashboard-column-chart',
      value: 'column',
      text: __t('column-chart'),
    },
    {
      icon: 'dashboard-pie-chart',
      value: 'pie',
      text: __t('pie-chart'),
    },
  ]
  if (selectedYAxisColumn.value.hasValueSelection) {
    return o.filter((i) => i.value !== 'pie')
  }
  return o
})

const xAxisOptions = computed(() => {
  const yAxisColumn = chart.value.yAxisColumn
  const xAxisOptions = (props.supportData || []).filter((x) => x.groupBy && x.key !== yAxisColumn)
  if (chart.value.dateFilter === 'noDate' || props.dateFilter === 'noDate') {
    return xAxisOptions.filter(
      (o) => ['daily_report', 'weekly_report', 'monthly_report'].indexOf(o.key) === -1
    )
  }
  return xAxisOptions
})

const yAxisAvailableFunctionOptions = computed(() => {
  let supportData = props.supportData || []
  if (
    props.details.coRelatedAssetTypeId ||
    props.details.coRelatedPatchType ||
    props.details.coRelatedVulnType
  ) {
    supportData = props.coRelatedSupportData || []
  }
  const options = Uniq(
    Flatten((supportData || []).filter((x) => x.selectableColumn).map((o) => o.aggregateFunctions))
  )
  return options.map((x) => ({
    text: t(`reportModule.${x}`),
    key: x,
  }))
})

const yAxisOptions = computed(() => {
  if (chart.value.yAxisFunction) {
    const yAxisFunction = chart.value.yAxisFunction
    const xAxisColumn = chart.value.xAxisColumn
    let supportData = props.supportData || []
    if (
      props.details.coRelatedAssetTypeId ||
      props.details.coRelatedPatchType ||
      props.details.coRelatedVulnType
    ) {
      supportData = props.coRelatedSupportData || []
    }
    return (supportData || []).filter(
      (x) =>
        x.selectableColumn &&
        x.aggregateFunctions.indexOf(yAxisFunction) >= 0 &&
        x.key !== xAxisColumn
    )
  }
  return []
})

const selectedYAxisColumn = computed(() => {
  const yAxisColumn = chart.value.yAxisColumn
  let supportData = props.supportData || []
  if (
    props.details.coRelatedAssetTypeId ||
    props.details.coRelatedPatchType ||
    props.details.coRelatedVulnType
  ) {
    supportData = props.coRelatedSupportData || []
  }
  return (supportData || []).find((x) => x.selectableColumn && yAxisColumn === x.key) || {}
})

const selectedXAxisColumn = computed(() => {
  const xAxisColumn = chart.value.xAxisColumn
  let supportData = props.supportData || []
  if (
    props.details.coRelatedAssetTypeId ||
    props.details.coRelatedPatchType ||
    props.details.coRelatedVulnType
  ) {
    supportData = props.coRelatedSupportData || []
  }
  return (supportData || []).find((x) => x.selectableColumn && xAxisColumn === x.key) || {}
})

const sortByColumnValueOptions = computed(() => {
  const yaxis = selectedYAxisColumn.value
  if (yaxis) {
    const selectedValues = chart.value.columnValues || []
    return (columnValues.value[yaxis.key] || []).filter(
      (c) => selectedValues.length === 0 || selectedValues.indexOf(c.key) >= 0
    )
  }
  return []
})

// Watchers
watch(
  () => chart.value.topType,
  (newValue, oldValue) => {
    if (newValue !== oldValue) {
      props.resetForm({
        ...chart.value,
        top: 0,
      })
    }
  }
)

watch(
  () => chart.value.yAxisColumn,
  (newValue, oldValue) => {
    if (newValue !== oldValue) {
      if (oldValue) {
        props.resetForm({
          ...chart.value,
          yAxisColumn: newValue,
          columnValues: undefined,
          sortByColumnValue: undefined,
        })
      }
      setTimeout(() => {
        // oldValue means the user picked a different column; on the first run we are only
        // loading a saved widget, and loading must not rewrite what it chose
        getColumnValues(Boolean(oldValue))
      }, 500)
    }
  },
  { immediate: true }
)

watch(
  () => chart.value.xAxisColumn,
  (newValue, oldValue) => {
    if (newValue !== oldValue) {
      if (oldValue) {
        props.resetForm({
          ...chart.value,
          xAxisColumn: newValue,
          xColumnValues: undefined,
        })
      }
      setTimeout(() => {
        getXColumnValues()
      }, 500)
    }
  },
  { immediate: true }
)

watch(
  () => chart.value.yAxisFunction,
  (newValue, oldValue) => {
    if (newValue !== oldValue) {
      props.resetForm({
        ...chart.value,
        columnValues: undefined,
        yAxisColumn: undefined,
      })
    }
  }
)

watch(
  () => props.details.assetTypeId,
  (newValue, oldValue) => {
    if (newValue !== oldValue) {
      if (oldValue) {
        props.resetForm({
          ...chart.value,
          yAxisColumn: undefined,
          xAxisColumn: undefined,
          columnValues: undefined,
          xColumnValues: undefined,
          sortByColumnValue: undefined,
        })
      }
      setTimeout(() => {
        getColumnValues()
        getXColumnValues()
      }, 500)
    }
  }
)

watch(
  () => props.details.coRelatedAssetTypeId,
  (newValue, oldValue) => {
    if (newValue !== oldValue) {
      props.resetForm({
        ...chart.value,
        yAxisColumn: undefined,
        xAxisColumn: undefined,
        columnValues: undefined,
        xColumnValues: undefined,
        sortByColumnValue: undefined,
      })
      setTimeout(() => {
        getColumnValues()
        getXColumnValues()
      }, 500)
    }
  }
)

watch(
  () => props.details.coRelatedPatchType,
  (newValue, oldValue) => {
    if (newValue !== oldValue) {
      props.resetForm({
        ...chart.value,
        yAxisColumn: undefined,
        xAxisColumn: undefined,
        columnValues: undefined,
        xColumnValues: undefined,
        sortByColumnValue: undefined,
      })
      setTimeout(() => {
        getColumnValues()
        getXColumnValues()
      }, 500)
    }
  }
)

watch(
  () => props.details.coRelatedVulnType,
  (newValue, oldValue) => {
    if (newValue !== oldValue) {
      props.resetForm({
        ...chart.value,
        yAxisColumn: undefined,
        xAxisColumn: undefined,
        columnValues: undefined,
        xColumnValues: undefined,
        sortByColumnValue: undefined,
      })
      setTimeout(() => {
        getColumnValues()
        getXColumnValues()
      }, 500)
    }
  }
)

// Methods
function updateSelectedColumnValues() {
  showValueSelection.value = false
  const columnValues = chart.value.columnValues || []
  if (columnValues.length && columnValues.indexOf(chart.value.sortByColumnValue) === -1) {
    props.resetForm({
      ...chart.value,
      sortByColumnValue: undefined,
      top: undefined,
    })
  }
}

function updateSelectedXColumnValues() {
  showXValueSelection.value = false
}

// An untouched value-selection defaults to "all" only in the UI (see
// ValueSelection's selectedValues getter) — the form field itself stays
// undefined. Persisting undefined lets the backend fall back to its own
// per-field default, which excludes null/None for reference columns (e.g.
// company) while including it for plain columns (e.g. location). Writing
// the explicit key list keeps "all values including None" unambiguous.
//
// Dashboard widgets only. The list is a snapshot of the values that existed
// when the form was open, and the backend treats it as a strict IN filter —
// on reports that hides hierarchy departments (a reports-only flag) and any
// value added after the report was saved.
function applyDefaultColumnValues(formKey, key, data) {
  if (!props.fillDefaultColumnValues) {
    return
  }
  if (!(chart.value[formKey] || []).length) {
    props.resetForm({
      ...chart.value,
      [formKey]: (data[key] || []).map((c) => c.key),
    })
  }
}

// A pie cannot draw a value-selected column, so picking one drops the chart back to a
// line — but only on an actual pick. See the yAxisColumn watcher.
function getColumnValues(coerceVisualization = true) {
  const resetValue = {
    ...chart.value,
  }
  const yAxisColumn = selectedYAxisColumn.value
  if (
    coerceVisualization &&
    yAxisColumn.hasValueSelection &&
    chart.value.visulizationType === 'pie'
  ) {
    resetValue.visulizationType = 'line'
  }
  props.resetForm(resetValue)
  if (!yAxisColumn.key) {
    return
  }
  if (columnValues.value[yAxisColumn.key]) {
    applyDefaultColumnValues('columnValues', yAxisColumn.key, columnValues.value)
    return
  }
  getReportColumnValuesApi(props.moduleName, [yAxisColumn.key], columnValueParams.value).then(
    (data) => {
      // Update the injected columnValues through the parent context
      columnValues.value = data
      applyDefaultColumnValues('columnValues', yAxisColumn.key, data)
    }
  )
}

function getXColumnValues() {
  const resetValue = {
    ...chart.value,
  }
  const xAxisColumn = selectedXAxisColumn.value
  props.resetForm(resetValue)
  if (!xAxisColumn.key) {
    return
  }
  if (xColumnValues.value[xAxisColumn.key]) {
    applyDefaultColumnValues('xColumnValues', xAxisColumn.key, xColumnValues.value)
    return
  }
  getReportColumnValuesApi(props.moduleName, [xAxisColumn.key], columnValueParams.value).then(
    (data) => {
      xColumnValues.value = data
      applyDefaultColumnValues('xColumnValues', xAxisColumn.key, data)
    }
  )
}
</script>

<style lang="less" scoped>
// the number input sizes to its content otherwise, ending up narrower than its own label
.chart-sort-row__top {
  :deep(label) {
    white-space: nowrap;
  }

  :deep(input),
  :deep(.ant-input-number),
  :deep(.ant-input-number-input) {
    width: 100%;
  }
}
</style>
