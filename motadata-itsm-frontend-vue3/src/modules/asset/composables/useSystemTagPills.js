import { computed, toValue } from 'vue'
import { isOverDue as checkOverdue } from '@/utils/due-by'
import { useI18n } from '@/composables/useI18n'
import { useLicenseComputed } from '@/state/license/helpers'
import { useStatusComputed } from '@/state/status/helpers'
import constants from '@/constants'

const APPROVAL_TONES = {
  pending: 'warning',
  referred_back: 'warning',
  rejected: 'danger',
  approved: 'success',
  pre_approved: 'success',
}

const EOSL_TONES = {
  active: 'success',
  end_of_active_support: 'warning',
  end_of_extended_support: 'warning',
  end_of_life: 'danger',
  discontinued: 'danger',
}

/**
 * Asset/CI system tags as DetailMetaRow `tags` descriptors — the V2 form of
 * what system-tags-row.vue renders as MTags on the V1 header. Kept separate
 * from ticket's composable: the two records share almost no flags.
 */
export function useSystemTagPills(resource, moduleName, options = {}) {
  const { t, tc } = useI18n()
  const { availableModules } = useLicenseComputed()
  const { assetStatus, cmdbStatus } = useStatusComputed()

  const record = () => toValue(resource) || {}
  const module = () => toValue(moduleName)
  const isCmdb = () => module() === constants.CMDB
  const isHardware = () => module() === constants.ASSET_HARDWARE
  const hasModule = (name) => (availableModules.value || []).indexOf(name) >= 0

  const isSlaRunning = computed(() => {
    const list = (isCmdb() ? cmdbStatus.value : assetStatus.value) || []
    const id = isCmdb() ? record().ciStatusId : record().statusId
    return (list.find((s) => s.key === id) || {}).runSla || false
  })

  const isResponseOverdue = computed(() => {
    const r = record()
    if (!isSlaRunning.value || !checkOverdue(r.responseDue)) return false
    return r.firstResponseTime === 0 || r.firstResponseTime > r.responseDue
  })

  const approvalTag = (key, label, status) => ({
    key,
    label: `${label}: ${t(status)}`,
    tone: APPROVAL_TONES[status] || 'neutral',
    icon: 'user-check',
  })

  const tags = computed(() => {
    const r = record()
    const eoslStatus = toValue(options.eoslData)?.eoslStatus?.toString().toLowerCase()
    const list = []

    if (r.spam) {
      list.push({
        key: 'spam',
        label: t('spam'),
        tone: 'danger',
        icon: 'ban',
        closable: !toValue(options.disabled),
        confirmMessage: t('confirm_remove_item', { item: t('spam') }),
      })
    }
    if (r.vipRequest) {
      list.push({ key: 'vip', label: t('vip'), tone: 'info' })
    }
    if (r.varianceDetected) {
      list.push({
        key: 'variance_detected',
        label: tc('variance_detected'),
        tone: 'danger',
        icon: 'exclamation-triangle',
      })
    }
    if (r.knownError === 'true') {
      list.push({
        key: 'known_error',
        label: t('known_error'),
        tone: 'warning',
        icon: 'exclamation-triangle',
      })
    }
    if (r.identifiedAsProblem && hasModule(constants.PROBLEM)) {
      list.push({
        key: 'identified_as_problem',
        label: t('identified_as_problem'),
        tone: 'warning',
        icon: 'exclamation-triangle',
        clickable: true,
      })
    }
    if (!isCmdb() && r.approvalStatus) {
      list.push(approvalTag('approval', tc('approval'), r.approvalStatus))
    }
    if (isCmdb() && r.ciApprovalStatus) {
      list.push(approvalTag('approval', tc('approval'), r.ciApprovalStatus))
    }
    if (!isCmdb() && r.checkerApprovalStatus) {
      list.push(approvalTag('checker_approval', tc('checker_approval'), r.checkerApprovalStatus))
    }
    if (eoslStatus) {
      list.push({
        key: 'eosl',
        label: t(eoslStatus),
        tone: EOSL_TONES[eoslStatus] || 'danger',
        icon: 'clock',
      })
    }
    if (r.excludedFromScan && (isHardware() || isCmdb())) {
      list.push({ key: 'excluded_from_scan', label: t('excluded_from_scan'), tone: 'warning' })
    }
    if (r.exemptSwProhibit && isHardware()) {
      list.push({
        key: 'prohibited_softwares_allowed',
        label: t('prohibited_softwares_allowed'),
        tone: 'warning',
      })
    }
    if (r.slaViolated) {
      list.push({
        key: 'sla',
        label: t('sla_violated'),
        tone: 'danger',
        icon: 'exclamation-triangle',
      })
    }
    if (r.responseDueViolated) {
      list.push({
        key: 'first_response',
        label: t('first_response_sla_violate'),
        tone: 'danger',
        icon: 'exclamation-triangle',
      })
    }
    if (r.dueBy && isSlaRunning.value && checkOverdue(r.dueBy)) {
      list.push({
        key: 'overdue',
        label: t('overdue'),
        tone: 'danger',
        icon: 'exclamation-triangle',
      })
    }
    if (r.responseDue && isResponseOverdue.value) {
      list.push({
        key: 'first_response_overdue',
        label: t('first_response_overdue'),
        tone: 'danger',
        icon: 'exclamation-triangle',
      })
    }
    if (r.assetCondition === 'faulty') {
      list.push({ key: 'faulty', label: tc('faulty'), tone: 'danger' })
    }
    return list
  })

  return { tags }
}
