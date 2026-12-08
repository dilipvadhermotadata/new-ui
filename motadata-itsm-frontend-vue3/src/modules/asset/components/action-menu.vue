<template>
  <FlotoActionMenuWrapper ref="actionMenuWrapper">
    <MDropdown
      v-if="!disabled"
      ref="dropdownMenu"
      @show="handleShow"
      :open="dropdownOpen"
      @openChange="handleDropdownVisibleChange"
    >
      <template v-slot:trigger>
        <MButton
          id="action-btn"
          variant="neutral-lighter"
          class="!p-0 flex!"
          :aria-label="t('more_actions')"
        >
          <MIcon name="lucide-more-vertical" class="text-light" size="xl" />
        </MButton>
      </template>
      <template v-slot:menu>
        <MMenu ref="menuContainerRef" class="action-menu p-1-5" :selectable="false">
          <div v-if="hasActionsGroup" class="action-menu-group">{{ t('actions') }}</div>

          <MMenuItem
            v-if="showAskForApproval"
            id="ask-for-approval"
            @click="handleMenuClick(openApprovalDrawer)"
          >
            <div id="action-menu-child">
              <MIcon name="my-approval" class="action-menu-icon" />
              <span class="ml-1 action-menu-text">{{ t('ask_for_approval') }}</span>
            </div>
          </MMenuItem>
          <MMenuItem v-if="showAddBarcode">
            <ChangeBarcode
              :module-name="moduleName"
              :asset="asset"
              @submit="$emit('update', $event)"
              @refresh="$emit('refresh')"
              @trigger="hide"
            >
              <template v-slot:trigger>
                <div id="action-menu-child">
                  <MIcon name="barcode" class="action-menu-icon" />
                  <span class="ml-1 action-menu-text">
                    {{ t('add_barcode') }}
                  </span>
                </div>
              </template>
            </ChangeBarcode>
          </MMenuItem>
          <MMenuItem v-if="showGenerateQrCode">
            <GenerateQrCode
              :module-name="moduleName"
              :handle-generate-qrcode="handleGenerateQrcode"
              @trigger="hide"
            />
          </MMenuItem>
          <MMenuItem v-if="showSyncWarranty">
            <SyncWarranty
              :asset-id="asset.id"
              :module-name="moduleName"
              :handle-sync-warranty="handleSyncWarranty"
              @trigger="hide"
            />
          </MMenuItem>
          <MMenuItem v-if="showScanNow">
            <ScanNow
              :resource-id="asset.id"
              :module-name="moduleName"
              :asset="asset"
              :update-api="updateApi"
              @trigger="hide"
            />
          </MMenuItem>
          <!-- A scan setting, so it belongs beside Scan Now rather than under
               "Remote" — that heading stood alone over it whenever RDP was off. -->
          <MMenuItem v-if="showExcludeFromScan">
            <ExcludeIncludeFromScan
              :resource-id="asset.id"
              :module-name="moduleName"
              :asset="asset"
              @trigger="hide"
              @done="handleExcludeIncludeAction"
            />
          </MMenuItem>
          <MMenuItem v-if="showRunVarianceDetection">
            <RunVarianceDetection
              :resource-id="asset.id"
              :module-name="moduleName"
              bind-shortcut
              @trigger="hide"
              @done="handleVarianceDetection"
            />
          </MMenuItem>

          <div v-if="showPowerSeparator" class="action-menu-separator" />
          <div v-if="hasPowerGroup" class="action-menu-group">{{ t('power') }}</div>

          <template v-if="showSystemActions">
            <MMenuItem v-for="i in systemActions" :key="i.action">
              <SystemAction
                :resource-id="asset.id"
                :module-name="moduleName"
                :asset="asset"
                :icon-name="i.icon"
                :system-action="i.action"
                :label-key="i.label || ''"
                @trigger="hide"
              />
            </MMenuItem>
          </template>
          <MMenuItem v-if="showWakeUpNow">
            <WakeUpNow :resource-id="asset.id" :module-name="moduleName" @trigger="hide" />
          </MMenuItem>

          <div v-if="showRemoteSeparator" class="action-menu-separator" />
          <div v-if="hasRemoteGroup" class="action-menu-group">{{ t('remote') }}</div>

          <MMenuItem v-if="showRemoteDesktop">
            <RemoteDesktop
              :resource-id="asset.id"
              :module-name="moduleName"
              bind-shortcut
              :handle-remote-dasktop-action="handleRemoteDasktopAction"
              @trigger="hide"
            />
          </MMenuItem>

          <div v-if="showHistorySeparator" class="action-menu-separator" />
          <div v-if="hasHistoryGroup" class="action-menu-group">{{ tc('history') }}</div>

          <MMenuItem v-if="showRemoteDesktop">
            <FlotoAnchorLink
              :aria-label="`${tc('rdp_history')}`"
              @click="handleMenuClick(() => (showRdpHistoryDrawer = true))"
            >
              <MIcon name="history" class="action-menu-icon" />
              <span class="ml-1 action-menu-text">
                {{ __tc('rdp_history') }}
              </span>
            </FlotoAnchorLink>
          </MMenuItem>
          <MMenuItem v-if="showReconcile">
            <FlotoAnchorLink
              :aria-label="tc('reconcile')"
              @click="handleMenuClick(() => (showReconcileDrawer = true))"
            >
              <MIcon name="merge" class="action-menu-icon" />
              <span class="ml-1 action-menu-text">
                {{ tc('reconcile') }}
              </span>
            </FlotoAnchorLink>
          </MMenuItem>
          <MMenuItem
            v-if="showOwnershipHistory"
            id="used-by-history"
            @click="handleMenuClick(() => (showUsedByHistoryDrawer = true))"
          >
            <div id="action-menu-child">
              <MIcon name="history" class="action-menu-icon" />
              <span class="ml-1 action-menu-text">{{ t('used_by_history') }}</span>
            </div>
          </MMenuItem>
          <MMenuItem
            v-if="showOwnershipHistory"
            id="location-history"
            @click="handleMenuClick(() => (showLocationHistoryDrawer = true))"
          >
            <div id="action-menu-child">
              <MIcon name="history" class="action-menu-icon" />
              <span class="ml-1 action-menu-text">{{ t('location_history') }}</span>
            </div>
          </MMenuItem>
          <MMenuItem v-if="showActionHistory">
            <FlotoAnchorLink
              :aria-label="`${t('action_history')}`"
              @click="handleMenuClick(() => (showActionHistoryDrawer = true))"
            >
              <MIcon name="history" class="action-menu-icon" />
              <span class="ml-1 action-menu-text">
                {{ t('action_history') }}
              </span>
            </FlotoAnchorLink>
          </MMenuItem>

          <div v-if="showWorkflowSeparator" class="action-menu-separator" />
          <div class="action-menu-group">{{ t('workflow') }}</div>

          <MMenuItem
            id="status-transition"
            @click="handleMenuClick(() => (showStatusTransitionDrawer = true))"
          >
            <div id="action-menu-child">
              <MIcon name="exchange" class="action-menu-icon" />
              <span class="ml-1 action-menu-text">{{ t('status_transition') }}</span>
            </div>
          </MMenuItem>

          <div v-if="showRecordSeparator" class="action-menu-separator" />
          <div v-if="hasRecordGroup" class="action-menu-group">{{ t('record') }}</div>

          <MMenuItem v-if="showArchive">
            <Archive
              :resource-id="asset.id"
              :module-name="moduleName"
              :asset-origin="asset.origin"
              is-detail
              bind-shortcut
              @trigger="hide"
              @done="handleArchive"
            />
          </MMenuItem>
          <MMenuItem v-if="showPrint">
            <Print
              :asset-type-id="asset.assetTypeId"
              :ci-type-id="asset.ciTypeId"
              :resource-id="asset.id"
              :module-name="moduleName"
              @trigger="hide"
            />
          </MMenuItem>
        </MMenu>
      </template>
    </MDropdown>

    <!-- External drawers/components -->
    <ApprovalAction
      :show="showApprovalDrawer"
      :module-name="moduleName"
      :parent-id="asset.id"
      :resource-name="moduleName === Constants.CMDB ? asset.ciName : asset.name"
      @update:show="showApprovalDrawer = $event"
      @done="handleApprovalDone"
    />

    <UsedByHistoryDrawer
      :show="showUsedByHistoryDrawer"
      :asset="asset"
      :module-name="moduleName"
      @update:show="showUsedByHistoryDrawer = $event"
      @trigger="hide"
    />
    <LocationHistoryDrawer
      :show="showLocationHistoryDrawer"
      :asset="asset"
      :module-name="moduleName"
      @update:show="showLocationHistoryDrawer = $event"
      @trigger="hide"
    />
    <RdpHistory
      :show="showRdpHistoryDrawer"
      :resource-id="asset.id"
      :asset="asset"
      :module-name="moduleName"
      bind-shortcut
      @update:show="showRdpHistoryDrawer = $event"
      @trigger="hide"
    />
    <ReconcileDrawer
      :show="showReconcileDrawer"
      :module-name="moduleName"
      :asset="asset"
      @update:show="showReconcileDrawer = $event"
      @refresh="$emit('refresh')"
      @trigger="hide"
    />
    <ActionHistoryDrawer
      :show="showActionHistoryDrawer"
      :asset="asset"
      :module-name="moduleName"
      @update:show="showActionHistoryDrawer = $event"
      @trigger="hide"
    />
    <TransitionDrawer
      :show="showStatusTransitionDrawer"
      :resource="asset"
      :resource-name="moduleName === Constants.CMDB ? asset.ciName : asset.name"
      :module-name="moduleName"
      type="status"
      @update:show="showStatusTransitionDrawer = $event"
    />
  </FlotoActionMenuWrapper>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import Bus from '@utils/emitter'
import Constants from '@/constants'
import { useAuthComputed } from '@/state/auth/helpers'
import { useAssetTypeComputed } from '@/state/asset-type/helpers'
import { useCiTypeComputed } from '@/state/ci-type/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { customFieldAttributesTypePrefix } from '@modules/asset/helpers/asset-custom-fields'
import ApprovalAction from '@components/approval/approval-action.vue'
import { gotToPrint } from '@utils/qrcode'
import { successToast, errorToast } from '@motadata/ui'
import { establishRDPSessionApi, syncWarrantyApi, updateEoslDataApi } from '../asset-api'
import Print from './action-menu-items/print.vue'
// import PrintQrCode from './action-menu-items/print-qr-code.vue'
import Archive from './action-menu-items/archive.vue'
import RemoteDesktop from './action-menu-items/remote-desktop.vue'
import RdpHistory from './action-menu-items/rdp-history.vue'
import ChangeBarcode from './action-menu-items/change-barcode.vue'
import ReconcileDrawer from './action-menu-items/reconcile.vue'
import UsedByHistoryDrawer from './action-menu-items/used-by-history-drawer.vue'
import ActionHistoryDrawer from './action-menu-items/action-history-drawer.vue'
import LocationHistoryDrawer from './action-menu-items/location-history-drawer.vue'
import TransitionDrawer from '@components/transition/transition-drawer.vue'
import ExcludeIncludeFromScan from './action-menu-items/exclude-include-from-scan.vue'
import ScanNow from './action-menu-items/scan-now.vue'
import WakeUpNow from './action-menu-items/wake-up-now.vue'
import RunVarianceDetection from './action-menu-items/run-variance-detection.vue'
import GenerateQrCode from './action-menu-items/generate-qrcode.vue'
import SyncWarranty from './action-menu-items/sync-warranty.vue'
import SystemAction from './action-menu-items/system-action.vue'
import { COMPUTER_PROPERTY_GROUP, MOBILE_DEVICE_PROPERTY_GROUP } from './../helpers/asset'
import { isAvailableRDP } from './../helpers/asset-type'
import { findValueObject, findValuePath, flattenRecursive } from '@data/recursive'
import { getAssetTypeSystemName } from '@modules/asset/helpers/asset-type'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'ActionMenu',
})

// Props
const props = defineProps({
  moduleName: { type: String, required: true },
  asset: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  updateApi: { type: Function, default: undefined },
  assetConfigInfo: { type: Object, required: true },
})

// Emits
const emit = defineEmits(['update', 'refresh', 'approval-changed', 'variance-detection', 'archive'])

// Composables
const assetTypeComputed = useAssetTypeComputed()
const ciTypeComputed = useCiTypeComputed()
const { tenantPrefrences, myAllowedModules } = usePreferenceComputed()
const { t, tc, __tc } = useI18n()

// Template refs
const actionMenuWrapper = ref(null)
const dropdownMenu = ref(null)
const menuContainerRef = ref(null)

// Controlled dropdown open state (align with ticket action menu)
const dropdownOpen = ref(false)

// Reactive data
const showVarianceDetection = ref(false)
const showApprovalDrawer = ref(false)
const showUsedByHistoryDrawer = ref(false)
const showLocationHistoryDrawer = ref(false)
const showRdpHistoryDrawer = ref(false)
const showReconcileDrawer = ref(false)
const showActionHistoryDrawer = ref(false)
const showStatusTransitionDrawer = ref(false)
// Constants
// `action` is the backend verb sent in the URL path (POST /hardware_asset/<action>/<id>).
// `label` is an optional i18n key for the displayed text; when present it overrides the
// default (which is `action`). The reboot entry sends `restart` to satisfy the backend
// enum while keeping the user-facing "Reboot" label. See Bug 41929.
const systemActions = [
  { action: 'lock', icon: 'lock-alt' },
  { action: 'restart', label: 'reboot', icon: 'undo' },
  { action: 'shutdown', icon: 'power-off' },
  { action: 'sleep', icon: 'moon' },
]
// handlers not needed when using controlled show flags
// Computed properties
const availableRemoteDesktop = computed(() => {
  const types = assetTypeComputed.assetTypes?.value || []
  return isAvailableRDP(types, props.asset?.assetTypeId) && !!props.asset?.ipAddress
})

const hasCreateApprovalPermission = computed(() => {
  const allowed = myAllowedModules.value || []
  return allowed.includes(`${props.moduleName}.create.approval`)
})

const allowScanAndChangeLog = computed(() => {
  return (
    ((props.assetConfigInfo.property || []).indexOf(COMPUTER_PROPERTY_GROUP) >= 0 ||
      (props.assetConfigInfo.property || []).indexOf(MOBILE_DEVICE_PROPERTY_GROUP) >= 0 ||
      props.assetConfigInfo.discoveryDeviceProtocol === 'snmp') &&
    !isChromeBook.value
  )
})

const isChromeBook = computed(() => {
  const typePrefix = customFieldAttributesTypePrefix(props.moduleName)
  const collection =
    assetTypeComputed[`${typePrefix}Types`]?.value ||
    ciTypeComputed[`${typePrefix}Types`]?.value ||
    []
  const assetTypeId = props.asset?.[`${typePrefix}TypeId`]

  const item = findValueObject(collection || [], assetTypeId)

  return item && item.systemName === getAssetTypeSystemName.chromebook_laptop
})

const allowAskForApproval = computed(() => {
  return (
    [Constants.ASSET_HARDWARE, Constants.CMDB, Constants.ASSET_NON_IT].indexOf(props.moduleName) >=
      0 && !props.disabled
  )
})

const flatCITypes = computed(() => {
  return flattenRecursive(ciTypeComputed.ciTypes?.value || [])
})

const allowSyncWarrantyForCmdb = computed(() => {
  const ciTypeName = getCITypeSystemNameById(props.asset?.ciTypeId)
  const ciTypes = ciTypeComputed.ciTypes?.value || []
  const ciTypeFullPath = findValuePath(ciTypes, ciTypeName, 'children', 'systemName') || []
  return ciTypeFullPath.indexOf('Hardware') >= 0
})

// Each item's condition is lifted to a named flag so the group headings and
// separators can be driven off them, the way ticket's menu does.
const isHardware = computed(() => props.moduleName === Constants.ASSET_HARDWARE)
const isCmdb = computed(() => props.moduleName === Constants.CMDB)
const isCloudDiscovered = computed(
  () => ['aws', 'azure'].indexOf(props.assetConfigInfo.discoveryDeviceProtocol) >= 0
)
const isPhysicalRecord = computed(
  () => [Constants.ASSET_CONSUMABLE, Constants.CMDB].indexOf(props.moduleName) === -1
)
const hasAgent = computed(
  () =>
    isHardware.value &&
    (props.asset.origin === 'agent' ||
      (!!props.asset.agentActiveStatus && props.asset.agentActiveStatus !== 'not_applicable'))
)

const showAskForApproval = computed(
  () => allowAskForApproval.value && hasCreateApprovalPermission.value
)
const showAddBarcode = computed(() => !props.asset.barCode && isPhysicalRecord.value)
const showGenerateQrCode = computed(
  () => tenantPrefrences.value.qrCodeSupport && !props.asset.inReview && isPhysicalRecord.value
)
const showSyncWarranty = computed(
  () => isHardware.value || (isCmdb.value && allowSyncWarrantyForCmdb.value)
)
const showScanNow = computed(
  () =>
    !props.disabled &&
    allowScanAndChangeLog.value &&
    !props.asset.excludedFromScan &&
    !isCloudDiscovered.value
)
const showRunVarianceDetection = computed(
  () =>
    !props.disabled &&
    isHardware.value &&
    (props.asset.underChangeControl === true || showVarianceDetection.value === true)
)
const showSystemActions = computed(() => hasAgent.value)
const showWakeUpNow = computed(
  () => !isCmdb.value && props.assetConfigInfo.discoveryDeviceProtocol === 'wmi'
)
const showExcludeFromScan = computed(
  () => !props.disabled && allowScanAndChangeLog.value && !isCloudDiscovered.value
)
const showRemoteDesktop = computed(() => !isCmdb.value && availableRemoteDesktop.value)
const showReconcile = computed(() => isHardware.value && props.asset.origin !== 'purchase')
const showOwnershipHistory = computed(
  () =>
    [Constants.ASSET_HARDWARE, Constants.ASSET_NON_IT, Constants.CMDB].indexOf(props.moduleName) >=
    0
)
const showActionHistory = computed(() => isHardware.value && props.asset.origin === 'agent')
const showArchive = computed(
  () => !props.disabled && !props.asset.ciInReview && !props.asset.inReview
)
const showPrint = computed(() => !props.asset.inReview)

const hasActionsGroup = computed(
  () =>
    showAskForApproval.value ||
    showAddBarcode.value ||
    showGenerateQrCode.value ||
    showSyncWarranty.value ||
    showScanNow.value ||
    showExcludeFromScan.value ||
    showRunVarianceDetection.value
)
const hasPowerGroup = computed(() => showSystemActions.value || showWakeUpNow.value)
const hasRemoteGroup = computed(() => showRemoteDesktop.value)
const hasHistoryGroup = computed(
  () =>
    showRemoteDesktop.value ||
    showReconcile.value ||
    showOwnershipHistory.value ||
    showActionHistory.value
)
const hasRecordGroup = computed(() => showArchive.value || showPrint.value)

// Each separator asks whether anything precedes it, so a trimmed menu never
// opens with a stray rule. Workflow has no flag of its own: status transition is
// offered for every asset, so that group and the Record rule below it always render.
const showPowerSeparator = computed(() => hasPowerGroup.value && hasActionsGroup.value)
const showRemoteSeparator = computed(
  () => hasRemoteGroup.value && (hasActionsGroup.value || hasPowerGroup.value)
)
const showHistorySeparator = computed(
  () =>
    hasHistoryGroup.value && (hasActionsGroup.value || hasPowerGroup.value || hasRemoteGroup.value)
)
const showWorkflowSeparator = computed(
  () =>
    hasActionsGroup.value || hasPowerGroup.value || hasRemoteGroup.value || hasHistoryGroup.value
)
const showRecordSeparator = computed(() => hasRecordGroup.value)

// Methods
const handleShow = () => {
  actionMenuWrapper.value?.updateMenuItems(menuContainerRef.value)
}

const hide = () => {
  dropdownOpen.value = false
}

const handleDropdownVisibleChange = (visible) => {
  dropdownOpen.value = visible
}

// Align menu interactions with ticket menu
const handleMenuClick = (fn) => {
  hide()
  fn?.()
}

const openApprovalDrawer = () => {
  showApprovalDrawer.value = true
}
const handleApprovalDone = () => {
  showApprovalDrawer.value = false
  emit('approval-changed')
}

const handleVarianceDetection = () => {
  emit('variance-detection')
}

const handleArchive = (data) => {
  emit('archive', data)
}

const handleExcludeIncludeAction = () => {
  emit('update', { excludedFromScan: !props.asset.excludedFromScan })
}

const handleRemoteDasktopAction = (reason = '') => {
  const data = reason ? { reason } : {}
  return establishRDPSessionApi(props.asset.id, data).then((res) => {
    window.open(res.url, '_blank')
  })
}

const handleGenerateQrcode = (templateId) => {
  gotToPrint({
    assetIds: [props.asset.id],
    moduleName: props.moduleName,
    templateId,
  })
  return Promise.resolve()
}

const handleSyncWarranty = (warrantySyncId) => {
  return syncWarrantyApi(warrantySyncId, props.asset.id)
}

// const handleUpdateEoslData = () => {
//   updateEoslDataApi(props.asset.id)
//     .then(() => {
//       successToast(tc('eosl_check_task_submitted_successfully'))
//     })
//     .catch((e) => {
//       errorToast(((e.response || {}).data || {}).userMessage )
//     })
// }

const getCITypeSystemNameById = (ciTypeId) => {
  const ciType = flatCITypes.value.find((type) => type.id === ciTypeId)
  return ciType ? ciType.systemName : ''
}

// Lifecycle
let busHandler = null

onMounted(() => {
  const handler = (data) => {
    showVarianceDetection.value = data
  }
  busHandler = handler
  Bus.on('asset:run-variance-detection', handler)
})

onBeforeUnmount(() => {
  if (busHandler) {
    Bus.off('asset:run-variance-detection', busHandler)
  }
})

// Export constants and methods that might be used in template
defineExpose({
  getAssetTypeSystemName,
  systemActions,
})
</script>
