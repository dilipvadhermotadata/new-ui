<template>
  <FlotoActionMenuWrapper ref="actionMenuWrapper">
    <MDropdown
      v-if="!disabled"
      ref="dropdownMenu"
      :open="dropdownOpen"
      @show="handleShow"
      @openChange="handleDropdownVisibleChange"
    >
      <template #trigger>
        <MButton
          id="action-btn"
          variant="neutral-lighter"
          class="text-neutral"
          :shadow="false"
          shape="circle"
        >
          <MIcon name="ellipsis-v" size="lg" />
        </MButton>
      </template>
      <template #menu>
        <MMenu class="action-menu p-1-5" :selectable="false">
          <MMenuItem
            v-if="
              (movement.statusId === requestedStatusId &&
                movement.approvalStatus === 'not_requested') ||
              movement.statusId === requestedReturnStatusId ||
              ['transfer_approval', 'return_approval'].indexOf(transferStage) >= 0
            "
            id="approve-action-item"
            @click="handleMenuClick(openApprovalDrawer)"
          >
            <div id="action-menu-child">
              <MIcon name="my-approval" class="action-menu-icon" />
              <span class="ml-1 action-menu-text">{{ t('ask_for_approval') }}</span>
            </div>
          </MMenuItem>
          <MMenuItem
            v-if="
              movement.statusId !== completedStatusId && movement.statusId !== cancelledStatusId
            "
            id="cancel-asset-movement-item"
            @click="handleMenuClick(openCancelModal)"
          >
            <div id="action-menu-child">
              <MIcon name="times" class="action-menu-icon" />
              <span class="ml-1 action-menu-text">{{ t('cancel_asset_movement') }}</span>
            </div>
          </MMenuItem>
          <MMenuItem
            v-if="
              movement.statusId !== cancelledStatusId &&
              (movement.approvalStatus === 'approved' || movement.approvalStatus === 'pre_approved')
            "
            id="print-btn"
          >
            <Print
              :resource-id="movement.id"
              :resource="{ ...movement, assetTypeId }"
              :module-name="moduleName"
              @trigger="hide"
              @done="hide"
            />
          </MMenuItem>
        </MMenu>
      </template>
    </MDropdown>
  </FlotoActionMenuWrapper>

  <ApprovalAction
    :show="showApprovalDrawer"
    :module-name="moduleName"
    :parent-id="movement.id"
    :resource-name="movement.name"
    @update:show="showApprovalDrawer = $event"
    @done="handleApprovalDone"
  />

  <FlotoConfirmModal
    :open="showCancelModal"
    prevent-auto-close-on-confirm
    :processing="cancelProcessing"
    @cancel="showCancelModal = false"
    @confirm="handleCancelConfirm"
  >
    <template #icon>
      <MIcon name="times" class="w-full text-secondary-red" size="2x" />
    </template>
    <template #message>
      {{ t('confirm_cancel', { resource: tc(moduleName) }) }}
    </template>
  </FlotoConfirmModal>

  <NoteRules ref="noteDrawerRef" :create-fn="handleCancelNoteAdded" plain-text />
</template>

<script setup>
import { ref, watch, getCurrentInstance } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAssetTypeComputed } from '@/state/asset-type/helpers'
import ApprovalAction from '@/components/approval/approval-action.vue'
import NoteRules from '@/components/note-rules/note-rules.vue'
import Print from './action-menu-items/print.vue'
import { getAssetTypeSystemName } from '@/modules/asset/helpers/asset-type'
import { findValueObject } from '@/data/recursive'

defineOptions({
  name: 'ActionMenu',
})

const props = defineProps({
  moduleName: { type: String, required: true },
  movement: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  updateApi: { type: Function, default: undefined },
  requestedStatusId: { type: Number, default: 0 },
  requestedReturnStatusId: { type: Number, default: 0 },
  completedStatusId: { type: Number, default: 0 },
  cancelledStatusId: { type: Number, default: 0 },
  transferStage: { type: String, default: undefined },
})

const emit = defineEmits(['approval-changed'])

// Composables
const { t, tc } = useI18n()
const { assetTypes } = useAssetTypeComputed()
const instance = getCurrentInstance()

// Reactive state
const assetTypeId = ref(0)
const actionMenuWrapper = ref(null)
const dropdownMenu = ref(null)
const dropdownOpen = ref(false)
const showApprovalDrawer = ref(false)
const showCancelModal = ref(false)
const cancelProcessing = ref(false)
const noteDrawerRef = ref(null)

// Methods
const handleAssetTypeChange = () => {
  const assetTypeSystemName = getAssetTypeSystemName[props.movement.assetType]

  assetTypeId.value =
    findValueObject(assetTypes.value, assetTypeSystemName, 'children', 'systemName')?.id || 0
}

// Watchers
watch(
  () => props.movement.assetType,
  () => {
    handleAssetTypeChange()
  },
  { immediate: true }
)

const handleMenuClick = (fn) => {
  hide()
  fn?.()
}

// Approval
const openApprovalDrawer = () => {
  showApprovalDrawer.value = true
}

const handleApprovalDone = () => {
  showApprovalDrawer.value = false
  emit('approval-changed')
}

// Cancel
const openCancelModal = () => {
  setTimeout(() => {
    showCancelModal.value = true
  }, 400)
}

const handleCancelConfirm = () => {
  showCancelModal.value = false
  noteDrawerRef.value.openForm()
}

const handleCancelNoteAdded = (data) => {
  cancelProcessing.value = true
  return props
    .updateApi({
      ...data,
      statusId: props.cancelledStatusId,
    })
    .then((result) => {
      cancelProcessing.value = false
      noteDrawerRef.value.closeForm()
      return result
    })
    .catch(() => {
      cancelProcessing.value = false
      noteDrawerRef.value.closeForm()
    })
}

// Dropdown
const hide = () => {
  dropdownOpen.value = false
}

const handleDropdownVisibleChange = (visible) => {
  dropdownOpen.value = visible
}

const handleShow = () => {
  actionMenuWrapper.value?.updateMenuItems(instance)
}
</script>
