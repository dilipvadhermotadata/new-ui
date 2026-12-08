import { computed, unref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useStatusMethods } from '@/state/status/helpers'

// Approvals move a transfer through these stages, never the status picker.
export const TRANSFER_APPROVAL_STAGES = ['transfer_approval', 'return_approval']

/**
 * Status/stage view of one asset movement, shared by the header picker, the
 * sidebar field, the meta row and the stage stepper so all four agree.
 * Only transfers have stages; repair movements carry one flat status.
 */
export function useAssetMovementStatus(resourceRef, moduleNameRef) {
  const { t, tc } = useI18n()
  const { findStatusFromId, getStatusesByModule } = useStatusMethods()

  const resource = computed(() => unref(resourceRef) || {})
  const moduleName = computed(() => unref(moduleNameRef))
  const isTransfer = computed(() => resource.value.movementType === 'asset_transfer')

  const currentStatus = computed(
    () => findStatusFromId(moduleName.value, resource.value.statusId) || {}
  )

  // A status outside every stage (e.g. while rejected) keeps the stage the
  // record came from, as the legacy stage strip read it.
  const stageStatus = computed(() => {
    if (currentStatus.value.stage || !resource.value.prevStatusId) return currentStatus.value
    return findStatusFromId(moduleName.value, resource.value.prevStatusId) || {}
  })

  // An unresolved stage reads as the start of the workflow, as the legacy strip did,
  // so the picker never widens to every stage's statuses.
  const stageKey = computed(() =>
    isTransfer.value ? stageStatus.value.stage || 'request_transfer' : undefined
  )

  // "Initiate Transfer: In Progress" — names repeat across stages.
  const statusLabel = computed(() => {
    const name = currentStatus.value.name
    if (!name) return ''
    // Repair movements have no stages, even when a shared status record carries one.
    const stage = isTransfer.value ? currentStatus.value.stage : undefined
    return stage ? t('status_stage_name', { stage: tc(stage), name }) : name
  })

  const stageStatuses = computed(() =>
    (getStatusesByModule(moduleName.value) || []).filter((s) => s.stage === stageKey.value)
  )

  // Picking the stage's last status closes the stage and advances the transfer.
  function isStageClosing(statusId) {
    if (!stageKey.value) return false
    const last = stageStatuses.value[stageStatuses.value.length - 1]
    return !!last && last.key === statusId
  }

  return {
    isTransfer,
    currentStatus,
    stageKey,
    // The status the stage picker selects: the stage's own status while rejected.
    stageStatusId: computed(() => stageStatus.value.id ?? resource.value.statusId),
    stageLabel: computed(() => (stageKey.value ? tc(stageKey.value) : '')),
    statusLabel,
    isInApprovalStage: computed(() => TRANSFER_APPROVAL_STAGES.includes(stageKey.value)),
    isStageClosing,
  }
}
