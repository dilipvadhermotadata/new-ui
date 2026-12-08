<template>
  <FlotoContentLoader
    class="h-full"
    :loading="loading && !isApproval"
    skeleton="detail-v2"
    :skeleton-props="{ description: true }"
  >
    <DetailV2
      v-if="movement.id"
      :resource="movement"
      :module-name="moduleName"
      :disabled="isMovementCompleted || isMovementCancelled"
      :tabs-disabled="disabled"
      :update-api="update"
      :allowed-tabs="allowedTabs"
      :active-tab-key="activeTabKey"
      :tab-component="tabComponent"
      :tab-component-props="tabComponentProps"
      :tab-render-key="tabsRerenderCount"
      :is-draft="isDraft"
      :is-transfer-received="isTransferReceived"
      :edit-disabled="editDisabled"
      :status-editable="statusEditable"
      :is-approval="isApproval"
      :approval="approval"
      v-bind="{ ...attrs }"
      @update:active-tab-key="activeTabKey = $event"
      @update:model-value="handleFieldUpdate"
      @status-change="handleStatusChange"
      @refresh-page="refreshPage"
    >
      <template v-if="isPage" #before-title>
        <FlotoBackButton
          :to="backLink || modulesStore.getModuleRoute('asset-management', 'asset-movement')"
          class="text-neutral-light mr-2 mt-1"
        />
      </template>
      <template #title-extra>
        <slot name="title-extra" />
      </template>
      <template #actions>
        <slot name="actions">
          <slot name="action-before" />
          <MTooltip>
            <template #trigger>
              <MButton
                shape="circle"
                variant="neutral-lighter"
                :shadow="false"
                :aria-label="t('refresh')"
                @click="refreshMovement([activeTabKey], true)"
              >
                <MIcon name="sync" size="md" />
              </MButton>
            </template>
            {{ t('refresh') }}
          </MTooltip>
          <MButton
            v-if="showCompleteAssetMovementButton"
            id="complete-btn"
            @click="handleCompleteMovement"
          >
            {{ t('complete_module', { module: tc(moduleName) }) }}
          </MButton>
          <!-- One flex item: the menu's closed drawers each render a <form>, which would
               otherwise take a header gap apiece and leave blank space on the right. -->
          <div v-if="checkMovementActionMenu" class="flex items-center">
            <ActionMenu
              :movement="movement"
              :module-name="moduleName"
              :disabled="disabled"
              :update-api="update"
              :requested-status-id="requestedStatusId"
              :requested-return-status-id="requestedReturnStatusId"
              :completed-status-id="completedStatusId"
              :cancelled-status-id="cancelledStatusId"
              :transfer-stage="transferStage"
              @update="update"
              @refresh="refreshMovement"
              @approval-changed="refreshMovement(['approval'])"
            />
          </div>
          <slot name="action-after" />
        </slot>
      </template>
      <!-- my-approval renders its own approval-scoped tab strip through the
           default slot; without one, the shell keeps its built-in tabs. -->
      <template v-if="isApproval && $slots.default" #tabs="tabsSlot">
        <slot :ticket="movement" v-bind="tabsSlot" />
      </template>
    </DetailV2>
    <ConfirmCompleteModal
      v-if="showConfirmCompleteModal"
      :module-name="moduleName"
      @confirm="handleConfirmComplete"
      @hide="showConfirmCompleteModal = false"
    >
      <template #message>
        {{
          t('confirm_complete', {
            resource: tc(moduleName),
          })
        }}
      </template>
    </ConfirmCompleteModal>
    <FlotoConfirmModal v-model="showConfirmMoveStageModal" @confirm="handleConfirmMoveStage">
      <template #icon>
        <MIcon name="transfer-complete" class="w-full text-primary" size="2x" />
      </template>
      <template #message>
        {{ t('confirm_move_stage', { stage: stageLabel }) }}
      </template>
    </FlotoConfirmModal>
  </FlotoContentLoader>
</template>

<script setup>
import { defineAsyncComponent, ref, computed, watch, useAttrs, onMounted, toRef } from 'vue'
import { useRouter } from 'vue-router'
import { useStatusMethods } from '@/state/status/helpers'
import { useModulesStore } from '@/state/modulesStore'
import { useModules } from '@/composables/useModules'
import { useI18n } from '@/composables/useI18n'
import {
  getMovementApi,
  updateMovementApi,
} from '@/modules/asset-management/api/asset-movement-api.js'
// Only the active tab renders via <component :is>, so the rest are pure
// download weight until opened.
const ApprovalContainer = defineAsyncComponent(
  () => import('@/components/approval/approval-container.vue')
)
const AuditContainer = defineAsyncComponent(() => import('@/components/audit/audit-container.vue'))
import ActionMenu from './asset-movement-detail/action-menu.vue'
import DetailV2 from './asset-movement-detail/detail-v2.vue'
const AssetsTab = defineAsyncComponent(() => import('./asset-movement/asset-list.vue'))
import ConfirmCompleteModal from './asset-movement-detail/confirm-complete-modal.vue'
const VendorTab = defineAsyncComponent(
  () => import('./asset-movement-detail/asset-movement-tabs/vendor-tab.vue')
)
import Constants from '@/constants'
import { useAssetMovementStatus } from '@/modules/asset-management/composables/useAssetMovementStatus'

defineOptions({
  name: 'AssetMovementDetail',
  inheritAttrs: false,
})

const props = defineProps({
  isPage: { type: Boolean, default: false },
  moduleName: { type: String, default: undefined },
  resourceId: { type: [String, Number], required: true },
  disabled: { type: Boolean, default: false },
  backLink: { type: Object, default: undefined },
  isApproval: { type: Boolean, default: false },
  approval: { type: Object, default: undefined },
  approvalAskOnStatusId: { type: [Number, String], default: undefined },
})

const emit = defineEmits(['resource'])

// Composables
const router = useRouter()
const { fetch, findStatus, findStatusFromId } = useStatusMethods()
const modulesStore = useModulesStore()
const { t, tc } = useI18n()
const attrs = useAttrs()
const modules = useModules()

// Reactive state
const tabsRerenderCount = ref(1)
const activeTabKey = ref('assets')
const movement = ref({})
const loading = ref(true)
const showConfirmCompleteModal = ref(false)
const showConfirmMoveStageModal = ref(false)
const pendingStatusId = ref(null)
const allowedTabs = ref([])
const error = ref(null)

// Computed properties - Status IDs
const transferStage = computed(() => {
  if (movement.value.movementType === 'asset_transfer') {
    return (findStatusFromId(props.moduleName, movement.value.statusId) || {}).stage
  }
  return undefined
})

const inDraftStatusId = computed(() => {
  if (movement.value.movementType === 'asset_transfer') {
    return (findStatus(props.moduleName, 'in draft', 'request_transfer') || {}).id
  }
  return 0
})

const requestedStatusId = computed(() => {
  if (movement.value.movementType === 'asset_transfer') {
    return (findStatus(props.moduleName, 'requested', 'request_transfer') || {}).id
  }
  return (findStatus(props.moduleName, 'requested') || {}).id
})

const requestedReturnStatusId = computed(() => {
  if (movement.value.movementType === 'asset_transfer') {
    return (findStatus(props.moduleName, 'requested', 'request_return') || {}).id
  }
  return (findStatus(props.moduleName, 'requested') || {}).id
})

const completedStatusId = computed(() => {
  if (movement.value.movementType === 'asset_transfer') {
    return (findStatus(props.moduleName, 'completed', 'complete') || {}).id
  }
  return (findStatus(props.moduleName, 'completed') || {}).id
})

const cancelledStatusId = computed(() => {
  return (findStatus(props.moduleName, 'cancelled') || {}).id
})

const transferReceivedStatusId = computed(() => {
  if (movement.value.movementType === 'asset_transfer') {
    return (findStatus(props.moduleName, 'received', 'receive_transfer') || {}).id
  }
  return undefined
})

// Computed properties - UI state
const showCompleteAssetMovementButton = computed(() => {
  if (movement.value.movementType === 'asset_transfer') {
    return !isMovementCompleted.value && transferStage.value === 'complete'
  } else {
    return (
      movement.value.statusId !== completedStatusId.value &&
      movement.value.statusId !== cancelledStatusId.value &&
      (movement.value.approvalStatus === 'approved' ||
        movement.value.approvalStatus === 'pre_approved')
    )
  }
})

const checkMovementActionMenu = computed(() => {
  if (
    (movement.value.statusId === requestedStatusId.value &&
      movement.value.approvalStatus === 'not_requested') ||
    movement.value.statusId === requestedStatusId.value ||
    (movement.value.statusId !== cancelledStatusId.value &&
      (movement.value.approvalStatus === 'approved' ||
        movement.value.approvalStatus === 'pre_approved')) ||
    ['transfer_approval', 'return_approval'].indexOf(transferStage.value) >= 0
  ) {
    return true
  }
  return false
})

const isTransferReceived = computed(() => {
  return movement.value.statusId >= transferReceivedStatusId.value
})

const isMovementCompleted = computed(() => {
  return props.disabled || movement.value.statusId === completedStatusId.value
})

const isMovementCancelled = computed(() => {
  return props.disabled || movement.value.statusId === cancelledStatusId.value
})

const isDraft = computed(() => {
  return props.disabled || movement.value.statusId === inDraftStatusId.value
})

const { stageLabel, isInApprovalStage, isStageClosing } = useAssetMovementStatus(
  movement,
  toRef(props, 'moduleName')
)

// Transfers move status from the header/sidebar; approvals drive the approval
// stages, and repair movements change only through Complete / Cancel.
const statusEditable = computed(
  () =>
    movement.value.movementType === 'asset_transfer' &&
    !isMovementCompleted.value &&
    !isMovementCancelled.value &&
    !isInApprovalStage.value
)

// Edit (and attachments) open only on a draft or a transfer referred back for changes.
const editDisabled = computed(() => {
  const isReferredBackTransfer =
    movement.value.approvalStatus === 'referred_back' && transferStage.value === 'transfer_approval'
  return !(isDraft.value || isReferredBackTransfer)
})

const hiddenColumnsForDetail = computed(() => {
  let column = []
  if (movement.value && movement.value.movementType === 'return_from_repair') {
    column = [
      'statusId',
      'inWarranty',
      'referenceNumber',
      'expectedDate',
      // 'assetCondition',
      'remarks',
    ]
  } else if (
    movement.value &&
    ['send_to_repair', 'asset_transfer'].indexOf(movement.value.movementType) >= 0
  ) {
    column = ['statusId', 'referenceNumber', 'expectedDate', 'assetCondition']
  }
  return column
})

const tabComponent = computed(() => {
  return (allowedTabs.value.find((t) => t.id === activeTabKey.value) || {}).component
})

const tabComponentProps = computed(() => {
  return (allowedTabs.value.find((t) => t.id === activeTabKey.value) || {}).componentProps || {}
})

// Methods
const handleDelete = (item) => {
  const ids = (movement.value.assetIds || []).filter((i) => i !== item.id)
  return update({ assetIds: ids })
}

const setTabs = () => {
  let tabs = [
    {
      id: 'assets',
      name: `${tc('asset', 2)}`,
      component: AssetsTab,
      componentProps: {
        hiddenColumns: hiddenColumnsForDetail.value,
        hasActions: true,
        showEdit: movement.value.movementType !== 'asset_transfer',
        disabled: true,
        deleteFn: handleDelete,
      },
    },
    {
      id: 'vendor',
      name:
        movement.value.movementType === 'asset_transfer' ? `${tc('address')}` : `${tc('vendor')}`,
      component: VendorTab,
    },
    {
      id: 'approval',
      name: tc('approval', 2),
      component: ApprovalContainer,
    },
    {
      id: 'activity',
      name: tc('audit_trail'),
      component: AuditContainer,
    },
  ]
  if (
    !movement.value.approvalStatus ||
    movement.value.approvalStatus === 'pre_approved' ||
    movement.value.approvalStatus === 'not_requested'
  ) {
    tabs = tabs.filter((t) => t.id !== 'approval')
  }
  allowedTabs.value = Object.freeze(tabs)
}

const update = (change, forceUpdate = false) => {
  if (Object.keys(change).length) {
    if (
      forceUpdate !== true &&
      'statusId' in change &&
      change.statusId === completedStatusId.value
    ) {
      showConfirmCompleteModal.value = true
      return Promise.resolve()
    }
    return updateMovementApi({
      id: movement.value.id,
      ...change,
    }).then((data) => {
      movement.value = { ...movement.value, ...data }
      return data
    })
  }
  return refreshMovement(['approval'])
}

const applyStatus = (statusId) => update({ statusId }).then(() => refreshMovement())

// The stage's closing status advances the transfer for good, so it asks first.
const handleStatusChange = (statusId) => {
  if (isStageClosing(statusId)) {
    pendingStatusId.value = statusId
    showConfirmMoveStageModal.value = true
    return Promise.resolve()
  }
  return applyStatus(statusId)
}

const handleConfirmMoveStage = () => {
  const statusId = pendingStatusId.value
  pendingStatusId.value = null
  return applyStatus(statusId)
}

// Sidebar fields share one write path; its status picker gets the header's rules.
const handleFieldUpdate = (change) => {
  if ('statusId' in change) return handleStatusChange(change.statusId)
  return update(change)
}

const refreshPage = () => {
  loading.value = true
  activeTabKey.value = 'assets'
  refreshMovement()
}

const refreshMovement = (reRenderTabs = undefined, showLoader = false) => {
  if (showLoader) loading.value = true
  return getMovementApi(props.resourceId)
    .then((movementData) => {
      movement.value = movementData
      if (reRenderTabs && reRenderTabs.indexOf(activeTabKey.value) >= 0) {
        tabsRerenderCount.value = tabsRerenderCount.value + 1
      }
      setTabs()
      if (
        reRenderTabs &&
        reRenderTabs.indexOf('approval') >= 0 &&
        allowedTabs.value.find((t) => t.id === 'approval') &&
        activeTabKey.value !== 'approval'
      ) {
        activeTabKey.value = 'approval'
      }
      return movementData
    })
    .finally(() => {
      if (showLoader) loading.value = false
    })
}

const handleCompleteMovement = () => {
  update({ statusId: completedStatusId.value })
}

const handleConfirmComplete = () => {
  showConfirmCompleteModal.value = false
  return update({ statusId: completedStatusId.value }, true)
}

const getMovement = () => {
  loading.value = true
  movement.value = {}
  return getMovementApi(props.resourceId)
    .then((movementData) => {
      loading.value = false
      movement.value = {
        ...movementData,
        approvalAskOnStatusId: props.approvalAskOnStatusId,
      }
      emit('resource', {
        ...movementData,
        approvalAskOnStatusId: props.approvalAskOnStatusId,
      })
      return movementData
    })
    .catch((e) => {
      error.value = e
      loading.value = false
      router.replace(modules.getModuleRoute('asset-management', 'asset-movement'))
    })
}

// Watchers
watch(
  () => props.resourceId,
  () => {
    getMovement()
  },
  { immediate: true }
)

watch(
  hiddenColumnsForDetail,
  () => {
    setTabs()
  },
  { immediate: true }
)

onMounted(() => {
  fetch(Constants.ASSET_MOVEMENT)
  fetch(Constants.ASSET)
})

// Initialize tabs
setTabs()
</script>
