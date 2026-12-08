<template>
  <FlotoCrudContainer
    ref="listRef"
    :fetch-fn="getAuditItems"
    :scrollable="false"
    :resource-name="t('audit_trail')"
    :as-table="asTable"
    :columns="tableColumns"
    skeleton="audit"
  >
    <template v-slot:add-controls="{ refreshList, items }">
      <HistoryToolbar
        v-model:start-date="startDate"
        v-model:end-date="endDate"
        :type="type"
        :tab-options="tabOptions"
        :loading="searchLoading"
        @update:type="emit('update:type', $event)"
        @apply="refreshList"
        @clear="resetExtraFilters"
      >
        <template v-slot:filters>
          <FlotoFormItem v-if="applyComponentTypeFilter" id="type-picker" :label="t('type')">
            <FlotoDropdownPicker
              v-model="componentType"
              :allow-clear="false"
              as-input
              :options="componentTypeOptions"
            />
          </FlotoFormItem>
          <FlotoFormItem v-if="applyDiscoveryMethodFilter" id="agent-picker" :label="t('agent')">
            <FlotoDropdownPicker
              v-model="discoveryMethod"
              :allow-clear="false"
              as-input
              :options="discoveryMethodOptions"
            />
          </FlotoFormItem>
        </template>
        <template v-slot:actions>
          <ExportButton
            v-if="(items || []).length > 0"
            :button-text="t('download')"
            :header="`${t('download')}`"
            :file-name="fileName"
            :options="[
              { text: t('pdf'), value: 'pdf' },
              { text: t('excel'), value: 'excel' },
              { text: t('csv'), value: 'csv' },
            ]"
            :default-data="{ exportFormat: 'pdf' }"
            :download-fn="handleDownload"
          >
            <template v-slot:trigger>
              <MTooltip>
                <template v-slot:trigger>
                  <MButton shape="circle" variant="neutral-lighter" :shadow="false">
                    <MIcon name="download" />
                  </MButton>
                </template>
                {{ tc('download') }}
              </MTooltip>
            </template>
          </ExportButton>
        </template>
      </HistoryToolbar>
    </template>
    <template #no-data>
      <DetailEmptyState
        :icon="emptyState.icon"
        :title="t(emptyState.key)"
        :subtitle="t(`${emptyState.key}_subtitle`)"
      />
    </template>
    <template v-if="!asTable" v-slot:list-items="{ items }">
      <component :is="type === 'change_log' ? PropertyComponentProvider : 'div'" class="my-2">
        <AuditTimeline
          v-if="type === 'change_log'"
          :items="items"
          :parent-id="resourceId"
          :module-name="moduleName"
        >
          <template v-slot:action="{ item }">
            <FlotoDrawer
              :open="currentSelectedItemId === item.id"
              class="flex"
              @hide="currentSelectedItemId = null"
            >
              <template v-slot:title>
                {{ t('view_type_value', { type: tc(item.type) }) }}
              </template>
              <template v-slot:trigger>
                <FlotoAnchorLink
                  :aria-label="`${tc('view_change', 2)}`"
                  @click="currentSelectedItemId = item.id"
                >
                  <small>{{ t('view_change', 2) }}</small>
                </FlotoAnchorLink>
              </template>
              <ViweChangeLog
                :type="item.type"
                :component-id="item.componentId"
                :action-type="item.actionType"
                :component-details-id="item.jsonDataId"
                :module-name="moduleName"
              />
              <template v-slot:actions="{ hide }">
                <MButton id="done-btn" variant="default" @click="hide">
                  {{ t('done') }}
                </MButton>
              </template>
            </FlotoDrawer>
          </template>
        </AuditTimeline>
        <AuditTimeline v-else :items="items" :parent-id="resourceId" :module-name="moduleName" />
      </component>
    </template>
    <!-- modulesStore.getModuleRoute('asset-management', 'asset-movement') -->
    <template v-slot:name="{ item }">
      <td class="text-ellipsis">
        <!-- TODO: Replace with proper route once asset-management routes are migrated to admin -->
        <ResourceListTitle
          :name="item.name"
          :link="
            getModuleRoute('asset-management', 'movement-view', {
              params: { id: item.id },
            })
          "
        />
      </td>
    </template>
    <template v-slot:requesterId="{ item }">
      <td class="text-ellipsis">
        <FlotoRequesterPicker :model-value="item.requesterId" disabled placeholder="---" />
      </td>
    </template>
    <template v-slot:referenceNumber="{ item }">
      <td class="text-ellipsis">
        {{ item.referenceNumber ? item.referenceNumber : '---' }}
      </td>
    </template>
    <template v-slot:movementDate="{ item }">
      <td class="text-ellipsis">
        {{ !item.movementDate ? '---' : datetime(item.movementDate) }}
      </td>
    </template>
    <template v-slot:expectedDate="{ item }">
      <td class="text-ellipsis">
        {{ !item.expectedDate ? '---' : datetime(item.expectedDate) }}
      </td>
    </template>
    <template v-slot:returnDate="{ item }">
      <td class="text-ellipsis">
        {{ !item.returnDate ? '---' : datetime(item.returnDate) }}
      </td>
    </template>
    <template v-slot:movementType="{ item }">
      <td class="text-ellipsis">
        <AssetMovementTypePicker :model-value="item.movementType" disabled placeholder="---" />
      </td>
    </template>
    <template v-slot:statusId="{ item }">
      <td class="text-ellipsis">
        <FlotoStatusPicker
          :model-value="item.statusId"
          :module-name="Constants.ASSET_MOVEMENT"
          disabled
          placeholder="---"
        />
      </td>
    </template>
    <template v-slot:fromLocation="{ item }">
      <td class="text-ellipsis">
        <FlotoLocationPicker
          disabled
          :model-value="item.fromLocation"
          placeholder="---"
          :as-input="false"
        />
      </td>
    </template>
    <template v-slot:toLocation="{ item }">
      <td class="text-ellipsis">
        <FlotoLocationPicker
          disabled
          :model-value="item.toLocation"
          placeholder="---"
          :as-input="false"
        />
      </td>
    </template>
    <template v-slot:fromDepartment="{ item }">
      <td class="text-ellipsis">
        <FlotoDepartmentPicker
          disabled
          :model-value="item.fromDepartment"
          placeholder="---"
          :as-input="false"
        />
      </td>
    </template>
    <template v-slot:toDepartment="{ item }">
      <td class="text-ellipsis">
        <FlotoDepartmentPicker
          disabled
          :model-value="item.toDepartment"
          placeholder="---"
          :as-input="false"
        />
      </td>
    </template>
    <template v-slot:returnableType="{ item }">
      <td class="text-ellipsis">
        <AssetMovementReturnableTypePicker
          :model-value="item.returnableType"
          :type="item.movementType"
          :placeholder="disabled ? '---' : undefined"
          disabled
        />
      </td>
    </template>
    <template v-slot:vendorId="{ item }">
      <td class="text-ellipsis">
        <VendorPicker disabled :model-value="item.vendorId" placeholder="---" :as-input="false" />
      </td>
    </template>
    <template v-slot:inWarranty="{ item }">
      <td class="text-ellipsis">
        {{ item.inWarranty === true ? tc('yes') : tc('no') }}
      </td>
    </template>
    <template v-slot:repairType="{ item }">
      <td class="text-ellipsis">
        <!-- {{ item.repairType ? item.repairType : '---' }} -->
        <AssetMovementRepairTypePicker :model-value="item.repairType" placeholder="---" disabled />
      </td>
    </template>
    <template v-slot:repairCost="{ item }">
      <td class="text-ellipsis">
        {{ item.repairCost ? item.repairCost : '---' }}
      </td>
    </template>
    <template v-slot:warrantyCovered="{ item }">
      <td class="text-ellipsis">
        {{ item.warrantyCovered === true ? tc('yes') : tc('no') }}
      </td>
    </template>
    <template v-slot:replaced="{ item }">
      <td class="text-ellipsis">
        {{ item.replaced === true ? tc('yes') : tc('no') }}
      </td>
    </template>
    <template v-slot:replaceBy="{ item }">
      <td class="text-ellipsis">
        <!-- {{ item.replaceBy ? item.replaceBy : '---' }} -->
        <span v-if="item.replaceBy === 0">---</span>
        <span v-else>
          <AssetPickerDrawer
            v-if="item.replaceBy"
            :model-value="item.replaceBy"
            disabled
            placeholder="---"
            :as-input="false"
            :module-name="item.refModel"
            :fetch-fn="fetchAssetData"
          />
        </span>
      </td>
    </template>
    <template v-slot:createdTime="{ item }">
      <td class="text-ellipsis">
        {{ !item.createdTime ? '---' : datetime(item.createdTime) }}
      </td>
    </template>
    <template v-slot:executionSource="{ item }">
      <td class="text-ellipsis">
        {{ item.executionSource || '---' }}
      </td>
    </template>
    <template v-slot:wolStatus="{ item }">
      <td class="text-ellipsis">
        {{ tc(item.wolStatus) || '---' }}
      </td>
    </template>
    <template v-slot:remark="{ item }">
      <td class="text-ellipsis">
        {{ item.remark || '---' }}
      </td>
    </template>
    <template v-slot:updatedTime="{ item }">
      <td class="text-ellipsis">
        {{ !item.updatedTime ? '---' : datetime(item.updatedTime) }}
      </td>
    </template>
    <template v-slot:actions="{ item }">
      <td class="text-ellipsis">
        <div style="display: inline-flex">
          <MTooltip>
            <template v-slot:trigger>
              <MIcon
                name="eye"
                class="cursor-pointer text-primary"
                @click="openRepairHistoryDrawer(item)"
              />
            </template>
            {{ tc('view') }}
          </MTooltip>
        </div>
      </td>
    </template>
    <template v-slot:assetStartTime="{ item }">
      <td class="text-ellipsis">
        {{ !item.assetStartTime ? '---' : datetime(item.assetStartTime) }}
      </td>
    </template>
    <template v-slot:assetShutDownTime="{ item }">
      <td class="text-ellipsis">
        {{ !item.assetShutDownTime ? '---' : datetime(item.assetShutDownTime) }}
      </td>
    </template>
    <template v-slot:upTimeDuration="{ item }">
      <td class="text-ellipsis">
        {{ !item.upTimeDuration ? '---' : calculateDuration(item, 'upTimeDuration') }}
      </td>
    </template>
    <template v-slot:downTimeDuration="{ item }">
      <td class="text-ellipsis">
        {{ !item.downTimeDuration ? '---' : calculateDuration(item, 'downTimeDuration') }}
      </td>
    </template>
  </FlotoCrudContainer>
  <RepairHistoryViewDrawer
    :show="showRepairHistoryDrawer"
    :history="selectedHistory"
    @update:show="showRepairHistoryDrawer = $event"
  />
</template>

<script setup>
import { ref, computed } from 'vue'
import Constants from '@/constants'
import datetime from '@/filters/datetime'
import duration from '@/filters/duration'
import AssetMovementRepairTypePicker from '@components/data-picker/asset-movement-repair-type-picker.vue'
import AssetPickerDrawer from '@components/data-picker/asset-picker-drawer.vue'
import { searchAssetsApi } from '@modules/asset/asset-api'
import ViweChangeLog from './view-change-log.vue'
import AuditTimeline from '@components/audit/audit-timeline.vue'
import ResourceListTitle from '@components/resource/resource-list-title.vue'
import AssetMovementTypePicker from '@components/data-picker/asset-movement-type-picker.vue'
import MovementStatusPicker from '@components/data-picker/movement-status-picker.vue'
import PropertyComponentProvider from '../propery-component-list/property-component-provider.vue'
import AssetMovementReturnableTypePicker from '@components/data-picker/asset-movement-returnable-type-picker.vue'
import VendorPicker from '@components/data-picker/vendor-picker.vue'
import RepairHistoryViewDrawer from './repair-history-view-drawer.vue'
import HistoryToolbar, { getDefaultHistoryDateRange } from './history-toolbar.vue'
import { getEncryptedPassword } from '@utils/password'
import { downloadApi } from '@src/modules/reports/reports-api'
import ExportButton from '@modules/reports/components/export-button.vue'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@data/qualification'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useI18n } from '@/composables/useI18n'
import DetailEmptyState from '@/components/detail-empty-state/detail-empty-state.vue'
import { useModulesStore } from '@/state/modulesStore'

defineOptions({
  name: 'HistoryListContainer',
})

const props = defineProps({
  resourceId: { type: Number, required: true },
  moduleName: { type: String, required: true },
  fetchFn: { type: Function, default: undefined },
  type: { type: String, required: true },
  applyComponentTypeFilter: { type: Boolean, default: false },
  applyDiscoveryMethodFilter: { type: Boolean, default: false },
  isSnmpAsset: { type: Boolean, default: false },
  isMobileDeviceAsset: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  tabOptions: { type: Array, default: () => [] },
})

const emit = defineEmits(['update:type'])

const { t, tc, __t } = useI18n()
const { getModuleRoute } = useModulesStore()
const { attachmentPassword } = usePreferenceComputed()
const showRepairHistoryDrawer = ref(false)
const selectedHistory = ref(null)

// Refs
const listRef = ref(null)
const currentSelectedItemId = ref(null)
const searchLoading = ref(false)
const componentType = ref('hardware')
const discoveryMethod = ref('all')

const defaultRange = getDefaultHistoryDateRange(props.type)
const startDate = ref(defaultRange.startDate)
const endDate = ref(defaultRange.endDate)

// Options
const componentTypeOptions = computed(() => [
  { text: tc('hardware'), key: 'hardware' },
  ...(!props.isSnmpAsset ? [{ text: tc('software'), key: 'software' }] : []),
  ...(!props.isSnmpAsset && !props.isMobileDeviceAsset ? [{ text: tc('user'), key: 'user' }] : []),
])

const discoveryMethodOptions = computed(() => [
  { text: __t('all'), key: 'all' },
  { text: __t('agent_less'), key: 'agent_less' },
  { text: __t('agent_based'), key: 'agent_based' },
])

const EMPTY_STATES = {
  audit_trail: { icon: 'lucide-history', key: 'no_audit_trail_found' },
  change_log: { icon: 'file-text', key: 'no_change_logs_found' },
  scan_history: { icon: 'scan-line', key: 'no_scan_history_found' },
  wol_history: { icon: 'zap', key: 'no_wol_history_found' },
  movement_history: { icon: 'asset-movement', key: 'no_movement_history_found' },
  repair_history: { icon: 'settings-tool', key: 'no_repair_history_found' },
  asset_utilization_history: { icon: 'lucide-activity', key: 'no_utilization_history_found' },
}

// Computed properties

const emptyState = computed(() => EMPTY_STATES[props.type] || EMPTY_STATES.audit_trail)

const asTable = computed(() => {
  return (
    ['movement_history', 'repair_history', 'wol_history', 'asset_utilization_history'].indexOf(
      props.type
    ) >= 0
  )
})

const tableColumns = computed(() => {
  if (props.type === 'movement_history') {
    return [
      { name: `${t('id')}`, key: 'name' },
      {
        name: `${tc('requester')}`,
        key: 'requesterId',
      },
      {
        name: `${tc('movement_date')}`,
        key: 'movementDate',
      },
      {
        name: `${tc('movement_type')}`,
        key: 'movementType',
      },
      {
        name: `${tc('movement_status')}`,
        key: 'statusId',
      },
      {
        name: `${tc('from_location')}`,
        key: 'fromLocation',
      },
      {
        name: `${tc('to_location')}`,
        key: 'toLocation',
      },
      {
        name: `${tc('from_department')}`,
        key: 'fromDepartment',
      },
      {
        name: `${tc('to_department')}`,
        key: 'toDepartment',
      },
      {
        name: `${tc('returnable_type')}`,
        key: 'returnableType',
      },
    ]
  }
  if (props.type === 'repair_history') {
    return [
      {
        name: `${tc('requester')}`,
        key: 'requesterId',
      },
      {
        name: `${tc('reference_number')}`,
        key: 'referenceNumber',
      },
      {
        name: `${tc('vendor')}`,
        key: 'vendorId',
      },
      {
        name: `${tc('sent_date')}`,
        key: 'movementDate',
      },
      {
        name: `${tc('expected_return_date')}`,
        key: 'expectedDate',
      },
      {
        name: `${tc('in_warranty')}`,
        key: 'inWarranty',
      },
      {
        name: `${tc('return_date')}`,
        key: 'returnDate',
      },
      {
        name: `${tc('repair_type')}`,
        key: 'repairType',
      },
      {
        name: `${tc('repair_cost')}`,
        key: 'repairCost',
      },
      {
        name: `${tc('warranty_covered')}`,
        key: 'warrantyCovered',
      },
      {
        name: `${tc('replaced')}`,
        key: 'replaced',
      },
      {
        name: `${tc('replaced_by')}`,
        key: 'replaceBy',
      },
      {
        name: `${tc('action')}`,
        key: 'actions',
      },
    ]
  }
  if (props.type === 'wol_history') {
    return [
      {
        name: `${tc('history_date')}`,
        key: 'createdTime',
      },
      {
        name: `${tc('source')}`,
        key: 'executionSource',
      },
      {
        name: `${tc('wol_status')}`,
        key: 'wolStatus',
      },
      {
        name: `${tc('wol_remarks')}`,
        key: 'remark',
      },
      {
        name: `${tc('last_updated_date')}`,
        key: 'updatedTime',
      },
    ]
  }
  if (props.type === 'asset_utilization_history') {
    return [
      {
        name: `${tc('systme_startup_time')}`,
        key: 'assetStartTime',
      },
      {
        name: `${tc('system_shutdown_time')}`,
        key: 'assetShutDownTime',
      },
      {
        name: `${tc('up_time_duration')}`,
        key: 'upTimeDuration',
      },
      {
        name: `${tc('down_time_duration')}`,
        key: 'downTimeDuration',
      },
      {
        name: `${tc('last_updated_date')}`,
        key: 'updatedTime',
      },
    ]
  }
  return []
})

const historyTabModuleName = computed(() => {
  return {
    movement_history: Constants.ASSET_MOVEMENT,
    repair_history: Constants.ASSET_REPAIR_HISTORY,
    wol_history: Constants.WOL_HISTORY,
    asset_utilization_history: Constants.ASSET_USAGE_DETAILS,
    change_log: Constants.ASSET_CHANGE_LOG,
    scan_history: Constants.ASSET_SCAN_AUDIT,
    audit_trail: Constants.AUDIT,
  }
})

const fileName = computed(() => {
  let name = ''
  if (props.type === 'movement_history') {
    name = `${t('movement_history')}`
  }

  if (props.type === 'repair_history') {
    name = `${t('repair_history')}`
  }

  if (props.type === 'wol_history') {
    name = `${tc('wol_history')}`
  }

  if (props.type === 'asset_utilization_history') {
    name = `${tc('asset_utilization_history')}`
  }

  if (props.type === 'change_log') {
    name = `${tc('change_log')}`
  }

  if (props.type === 'scan_history') {
    name = `${tc('scan_history')}`
  }

  if (props.type === 'audit_trail') {
    name = `${t('title_audit_trail', { title: tc(props.moduleName) })}`
  }

  return name
})

// Methods
function fetchAssetData(moduleName, searchCriterias, limit, offset) {
  return searchAssetsApi(moduleName, searchCriterias, limit, offset)
}

// The toolbar resets the dates itself; these two live here.
function resetExtraFilters() {
  componentType.value = 'hardware'
  discoveryMethod.value = 'all'
}

function getAuditItems(limit, offset) {
  searchLoading.value = true
  if (props.fetchFn) {
    return props
      .fetchFn(
        {
          startDate: startDate.value,
          endDate: endDate.value,
          ...(props.applyComponentTypeFilter ? { componentType: componentType.value } : {}),
          ...(props.applyDiscoveryMethodFilter ? { discoveryMethod: discoveryMethod.value } : {}),
        },
        props.moduleName,
        props.resourceId,
        limit,
        offset
      )
      .finally(() => (searchLoading.value = false))
  } else {
    throw new Error('no fetch function found')
  }
}

function refresh() {
  listRef.value.refresh()
}

function openRepairHistoryDrawer(item) {
  selectedHistory.value = item
  showRepairHistoryDrawer.value = true
}

function calculateDuration(item, key) {
  const value = item && item[key]
  if (!value) {
    return '---'
  }
  return duration(value, undefined, false)
}

function getAvailableAttachmentPassword(data) {
  const availableAttachmentPassword = data.protectedPassword
    ? getEncryptedPassword(data.protectedPassword)
    : getEncryptedPassword(attachmentPassword.value)
  return data.enabled ? availableAttachmentPassword : ''
}

function handleDownload(data) {
  const requestData = {}
  requestData.model = historyTabModuleName.value[props.type]
  requestData.exportFormat = data.exportFormat
  requestData.enabled = data.enabled
  requestData.attachmentPassword = getAvailableAttachmentPassword(data)
  requestData.auditExportDataRest = {
    refModel: props.moduleName,
    refId: props.resourceId,
    ...(props.type === 'change_log' ? { componentType: componentType.value } : {}),
    startDate: startDate.value,
    endDate: endDate.value,
  }

  if (props.type === 'scan_history' && discoveryMethod.value && discoveryMethod.value !== 'all') {
    const quals = []
    quals.push(
      buildRelationalQualificationStructure(
        'discoveryMethod',
        'in',
        [discoveryMethod.value],
        'enum',
        'db'
      )
    )
    requestData.qualification = buildFlatQualificationStructure(quals)
  }
  return downloadApi(props.moduleName, requestData)
}

// Expose methods
defineExpose({
  refresh,
})
</script>
