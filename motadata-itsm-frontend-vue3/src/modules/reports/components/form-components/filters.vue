<template>
  <MRow>
    <MCol :size="8">
      <MRow>
        <MCol v-if="!disabled || report.dateFilter" :size="6">
          <FlotoFormItem
            id="date-filter-picker"
            v-model="report.dateFilter"
            :label="__t('date_filter_field')"
            rules="required"
          >
            <FlotoDropdownPicker
              v-model="report.dateFilter"
              :disabled="disabled"
              :allow-clear="false"
              :options="dateFilterOptions"
              as-input
              :placeholder="t('select')"
            />
          </FlotoFormItem>
        </MCol>
        <template
          v-if="
            report.reportType !== 'summary' &&
            report.reportType !== 'plugin' &&
            (!disabled || report.groupBy)
          "
        >
          <MCol :size="6">
            <FlotoFormItem
              id="group-by-picker"
              v-model="report.groupBy"
              :label="__t('group_by')"
              :rules="{ required: report.reportType === 'matrix' && !disabled }"
            >
              <FlotoDropdownPicker
                v-model="report.groupBy"
                :disabled="disabled"
                :options="groupByOptions"
                class="w-full"
                as-input
                searchable
                @update:model-value="groupByChange"
              />
            </FlotoFormItem>
          </MCol>
          <MCol
            v-if="
              hasValueSelection &&
              columnValuesOptionsLength &&
              report.reportType === 'matrix' &&
              report.groupBy &&
              !disabled
            "
            :size="6"
          >
            <FlotoFormItem id="group-by-value-picker" :label="selectedGroupByValue">
              <FlotoDropdownPicker
                v-model="report.groupSelectedValues"
                class="w-full"
                multiple
                keep-unassigned
                as-input
                searchable
                :options="columnValuesOptions"
              />
            </FlotoFormItem>
          </MCol>
        </template>
      </MRow>
    </MCol>
    <MCol v-if="!disabled || qualifications.groups.length" :size="12">
      <FlotoFormItem id="condition" :label="tc('condition', 2)">
        <QualificationList
          key="qualification-list"
          v-model="qualifications"
          :condition-size="5"
          :operator-size="2"
          :value-size="5"
          :disabled="disabled"
          :module-name="
            [
              constants.ASSET_HARDWARE,
              constants.ASSET_SOFTWARE,
              constants.ASSET_NON_IT,
              constants.ASSET_CONSUMABLE,
            ].indexOf(report.moduleName) >= 0
              ? constants.ASSET
              : report.moduleName
          "
          :asset-module-name="report.moduleName"
          :sub-module-name="report.moduleName"
          :parent-id="report.serviceCatalogId"
          :available-asset-type="report.assetTypeId"
          :available-ci-type="report.ciTypeId"
          :qualification-options="availableQualifications"
          asset-qualification-picker-with-filter
          allow-filter-with-automation-statuses
        />
      </FlotoFormItem>
    </MCol>
    <MCol v-if="allowedCoRelatedReport" :size="12">
      <CoRelationFilter
        v-model="report"
        :asset-type-system-name="assetTypeSystemName"
        :disabled="disabled"
      />
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import QualificationList from '@components/qualification/qualification-list.vue'
import { useAssetTypeComputed } from '@state/asset-type/helpers'
import { useCiTypeComputed } from '@state/ci-type/helpers'
import { useLicenseComputed } from '@state/license/helpers'
import { findValuePathWithItems } from '@data/recursive'
import { getAssetTypeSystemName } from '@modules/asset/helpers/asset-type'
import { customFieldAttributesTypePrefix } from '@src/modules/asset/helpers/asset-custom-fields'
import CoRelationFilter from './co-relation-filter.vue'
import { getReportColumnValuesApi } from '../../reports-api'
import constants from '@constants'

defineOptions({ name: 'Filters' })

const { t, tc, __t } = useI18n()

const props = defineProps({
  modelValue: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  availableColumns: { type: Array, required: true },
  availableQualifications: { type: [Array, Object], required: true },
  availableDateFilters: { type: Array, required: true },
})

const emit = defineEmits(['update:model-value'])

const columnValuesOptions = ref([])

// Use computed helpers from stores
const { assetTypes } = useAssetTypeComputed()
const { ciTypes } = useCiTypeComputed()
const licenseComputed = useLicenseComputed()

const report = computed({
  get() {
    return props.modelValue
  },
  set(v) {
    return emit('update:model-value', v)
  },
})

const qualifications = computed({
  get() {
    return (props.modelValue || {}).qualifications
  },
  set(qualifications) {
    return emit('update:model-value', {
      ...(props.modelValue || {}),
      qualifications,
    })
  },
})

const hasAssetModule = computed(() => {
  return (licenseComputed.availableModules.value || []).indexOf(constants.ASSET) >= 0
})

const dateFilterOptions = computed(() => {
  return props.availableDateFilters
})

const groupByOptions = computed(() => {
  const groupByOptions = props.availableColumns.filter((c) => c.groupBy)
  if (report.value.dateFilter === 'noDate') {
    return groupByOptions.filter(
      (g) => ['daily_report', 'weekly_report', 'monthly_report'].indexOf(g.key) === -1
    )
  }
  return groupByOptions
})

const availableAssetTypeSystemNameList = computed(() => {
  const typePrefix = customFieldAttributesTypePrefix(report.value.moduleName)
  if (
    [constants.ASSET_HARDWARE, constants.ASSET_SOFTWARE, constants.ASSET, constants.CMDB].indexOf(
      report.value.moduleName
    ) >= 0
  ) {
    // Use the correct collection based on typePrefix
    const collection = typePrefix === 'asset' ? assetTypes.value : ciTypes.value
    return (findValuePathWithItems(collection, report.value[`${typePrefix}TypeId`]) || []).map(
      (i) => i.systemName
    )
  }
  return []
})

const assetTypeSystemName = computed(() => {
  if (
    [constants.ASSET, constants.ASSET_HARDWARE, constants.ASSET_SOFTWARE].indexOf(
      report.value.moduleName
    ) >= 0
  ) {
    if (availableAssetTypeSystemNameList.value.indexOf(getAssetTypeSystemName.computer) >= 0) {
      return getAssetTypeSystemName.computer
    } else if (
      availableAssetTypeSystemNameList.value.indexOf(getAssetTypeSystemName.software) >= 0
    ) {
      return getAssetTypeSystemName.software
    } else {
      return undefined
    }
  }
  if ([constants.CMDB].indexOf(report.value.moduleName) >= 0) {
    if (availableAssetTypeSystemNameList.value.indexOf(getAssetTypeSystemName.server) >= 0) {
      return getAssetTypeSystemName.server
    } else if (
      availableAssetTypeSystemNameList.value.indexOf(getAssetTypeSystemName.desktops) >= 0
    ) {
      return getAssetTypeSystemName.desktops
    } else if (
      availableAssetTypeSystemNameList.value.indexOf(getAssetTypeSystemName.laptops) >= 0
    ) {
      return getAssetTypeSystemName.laptops
    } else {
      return undefined
    }
  }
  return undefined
})

const allowedCoRelatedReport = computed(() => {
  if (report.value.moduleName === constants.PATCH || report.value.moduleName === constants.VULN) {
    if (report.value.reportType !== 'summary') {
      return true
    }
    return false
  }
  if (
    report.value.moduleName === constants.CMDB &&
    hasAssetModule.value &&
    assetTypeSystemName.value
  ) {
    if (
      availableAssetTypeSystemNameList.value.indexOf(getAssetTypeSystemName.server) >= 0 ||
      availableAssetTypeSystemNameList.value.indexOf(getAssetTypeSystemName.desktops) >= 0 ||
      availableAssetTypeSystemNameList.value.indexOf(getAssetTypeSystemName.laptops) >= 0
    ) {
      return true
    }
  }
  if (
    [constants.ASSET, constants.ASSET_HARDWARE, constants.ASSET_SOFTWARE].indexOf(
      report.value.moduleName
    ) >= 0 &&
    assetTypeSystemName.value
  ) {
    if (
      availableAssetTypeSystemNameList.value.indexOf(getAssetTypeSystemName.computer) >= 0 ||
      availableAssetTypeSystemNameList.value.indexOf(getAssetTypeSystemName.software) >= 0
    ) {
      return true
    }
  }
  return false
})

const hasValueSelection = computed(() => {
  const groupSelectionValue = props.availableColumns.find((c) => c.key === report.value.groupBy)
  if (groupSelectionValue && groupSelectionValue.hasValueSelection) {
    return true
  }
  return false
})

const columnValuesOptionsLength = computed(() => {
  return columnValuesOptions.value && columnValuesOptions.value.length > 0
})

const selectedGroupByValue = computed(() => {
  const groupByOption = groupByOptions.value.find((option) => option.key === report.value.groupBy)
  return groupByOption ? groupByOption.text : ''
})

// Watchers
watch(
  groupByOptions,
  (newValue, prevValue) => {
    if (
      newValue !== prevValue &&
      report.value.groupBy &&
      !newValue.find((i) => i.key === report.value.groupBy)
    ) {
      report.value = {
        ...report.value,
        groupBy: undefined,
      }
    }
  },
  { immediate: true }
)

watch(
  () => report.value.groupBy,
  (groupByKey) => {
    loadColumnValuesOptions(groupByKey)
  },
  { immediate: true }
)

// Methods
function groupByChange() {
  report.value.groupSelectedValues = []
}

function loadColumnValuesOptions(groupByKey) {
  if (groupByKey) {
    getReportColumnValuesApi(report.value.moduleName, [groupByKey], {
      assetType: report.value.assetTypeId,
      patchType: report.value.patchType,
      agentType: report.value.agentType,
      remoteDeploymentType: report.value.remoteDeploymentType,
      vulnType: report.value.vulnType,
    }).then((data) => {
      const columnValuesOptionsData = data[groupByKey]
      if (report.value.id) {
        const selectedValues = report.value.groupSelectedValues
        const deletedValues = selectedValues.filter((value) => {
          return !columnValuesOptionsData.find((option) => option.key === value)
        })

        if (deletedValues.length > 0) {
          deletedValues.forEach((value) => {
            columnValuesOptionsData.push({
              value,
              label: __t('deleted_values'),
              archived: true,
            })
          })
        }
      }
      columnValuesOptions.value = columnValuesOptionsData
    })
  } else {
    columnValuesOptions.value = []
  }
}
</script>
