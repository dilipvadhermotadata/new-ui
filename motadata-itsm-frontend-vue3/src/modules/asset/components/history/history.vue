<template>
  <div class="flex flex-col flex-1 overflow-x-hidden">
    <!-- Baseline / variance history have their own tables, so they swap in for
         the audit list container while keeping the same type picker. -->
    <template v-if="isBaselineHistoryTab">
      <HistoryToolbar
        v-model:start-date="startDate"
        v-model:end-date="endDate"
        :type="currentTab"
        :tab-options="tabOptions"
        @update:type="currentTab = $event"
        @apply="historyTabRef?.refresh()"
      />
      <component
        :is="currentTab === 'baseline_history' ? BaselineHistoryTab : VarianceHistoryTab"
        ref="historyTabRef"
        :key="currentTab"
        :resource-id="resource.id"
        :start-date="startDate"
        :end-date="endDate"
      />
    </template>
    <HistoryListContainer
      v-else
      :key="currentTab"
      v-model:type="currentTab"
      :tab-options="tabOptions"
      :module-name="moduleName"
      :fetch-fn="fetchFn(currentTab)"
      :apply-component-type-filter="currentTab === 'change_log'"
      :is-snmp-asset="isSnmpAsset"
      :is-mobile-device-asset="isMobileDeviceAsset"
      v-bind="$attrs"
      :apply-discovery-method-filter="currentTab === 'scan_history'"
    />
  </div>
</template>

<script>
// Injection key detail.vue uses to ask this tab to open on a given history type.
export const ASSET_HISTORY_TYPE_KEY = Symbol('assetHistoryType')
</script>
<script setup>
import { ref, computed, inject } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import { getAuditApi } from '@components/audit/api.js'
import HistoryListContainer from './history-list-container.vue'
import HistoryToolbar, { getDefaultHistoryDateRange } from './history-toolbar.vue'
import BaselineHistoryTab from '../baseline/baseline-history-tab/baseline-history-tab.vue'
import VarianceHistoryTab from '../baseline/variance-history-tab/variance-history-tab.vue'
import {
  getScanHistoryApi,
  getChangeLogApi,
  getAssetMovementAndRepairHistoryApi,
  getWolHistoryApi,
  getgetAssetUtilizationHistoryApi,
} from '../../asset-api'
import {
  COMPUTER_PROPERTY_GROUP,
  MOBILE_DEVICE_PROPERTY_GROUP,
  CLOUD_DATABASE_COMPONENT,
  STORAGE_BUCKET_COMPONENT,
  APPLICATION_PROPERTY_GROUP,
} from '../../helpers/asset'

defineOptions({ name: 'History' })

const props = defineProps({
  moduleName: { type: String, required: true },
  assetConfigInfo: { type: Object, required: true },
  resource: { type: Object, required: true },
  // Baseline/variance history only make sense while the Baseline tab exists.
  showBaselineHistory: { type: Boolean, default: false },
})

const { t, tc } = useI18n()
const BASELINE_HISTORY_TABS = ['baseline_history', 'variance_history']
const requestedHistoryType = inject(ASSET_HISTORY_TYPE_KEY, null)
const currentTab = ref('audit_trail')
if (requestedHistoryType?.value) {
  currentTab.value = requestedHistoryType.value
  requestedHistoryType.value = null
}
const isBaselineHistoryTab = computed(() => BASELINE_HISTORY_TABS.includes(currentTab.value))
const historyTabRef = ref(null)
const defaultRange = getDefaultHistoryDateRange('baseline_history')
const startDate = ref(defaultRange.startDate)
const endDate = ref(defaultRange.endDate)

const isSnmpAsset = computed(() => props.assetConfigInfo.discoveryDeviceProtocol === 'snmp')
const isMobileDeviceAsset = computed(() =>
  (props.assetConfigInfo.property || []).includes('mobile_device_property_group')
)

const allowChangeLog = computed(() => {
  return (
    (props.assetConfigInfo.property || []).indexOf(COMPUTER_PROPERTY_GROUP) >= 0 ||
    (props.assetConfigInfo.component || []).indexOf(STORAGE_BUCKET_COMPONENT) >= 0 ||
    (props.assetConfigInfo.component || []).indexOf(CLOUD_DATABASE_COMPONENT) >= 0 ||
    (props.assetConfigInfo.property || []).indexOf(MOBILE_DEVICE_PROPERTY_GROUP) >= 0 ||
    isSnmpAsset.value
  )
})

const allowScanHistory = computed(() => {
  return (
    allowChangeLog.value ||
    (props.assetConfigInfo.property || []).indexOf(APPLICATION_PROPERTY_GROUP) >= 0
  )
})

const allTabs = computed(() => {
  let tabs = [{ title: tc('audit_trail'), key: 'audit_trail' }]
  if (allowChangeLog.value) {
    tabs = tabs.concat([{ title: tc('change_log', 2), key: 'change_log' }])
  }
  if (allowScanHistory.value) {
    tabs = tabs.concat([{ title: tc('scan_history'), key: 'scan_history' }])
  }
  if (
    props.assetConfigInfo.discoveryDeviceProtocol === 'wmi' &&
    props.moduleName !== Constants.CMDB
  ) {
    tabs = tabs.concat([{ title: tc('wol_history'), key: 'wol_history' }])
  }
  if (
    [Constants.ASSET_SOFTWARE, Constants.ASSET_CONSUMABLE, Constants.CMDB].indexOf(
      props.moduleName
    ) === -1
  ) {
    tabs = tabs.concat([
      { title: `${t('movement_history')}`, key: 'movement_history' },
      { title: `${t('repair_history')}`, key: 'repair_history' },
    ])
  }
  const hideUtilization =
    props.resource &&
    (props.moduleName !== 'asset_hardware' ||
      (props.moduleName === 'asset_hardware' &&
        props.resource.origin !== 'agent' &&
        (!props.resource.agentActiveStatus ||
          (props.resource.agentActiveStatus &&
            props.resource.agentActiveStatus === 'not_applicable'))))
  if (!hideUtilization) {
    tabs = tabs.concat([
      {
        title: tc('asset_utilization_history'),
        key: 'asset_utilization_history',
      },
    ])
  }
  if (props.showBaselineHistory) {
    tabs = tabs.concat([
      { title: tc('baseline_history'), key: 'baseline_history' },
      { title: tc('variance_history'), key: 'variance_history' },
    ])
  }
  return tabs
})

const tabOptions = computed(() => allTabs.value.map((tab) => ({ text: tab.title, key: tab.key })))

function fetchFn(tabKey) {
  if (tabKey === 'audit_trail') return getAdit
  if (tabKey === 'scan_history') return getScanHistory
  if (tabKey === 'change_log') return getChangeLog
  if (tabKey === 'movement_history') return getMovementHistory
  if (tabKey === 'repair_history') return getRepairHistory
  if (tabKey === 'wol_history') return getWolHistory
  if (tabKey === 'asset_utilization_history') return getAssetUtilizationHistory
}

function getAdit(qual, moduleName, refId, limit, offset) {
  return getAuditApi(qual, moduleName, refId, limit, offset)
}
function getScanHistory(qual, moduleName, refId, limit, offset) {
  return getScanHistoryApi(moduleName, qual, refId, limit, offset)
}
function getChangeLog(qual, _, refId, limit, offset) {
  return getChangeLogApi(qual, refId, limit, offset)
}
function getMovementHistory(qual, moduleName, refId, limit, offset) {
  return getAssetMovementAndRepairHistoryApi(qual, moduleName, refId, 'history', limit, offset)
}
function getRepairHistory(qual, moduleName, refId, limit, offset) {
  return getAssetMovementAndRepairHistoryApi(qual, moduleName, refId, 'repair', limit, offset)
}
function getWolHistory(qual, _, refId, limit, offset) {
  return getWolHistoryApi(qual, refId, limit, offset)
}
function getAssetUtilizationHistory(qual, _, refId, limit, offset) {
  return getgetAssetUtilizationHistoryApi(qual, refId, limit, offset)
}
</script>
