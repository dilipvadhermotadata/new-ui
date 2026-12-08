<template>
  <MRow :class="{ 'px-4': !grouped }">
    <MCol v-if="grouped" :size="12">
      <h6 class="mb-1 text-sm font-semibold text-regular">
        {{ t('basic_details') }}
      </h6>
    </MCol>
    <MCol :size="6">
      <FlotoFormItem
        id="name-input"
        v-model="value.name"
        auto-focus
        :label="t('name')"
        rules="required"
        :placeholder="t('name')"
      />
    </MCol>
    <MCol :size="6">
      <FlotoFormItem
        v-model="value.moduleName"
        id="module-picker"
        :label="t('module')"
        rules="required"
      >
        <FlotoModuleSelector
          v-model="value.moduleName"
          as-dropdown
          :disabled="Boolean(value.id)"
          :available-modules="dashboardContext.availableModules"
          confirm
        />
      </FlotoFormItem>
    </MCol>
    <MCol
      v-if="
        [
          Constants.ASSET_HARDWARE,
          Constants.ASSET_SOFTWARE,
          Constants.ASSET_NON_IT,
          Constants.ASSET_CONSUMABLE,
          Constants.ASSET,
        ].indexOf(value.moduleName) >= 0 && hasAssetModule
      "
      :size="6"
    >
      <FlotoFormItem
        id="asset-type-picker"
        :label="tc('asset_type')"
        v-model="value.assetTypeId"
        rules="required|nonzero"
      >
        <FlotoAssetTypePicker
          v-model:model-value="value.assetTypeId"
          mandatory
          :system-name="getAssetTypeSystemName[value.moduleName]"
          :available-asset-type="getAssetTypeSystemName[value.moduleName]"
          :disabled="Boolean(value.id)"
          as-input
        />
      </FlotoFormItem>
    </MCol>
    <MCol v-if="[Constants.CMDB].indexOf(value.moduleName) >= 0" :size="6">
      <FlotoFormItem
        id="ci-type-picker"
        :label="tc('ci_type')"
        v-model="value.ciTypeId"
        rules="required|nonzero"
      >
        <FlotoCITypePicker
          v-model:model-value="value.ciTypeId"
          mandatory
          :disabled="Boolean(value.id)"
          as-input
        />
      </FlotoFormItem>
    </MCol>
    <MCol v-if="value.moduleName === Constants.PATCH" :size="6">
      <FlotoFormItem
        id="view-type-picker"
        :label="t('view_type')"
        rules="required"
        v-model="value.patchType"
      >
        <FlotoDropdownPicker
          v-model:model-value="value.patchType"
          :options="patchViewTypeOptions"
          :disabled="Boolean(value.id)"
          as-input
          :allow-clear="false"
        />
      </FlotoFormItem>
    </MCol>
    <MCol v-if="value.moduleName === Constants.VULN" :size="6">
      <FlotoFormItem
        id="view-type-picker"
        v-model="value.vulnType"
        :label="t('view_type')"
        rules="required"
      >
        <FlotoDropdownPicker
          v-model="value.vulnType"
          :options="vulnViewTypeOptions"
          :disabled="Boolean(value.id)"
          as-input
          :allow-clear="false"
        />
      </FlotoFormItem>
    </MCol>
    <MCol v-if="value.moduleName === Constants.REMOTE_DEPLOYMENT" :size="6">
      <FlotoFormItem
        id="configuration-picker"
        :label="`${tc('configuration')}`"
        rules="required"
        v-model="value.remoteDeploymentType"
      >
        <FlotoDropdownPicker
          v-model:model-value="value.remoteDeploymentType"
          :options="deploymentConfigurationTypeOptionsRef"
          :disabled="Boolean(value.id)"
          as-input
          :allow-clear="false"
        />
      </FlotoFormItem>
    </MCol>
    <MCol v-if="value.moduleName === Constants.SERVICE_CATALOG" :size="6">
      <FlotoFormItem
        id="service-catalog-picker"
        :label="tc('service_catalog')"
        rules="required"
        v-model="value.serviceCatalogId"
      >
        <ServiceCatalogPicker
          v-model:model-value="value.serviceCatalogId"
          :disabled="Boolean(value.id)"
          as-input
        />
      </FlotoFormItem>
    </MCol>
    <MCol v-if="grouped" :size="12">
      <h6 class="mt-4 mb-1 pt-3 text-sm font-semibold text-regular border-t border-line">
        {{ hasT('visibility_and_sharing') ? t('visibility_and_sharing') : t('visibility') }}
      </h6>
    </MCol>
    <MCol :size="12">
      <WidgetAccessLevel
        :value="value"
        :reset-form="resetForm"
        :disabled="disabled"
        :cxo-users="cxoUsers"
      />
    </MCol>
    <template v-if="grouped && widgetType === 'widget'">
      <MCol :size="12">
        <h6 class="mt-4 mb-1 pt-3 text-sm font-semibold text-regular border-t border-line">
          {{ t('chart_type') }}
        </h6>
        <p class="mb-2 text-sm text-muted">
          {{ t('chart_type_hint') }}
        </p>
      </MCol>
      <MCol :size="12">
        <MRadioGroup
          v-model="activeChartGroup"
          as-button
          variant="white"
          class="mb-3 [&_.ant-radio-button-wrapper]:whitespace-nowrap"
          :options="chartTypeGroups.map((group) => ({ value: group.key, text: group.label }))"
        />
        <div class="flex flex-wrap gap-2 mt-3 mb-3">
          <MTooltip v-for="type in activeChartTypes" :key="type.key">
            <template #trigger>
              <!-- not variant="transparent": .button-transparent forces
                   `border-color: transparent !important`, killing the selected outline -->
              <MButton
                variant="default"
                :shadow="false"
                :rounded="false"
                class="!flex flex-col gap-1.5 items-center justify-center !w-14 !h-12 !p-0 !rounded-[10px] !text-base disabled:opacity-60"
                :class="
                  value.visulizationType === type.visulizationType
                    ? '!text-primary !bg-[var(--neutral-lightest)] !border-primary'
                    : '!bg-transparent !border-line enabled:hover:!bg-[var(--nav-hover-bg)] enabled:hover:!border-primary'
                "
                :disabled="disabled || type.supported === false"
                @click="resetForm({ ...value, visulizationType: type.visulizationType })"
              >
                <MIcon :name="type.icon" size="3x" />
              </MButton>
            </template>
            {{ type.text }}
          </MTooltip>
        </div>
      </MCol>
    </template>
    <MCol v-if="grouped" :size="12">
      <h6 class="mt-4 mb-1 pt-3 text-sm font-semibold text-regular border-t border-line">
        {{ t('data_source') }}
      </h6>
      <FlotoFormItem id="enable-query">
        <MRadioGroup
          v-model="queryMode"
          as-button
          variant="white"
          :disabled="Boolean(value.id)"
          :options="queryModeOptions.map(({ key, label }) => ({ value: key, text: label }))"
        />
      </FlotoFormItem>
    </MCol>
    <MCol v-else :size="12">
      <FlotoFormItem
        id="enable-query"
        class="switch-form-item"
        :label="tc('enable_query')"
        v-model="value.enableCustomQuery"
      >
        <MSwitch
          v-model:checked="value.enableCustomQuery"
          :disabled="Boolean(value.id)"
          class="mr-2"
          size="small"
        />
      </FlotoFormItem>
    </MCol>
    <template v-if="!value.enableCustomQuery">
      <MCol v-if="grouped && supportDataLoaded" :size="12">
        <h6 class="mt-4 mb-1 pt-3 text-sm font-semibold text-regular border-t border-line">
          {{ t('configuration') }}
        </h6>
      </MCol>
      <MCol v-if="supportDataLoaded" :size="6">
        <FlotoFormItem
          id="date-filer-picker"
          :label="t('date_filter')"
          rules="required"
          v-model="value.dateFilter"
        >
          <FlotoDropdownPicker
            v-model:modelValue="value.dateFilter"
            :options="dateFilterOptions"
            :disabled="disabled"
            as-input
            :placeholder="t('select')"
          />
        </FlotoFormItem>
      </MCol>
    </template>
    <MCol v-if="!value.enableCustomQuery" :size="12">
      <FlotoFormItem
        id="description-input"
        v-model="value.description"
        :label="t('description')"
        :placeholder="t('description')"
        type="textarea"
        :rows="5"
        :disabled="disabled"
      />
    </MCol>
    <MCol v-if="value.enableCustomQuery" :size="12">
      <div class="flex items-center justify-between mt-4 mb-1">
        <h6 class="mb-0 text-base font-semibold text-regular required-form-item">
          {{ tc('query') }}
        </h6>
        <MButton v-if="grouped" :disabled="disabled || !value.customQuery" @click="emit('preview')">
          {{ t('run_preview') }}
        </MButton>
      </div>
      <p class="mb-2 text-sm text-muted">{{ t('widget_query_hint') }}</p>
      <FlotoFormItem id="query-input" v-model="value.customQuery" rules="required">
        <div class="custom-query-content">
          <CodeEditor
            v-model:modelValue="value.customQuery"
            :options="{ mode: 'text/x-mysql' }"
            :placeholder="t('widget_query_placeholder')"
            :disabled="!value.canEdit"
          />
        </div>
      </FlotoFormItem>
    </MCol>
    <template v-if="!grouped && value.enableCustomQuery && widgetType === 'widget'">
      <MCol :size="6">
        <FlotoFormItem
          id="visualization-radio"
          v-model="value.visulizationType"
          :label="__t('chart_type')"
        >
          <MRadioGroup
            variant="white"
            v-model:modelValue="value.visulizationType"
            :disabled="disabled"
            as-button
            :options="queryVisulizationTypeOptions"
          >
            <template #option="{ option }">
              <MTooltip>
                <template #trigger>
                  <MIcon
                    v-if="typeof option.icon === 'string'"
                    :name="option.icon"
                    size="lg"
                    :class="{
                      'text-neutral-light': value.visulizationType !== option.value,
                    }"
                  />
                </template>
                {{ option.text }}
              </MTooltip>
            </template>
          </MRadioGroup>
        </FlotoFormItem>
      </MCol>
    </template>
    <template v-if="!value.enableCustomQuery">
      <MCol v-if="grouped && supportDataLoaded" :size="12">
        <h6 class="mt-4 mb-1 pt-3 text-sm font-semibold text-regular border-t border-line">
          {{ tc('condition', 2) }}
        </h6>
        <p v-if="hasT('widget_condition_hint')" class="mb-2 text-sm text-muted">
          {{ t('widget_condition_hint') }}
        </p>
      </MCol>
      <MCol v-if="supportDataLoaded" :size="12">
        <FlotoFormItem :label="tc('condition', 2)">
          <div class="condition-fields">
            <QualificationList
              v-model:modelValue="value.qualifications"
              :disabled="disabled"
              :module-name="
                [
                  Constants.ASSET_HARDWARE,
                  Constants.ASSET_SOFTWARE,
                  Constants.ASSET_NON_IT,
                  Constants.ASSET_CONSUMABLE,
                ].indexOf(value.moduleName) >= 0
                  ? Constants.ASSET
                  : value.moduleName
              "
              :asset-module-name="value.moduleName"
              :sub-module-name="value.moduleName"
              :parent-id="value.serviceCatalogId"
              :available-asset-type="value.assetTypeId"
              :available-ci-type="value.ciTypeId"
              :qualification-options="qualificationOptions"
              asset-qualification-picker-with-filter
              allow-filter-with-automation-statuses
            />
          </div>
        </FlotoFormItem>
      </MCol>
      <MCol v-if="allowedCoRelatedReport && supportDataLoaded" :size="12">
        <CoRelationFilter
          v-model:modelValue="coRelationFilter"
          :asset-type-system-name="assetTypeSystemName"
          :qualification-options="coRelatedQualificationOptions"
          :disabled="disabled"
        />
      </MCol>
      <MCol :size="12">
        <ChartDetail
          v-if="widgetType === 'widget' && supportDataLoaded"
          v-model:modelValue="chart"
          :details="value"
          :disabled="disabled"
          :hide-visualization="grouped"
          :grouped="grouped"
          :reset-form="resetForm"
          fill-default-column-values
          :support-data="supportedData.widget || []"
          :co-related-support-data="coRelatedSupportedData.widget || []"
          :module-name="value.moduleName"
        >
          <template v-if="grouped" #display-extra>
            <SwitchRow
              id="show-legend"
              :title="t('legend')"
              :description="t('legend_info')"
              :checked="value.showLegend !== false"
              :disabled="disabled"
              @change="chart = { ...chart, showLegend: $event }"
            />
          </template>
        </ChartDetail>
      </MCol>
    </template>
    <!-- query charts have no Display section to host the switch, so it stands alone -->
    <MCol v-if="grouped && widgetType === 'widget' && value.enableCustomQuery" :size="12">
      <SwitchRow
        id="show-legend"
        :title="t('legend')"
        :description="t('legend_info')"
        :checked="value.showLegend !== false"
        :disabled="disabled"
        @change="chart = { ...chart, showLegend: $event }"
      />
    </MCol>
    <MCol v-if="grouped && widgetType === 'kpi'" :size="12">
      <h6 class="mt-4 mb-1 pt-3 text-sm font-semibold text-regular border-t border-line">
        {{ t('highlight', 2) }}
      </h6>
    </MCol>
    <MCol v-if="widgetType === 'kpi'" :size="12">
      <FlotoFormItem :label="t('highlight', 2)">
        <div v-if="!value.canDelete ? false : disabled" class="mt-2">
          <a class="flex items-center" disabled>
            <MIcon name="plus-circle" class="mr-1" />
            {{ t('add_highlight') }}
          </a>
        </div>
        <MultipleFormItems
          v-else
          v-model="colorConfig"
          button-size="small"
          :default-data="{
            color: theme === 'dark_theme' ? '#ffffff' : '#364658',
            thresholdValue: 0,
            label: '',
          }"
          :show-icon="false"
          :add-btn-text="t('add_highlight')"
        >
          <template #add-item="{ add }">
            <div class="mt-2">
              <FlotoAnchorLink
                :aria-label="t('add_highlight')"
                class="flex items-center"
                @click="add"
              >
                <MIcon name="plus-circle" class="mr-1" />
                {{ t('add_highlight') }}
              </FlotoAnchorLink>
            </div>
          </template>
          <template #default="{ item, remove, add, update }">
            <MRow v-if="item" :gutter="32">
              <MCol :sm="4" :size="12">
                <div class="flex items-center">
                  <FlotoFormItem
                    :id="`subject-${item.guid}`"
                    v-model="item.color"
                    :label="`${tc('color')}`"
                    :vid="`${item.guid}-color`"
                    class="flex-1 ml-2 mr-4"
                    :disabled="!value.canDelete ? false : disabled"
                    :placeholder="`${t('color')}`"
                  >
                    <ColorPicker
                      v-model="item.color"
                      @update:modelValue="update({ ...formData, color: $event })"
                    />
                  </FlotoFormItem>
                  <FlotoFormItem
                    :disabled="!value.canDelete ? false : disabled"
                    :label="`${tc('thresold_value')}`"
                    :vid="`${item.guid}-value`"
                    rules="min_value:0|required"
                    v-model="item.thresholdValue"
                  >
                    <MInput v-model:modelValue="item.thresholdValue" type="number" :precision="0" />
                  </FlotoFormItem>
                </div>
              </MCol>
              <MCol class="flex items-center">
                <div class="flex-1">
                  <FlotoFormItem
                    v-model="item.label"
                    :disabled="!value.canDelete ? false : disabled"
                    :label="`${tc('label')}`"
                    :vid="`${item.guid}-label`"
                    rules="short_text"
                  />
                </div>
                <div class="ml-2 mt-2">
                  <FlotoAnchorLink
                    v-if="!value.canDelete ? true : !disabled"
                    :aria-label="t('delete')"
                    @click="remove"
                  >
                    <MIcon name="trash-alt" class="text-secondary-red" />
                  </FlotoAnchorLink>
                </div>
              </MCol>
            </MRow>
          </template>
        </MultipleFormItems>
      </FlotoFormItem>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, computed, watch, inject, nextTick, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useInitConditionGroup } from '@/composables/useInitConditionGroup'
import { useLicenseComputed } from '@/state/license/helpers'
import { useAssetTypeComputed } from '@/state/asset-type/helpers'
import { useCiTypeComputed } from '@/state/ci-type/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useDashboardApi } from '../composables/useDashboardApi'
import { getChartTypeGroups } from '../helpers/widget-types'
import Constants from '@/constants'
import QualificationList from '@/components/qualification/qualification-list.vue'
import WidgetAccessLevel from './widget-access-level.vue'
import SwitchRow from '@/components/switch-row.vue'
import ChartDetail from '@/modules/reports/components/form-components/chart-details.vue'
import CoRelationFilter from '@/modules/reports/components/form-components/co-relation-filter.vue'
import ServiceCatalogPicker from '@/components/data-picker/service-catalog-picker.vue'
import MultipleFormItems from '@/components/multiple-form-item.vue'
import ColorPicker from '@/components/color-picker.vue'
import CodeEditor from '@/components/code-editor.vue'
import { patchViewTypeOptions as getPatchViewTypeOptions } from '@/modules/reports/helpers/patch-view-type'
import { deploymentConfigurationTypeOptions as getDeploymentConfigurationTypeOptions } from '@/modules/reports/helpers/deployment-configuration-type'
import { vulnViewTypeOptions as getVulnViewTypeOptions } from '@/modules/reports/helpers/vuln-view-type'
import { getAssetTypeSystemName } from '@/modules/asset/helpers/asset-type'
import { findValuePathWithItems, findValueObject } from '@/data/recursive'
import { customFieldAttributesTypePrefix } from '@/modules/asset/helpers/asset-custom-fields'
import { getUsersApi } from '@/modules/users/users-api'
import { transformTechnicianPickerOptions } from '@/data/user'

const props = defineProps({
  value: { type: Object, required: true },
  resetForm: { type: Function, required: true },
  widgetType: { type: String, default: 'widget' },
  disabled: { type: Boolean, default: false },
  // presentation only: splits the same fields into titled sections for the create modal
  grouped: { type: Boolean, default: false },
})

const emit = defineEmits(['change', 'cxoUsers', 'preview'])

// Initialize colorConfig if undefined
onMounted(() => {
  if (props.widgetType === 'kpi' && !props.value.colorConfig) {
    props.resetForm({
      ...props.value,
      colorConfig: [],
    })
  }
})

// te: the new-design hints are optional — they render only once translations ship
const i18n = useI18n()
const { t, tc, te, __t, __tc } = i18n

// hints are optional copy: render only once the backend ships the translation
const hasT = (key) => typeof te === 'function' && te(key)
const { availableModules: availableModulesInLicense } = useLicenseComputed()
const assetTypeComputed = useAssetTypeComputed()
const ciTypeComputed = useCiTypeComputed()
const { theme } = usePreferenceComputed()
const dashboardContext = inject('dashboardContext')

const { getSupportDataApi, getAvailableQualificationsApi } = useDashboardApi()

// Initialize the module composable for condition groups
const initConditionGroup = useInitConditionGroup()

const supportedData = ref({})
const coRelatedSupportedData = ref({})
const qualificationOptions = ref([])
const coRelatedQualificationOptions = ref([])
const supportDataLoaded = ref(false)
const cxoUsers = ref([])

const topTypeOptions = [
  { text: __t('none'), value: 'none' },
  { text: t('asc'), value: 'asc' },
  { text: t('desc'), value: 'desc' },
]

const patchViewTypeOptions = getPatchViewTypeOptions()
const deploymentConfigurationTypeOptionsRef = getDeploymentConfigurationTypeOptions()
const vulnViewTypeOptions = computed(() => getVulnViewTypeOptions())

const hasAssetModule = computed(() => {
  return availableModulesInLicense.value?.indexOf(Constants.ASSET) >= 0
})

const queryModeOptions = computed(() => [
  { key: 'manual', label: t('manual') },
  { key: 'query', label: tc('query') },
])

const queryMode = computed({
  get() {
    return props.value.enableCustomQuery ? 'query' : 'manual'
  },
  set(mode) {
    props.resetForm({ ...props.value, enableCustomQuery: mode === 'query' })
  },
})

const chart = computed({
  get() {
    return props.value || {}
  },
  set(value) {
    props.resetForm({ ...value })
  },
})

const coRelationFilter = computed({
  get() {
    return props.value || {}
  },
  set(value) {
    props.resetForm({ ...value })
  },
})

const colorConfig = computed({
  get() {
    return props.value.colorConfig || []
  },
  set(value) {
    props.resetForm({ ...props.value, colorConfig: value })
  },
})

const dateFilterOptions = computed(() => {
  return supportedData.value.dateFilters || []
})

const availableAssetTypeSystemNameList = computed(() => {
  const typePrefix = customFieldAttributesTypePrefix(props.value.moduleName)
  if (
    [Constants.ASSET_HARDWARE, Constants.ASSET_SOFTWARE, Constants.ASSET, Constants.CMDB].indexOf(
      props.value.moduleName
    ) >= 0
  ) {
    const types =
      typePrefix === 'asset' ? assetTypeComputed.assetTypes.value : ciTypeComputed.ciTypes.value
    return (findValuePathWithItems(types, props.value[`${typePrefix}TypeId`]) || []).map(
      (i) => i.systemName
    )
  }
  return []
})

const assetTypeSystemName = computed(() => {
  if (
    [Constants.ASSET, Constants.ASSET_HARDWARE, Constants.ASSET_SOFTWARE].indexOf(
      props.value.moduleName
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
  if ([Constants.CMDB].indexOf(props.value.moduleName) >= 0) {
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
  if (props.widgetType === 'widget' && props.value.moduleName === Constants.PATCH) {
    return true
  }
  if (props.widgetType === 'widget' && props.value.moduleName === Constants.VULN) {
    return true
  }
  if (
    props.widgetType === 'widget' &&
    props.value.moduleName === Constants.CMDB &&
    hasAssetModule.value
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
    props.widgetType === 'widget' &&
    [Constants.ASSET, Constants.ASSET_HARDWARE, Constants.ASSET_SOFTWARE].indexOf(
      props.value.moduleName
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

const chartTypeGroups = computed(() => getChartTypeGroups(i18n))
const selectedChartGroup = ref()
const activeChartGroup = computed({
  get: () =>
    selectedChartGroup.value ||
    (
      chartTypeGroups.value.find((group) =>
        group.types.some((type) => type.visulizationType === props.value.visulizationType)
      ) || chartTypeGroups.value[0]
    )?.key,
  set: (key) => (selectedChartGroup.value = key),
})
const activeChartTypes = computed(
  () => chartTypeGroups.value.find((group) => group.key === activeChartGroup.value)?.types || []
)

const queryVisulizationTypeOptions = computed(() =>
  chartTypeGroups.value
    .flatMap((group) => group.types)
    .filter((type) => type.supported !== false)
    .map((type) => ({ icon: type.icon, value: type.visulizationType, text: type.text }))
)

const changeModule = async (newValue, oldValue) => {
  if (oldValue && newValue !== oldValue) {
    props.resetForm({
      ...props.value,
      qualifications: {
        groups: [],
        operators: [],
      },
      coRelatedQualifications: {
        groups: [],
        operators: [],
      },
      topType: 'none',
      visulizationType: 'line',
      columnValues: undefined,
      xColumnValues: undefined,
      sortByColumnValue: undefined,
      topCount: undefined,
      yAxisColumn: undefined,
      yAxisFunction: undefined,
      xAxisColumn: undefined,
      patchType: null,
      vulnType: null,
      assetTypeId: null,
      ciTypeId: null,
      serviceCatalogId: null,
      remoteDeploymentType: null,
      coRelatedAssetTypeId: null,
      coRelatedPatchType: null,
      coRelatedVulnType: null,
      dateFilter: null,
      ...(newValue === Constants.PATCH ? { patchType: 'patch' } : {}),
      ...(newValue === Constants.VULN ? { vulnType: 'cve_view' } : {}),
    })
  }

  // Initialize condition group stores for the new module
  if (newValue && newValue !== oldValue) {
    try {
      await initConditionGroup(newValue, false) // Don't set current module (keep dashboard as current)

      // Auto-select default values after data is loaded
      if (props.value.moduleName === newValue) {
        let assetTypeId = props.value.assetTypeId
        let ciTypeId = props.value.ciTypeId

        const assetSystemName = getAssetTypeSystemName[newValue]
        if (!assetTypeId && assetSystemName && assetTypeComputed.assetTypes.value) {
          const assetType = findValueObject(
            assetTypeComputed.assetTypes.value,
            assetSystemName,
            'children',
            'systemName'
          )
          if (assetType) assetTypeId = assetType.id
        }

        if (!ciTypeId && newValue === Constants.CMDB && ciTypeComputed.ciTypes.value) {
          const ciType = findValueObject(
            ciTypeComputed.ciTypes.value,
            'Base CI',
            'children',
            'systemName'
          )
          if (ciType) ciTypeId = ciType.id
        }

        if (assetTypeId !== props.value.assetTypeId || ciTypeId !== props.value.ciTypeId) {
          props.resetForm({
            ...props.value,
            assetTypeId,
            ciTypeId,
          })
        }
      }
    } catch (error) {
      console.error('Failed to initialize module data for condition groups:', error)
    }
  }

  if (
    newValue &&
    [
      Constants.ASSET_HARDWARE,
      Constants.ASSET_SOFTWARE,
      Constants.ASSET_NON_IT,
      Constants.ASSET,
      Constants.PATCH,
    ].indexOf(newValue) === -1
  ) {
    getSupportData()
  }
}

const changeAssetType = (newValue, oldValue) => {
  nextTick(() => {
    if (oldValue && newValue !== oldValue) {
      if (!props.value.id) {
        props.resetForm({
          ...props.value,
          qualifications: {
            groups: [],
            operators: [],
          },
          coRelatedQualifications: {
            groups: [],
            operators: [],
          },
          coRelatedAssetTypeId: null,
          coRelatedPatchType: null,
          coRelatedVulnType: null,
          coRelatedModuleName: null,
          topType: 'none',
          visulizationType: 'line',
          columnValues: undefined,
          xColumnValues: undefined,
          sortByColumnValue: undefined,
          topCount: undefined,
          yAxisColumn: undefined,
          yAxisFunction: undefined,
          xAxisColumn: undefined,
        })
      }
    }
    if (newValue) {
      getSupportData()
    }
  })
}

const changeServiceCatalog = (newValue, oldValue) => {
  nextTick(() => {
    if (newValue !== oldValue) {
      if (!props.value.id) {
        props.resetForm({
          ...props.value,
          qualifications: {
            groups: [],
            operators: [],
          },
          coRelatedQualifications: {
            groups: [],
            operators: [],
          },
          topType: 'none',
          visulizationType: 'line',
          columnValues: undefined,
          xColumnValues: undefined,
          sortByColumnValue: undefined,
          topCount: undefined,
          yAxisColumn: undefined,
          yAxisFunction: undefined,
          xAxisColumn: undefined,
        })
      }
    }
    if (newValue) {
      getSupportData()
    }
  })
}

const changeRemoteDeploymentType = (newValue, oldValue) => {
  nextTick(() => {
    if (newValue !== oldValue) {
      if (!props.value.id) {
        props.resetForm({
          ...props.value,
          qualifications: {
            groups: [],
            operators: [],
          },
          coRelatedQualifications: {
            groups: [],
            operators: [],
          },
          topType: 'none',
          visulizationType: 'line',
          columnValues: undefined,
          xColumnValues: undefined,
          sortByColumnValue: undefined,
          topCount: undefined,
          yAxisColumn: undefined,
          yAxisFunction: undefined,
          xAxisColumn: undefined,
        })
      }
    }
    if (newValue) {
      getSupportData()
    }
  })
}

const changeCoRelatedModuleName = (newValue, prevValue) => {
  if (prevValue && !newValue) {
    props.resetForm({
      ...props.value,
      coRelatedAssetTypeId: null,
      coRelatedPatchType: null,
      coRelatedVulnType: null,
    })
  }
}

const changeCoRelatedAssetType = (newValue, oldValue) => {
  nextTick(() => {
    if (newValue !== oldValue) {
      if (!props.value.id) {
        props.resetForm({
          ...props.value,
          coRelatedQualifications: {
            groups: [],
            operators: [],
          },
          topType: 'none',
          visulizationType: 'line',
          columnValues: undefined,
          xColumnValues: undefined,
          sortByColumnValue: undefined,
          topCount: undefined,
          yAxisColumn: undefined,
          yAxisFunction: undefined,
        })
      }
    }
    if (newValue) {
      getSupportData()
    }
  })
}

const changeDateFilter = () => {
  props.resetForm({
    ...props.value,
    xAxisColumn: undefined,
  })
}

const getSupportData = () => {
  supportDataLoaded.value = false
  const promiseList = [
    getAvailableQualificationsApi(props.value.moduleName, {
      assetType: props.value.assetTypeId,
      ciType: props.value.ciTypeId,
      patchType: props.value.patchType,
      vulnType: props.value.vulnType,
      serviceCatalogId: props.value.serviceCatalogId,
      remoteDeploymentType: props.value.remoteDeploymentType,
    }),
    getSupportDataApi(props.value.moduleName, {
      assetType: props.value.assetTypeId,
      ciType: props.value.ciTypeId,
      patchType: props.value.patchType,
      vulnType: props.value.vulnType,
      remoteDeploymentType: props.value.remoteDeploymentType,
      serviceCatalogId: props.value.serviceCatalogId,
    }),
  ]
  //  for co related report
  if (
    props.value.coRelatedAssetTypeId ||
    props.value.coRelatedPatchType ||
    props.value.coRelatedVulnType
  ) {
    promiseList.push(
      getAvailableQualificationsApi(props.value.moduleName, {
        assetType: props.value.coRelatedAssetTypeId,
        patchType: props.value.coRelatedPatchType,
        vulnType: props.value.coRelatedVulnType,
      })
    )
    promiseList.push(
      getSupportDataApi(props.value.moduleName, {
        assetType: props.value.coRelatedAssetTypeId,
        patchType: props.value.coRelatedPatchType,
        vulnType: props.value.coRelatedVulnType,
      })
    )
  }
  Promise.all(promiseList).then(
    ([qualifications, columns, coRelatedQualifications, coRelatedColumns]) => {
      qualificationOptions.value = qualifications
      supportedData.value = columns
      coRelatedQualificationOptions.value = coRelatedQualifications || []
      coRelatedSupportedData.value = coRelatedColumns || {}
      supportDataLoaded.value = true
    }
  )
}

const getUsers = () => {
  const filter = {
    onlyCxoUser: true,
  }
  return getUsersApi('technician', filter, {}, undefined, undefined).then((data) => {
    const users = (data.items || []).map(transformTechnicianPickerOptions)
    cxoUsers.value = users
    emit('cxoUsers', users)
  })
}

// Watchers
watch(() => props.value.moduleName, changeModule, { immediate: true })
watch(() => props.value.assetTypeId, changeAssetType, { immediate: true })
watch(() => props.value.ciTypeId, changeAssetType, { immediate: true })
watch(() => props.value.coRelatedModuleName, changeCoRelatedModuleName, {
  immediate: true,
})
watch(() => props.value.coRelatedAssetTypeId, changeCoRelatedAssetType)
watch(() => props.value.patchType, changeAssetType, { immediate: true })
watch(() => props.value.coRelatedPatchType, changeCoRelatedAssetType)
watch(() => props.value.remoteDeploymentType, changeRemoteDeploymentType)
watch(() => props.value.dateFilter, changeDateFilter)
watch(() => props.value.serviceCatalogId, changeServiceCatalog)
watch(() => props.value.vulnType, changeAssetType, { immediate: true })
watch(() => props.value.coRelatedVulnType, changeCoRelatedAssetType)

// Initialize
getUsers()
</script>

<style lang="less" scoped>
.custom-query-content :deep(.cm-editor) {
  height: 20vh;
  background: var(--neutral-lightest);
  border: 1px solid var(--border-color);
  border-radius: 6px;
}
.custom-query-content :deep(.cm-gutters) {
  display: none;
}
.custom-query-content :deep(.cm-activeLine) {
  background: transparent;
}

/* every .ant-form-item already carries its own 4px padding (general design rule), so the
   row gutter is dropped to avoid doubling it; direct children only, form-item cols untouched */
.condition-fields :deep(.qualification-input > .ant-row),
.condition-fields :deep(.qualification-input > .ant-row > .ant-col > .ant-row) {
  margin-inline: 0 !important;
}
.condition-fields :deep(.qualification-input > .ant-row > .ant-col),
.condition-fields :deep(.qualification-input > .ant-row > .ant-col > .ant-row > .ant-col) {
  padding-inline: 0 !important;
}
/* batch-qual-list hands `p-2` to the value input, which lands on its wrapper and adds a second 8px */
.condition-fields :deep(.qualification-input .ant-form-item-control-input-content > .p-2) {
  padding: 0 !important;
}
/* the design system pins the chevron absolutely, so the input must reserve its room */
.condition-fields :deep(.qualification-input .ant-input-affix-wrapper > input) {
  padding-right: 20px;
  text-overflow: ellipsis;
}
</style>
