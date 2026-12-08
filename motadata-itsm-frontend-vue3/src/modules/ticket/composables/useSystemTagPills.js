import { computed, unref } from 'vue'
import moment from 'moment'
import { isOverDue as checkOverdue } from '@/utils/due-by'
import { useI18n } from '@/composables/useI18n'
import { useLicenseComputed } from '@/state/license/helpers'
import { useStatusComputed } from '@/state/status/helpers'
import duration from '@/filters/duration'
import constants from '@/constants'

/**
 * The record's system tags as meta-row pill descriptors — the V2 form of what
 * system-tags-row.vue rendered as MTags on the V1 header. Shape matches
 * DetailMetaRow's `tags` prop.
 *
 * VIP is deliberately NOT here: the reference puts it beside the requester's
 * name in the description block, not in this row (see detail-v2.vue).
 */
export function useSystemTagPills(resource, moduleName, options = {}) {
  const { t, tc } = useI18n()
  const { availableModules } = useLicenseComputed()
  const statusComputed = useStatusComputed()

  const now = () => unref(options.now) || moment()
  const record = () => unref(resource) || {}
  const module = () => unref(moduleName)
  const isRequest = () => module() === constants.REQUEST

  const hasModule = (name) => (availableModules.value || []).indexOf(name) >= 0

  const moduleStatuses = computed(() => {
    const byModule = {
      [constants.REQUEST]: statusComputed.requestStatus,
      [constants.PROBLEM]: statusComputed.problemStatus,
      [constants.CHANGE]: statusComputed.changeStatus,
      [constants.RELEASE]: statusComputed.releaseStatus,
      [constants.ASSET]: statusComputed.assetStatus,
      [constants.CMDB]: statusComputed.cmdbStatus,
      [constants.PURCHASE]: statusComputed.purchaseStatus,
      [constants.TASK]: statusComputed.taskStatus,
    }
    const getter = byModule[module()]
    return getter ? getter.value : []
  })

  // A status that doesn't run the SLA clock (pending/on-hold) can't be overdue,
  // however old the due date is. Problem has no such statuses and always counts.
  const isSlaRunning = computed(() => {
    if (module() === constants.PROBLEM) return true
    const status = (moduleStatuses.value || []).find((s) => s.key === record().statusId) || {}
    return status.runSla || false
  })

  // Signed epoch: a negative dueBy means the counter is stopped (paused in a
  // pending status) — neither "due in" nor "overdue". Mirrors sla-status.vue.
  const slaCountdown = computed(() => {
    const dueBy = record().dueBy
    if (!dueBy) return undefined
    const diff = moment.unix(Math.abs(dueBy) / 1000).diff(now(), 'millisecond')
    const amount = duration(diff, undefined, true)
    if (dueBy < 0) return amount
    const prefix = diff < 0 ? t('overdue_by') : t('due_in')
    return `${prefix} ${amount}`.replace(/\s+/g, ' ').trim()
  })

  // One SLA pill, never two: breached outranks overdue. The countdown rides
  // along as the pill's tooltip so the figure isn't lost with the KPI entry
  // this replaced.
  const slaTag = computed(() => {
    const r = record()
    if (r.slaViolated) {
      return {
        key: 'sla',
        label: t('sla_violated'),
        tone: 'danger',
        icon: 'lucide-triangle-alert',
        tooltip: slaCountdown.value,
      }
    }
    if (r.dueBy && isSlaRunning.value && checkOverdue(r.dueBy)) {
      return {
        key: 'sla',
        label: t('sla_overdue'),
        tone: 'danger',
        icon: 'lucide-triangle-alert',
        tooltip: slaCountdown.value,
      }
    }
    // Only exception states earn a pill, as V1's system-tags-row did. A healthy
    // countdown is on every ticket with an SLA policy, so it carries nothing —
    // the due date itself stays in the sidebar's SLA field.
    return undefined
  })

  const tags = computed(() => {
    const r = record()
    const list = []

    if (r.spam) {
      list.push({
        key: 'spam',
        label: t('spam'),
        tone: 'danger',
        icon: 'lucide-ban',
        closable: !unref(options.disabled),
        confirmMessage: t('confirm_remove_item', { item: t('spam') }),
      })
    }
    if (r.knownError === 'true') {
      list.push({
        key: 'known_error',
        label: t('known_error'),
        tone: 'warning',
        icon: 'lucide-circle-alert',
      })
    }
    if (r.identifiedAsProblem && hasModule(constants.PROBLEM)) {
      list.push({
        key: 'identified_as_problem',
        label: t('identified_as_problem'),
        tone: 'warning',
        icon: 'lucide-octagon-alert',
        clickable: true,
      })
    }
    if (r.purchaseRequest && hasModule(constants.PURCHASE)) {
      list.push({
        key: 'purchase_request',
        label: t('purchase_request'),
        tone: 'warning',
        icon: 'lucide-shopping-cart',
        clickable: true,
      })
    }
    if (r.reopenCount) {
      list.push({
        key: 'reopened',
        label: t('count_times_reopened', {
          count: r.reopenCount,
          times: tc('times', r.reopenCount),
        }),
        tone: 'danger',
        icon: 'lucide-rotate-ccw',
      })
    }
    if (r.approvalStatus) {
      list.push({
        key: 'approval',
        label: t('approval_status_value', { status: t(r.approvalStatus) }),
        tone: 'warning',
        icon: 'lucide-user-check',
      })
    }
    if (r.digitalSignatureApprovalStatus) {
      list.push({
        key: 'signature',
        label: t('signature_status_value', { status: t(r.digitalSignatureApprovalStatus) }),
        tone: 'warning',
        icon: 'lucide-pen-line',
      })
    }

    // SLA/OLA/response pills show on the portal too, as the V1 header did.
    if (slaTag.value) list.push(slaTag.value)

    if (isRequest()) {
      if (r.olaViolated) {
        list.push({
          key: 'ola',
          label: t('ola_violated'),
          tone: 'danger',
          icon: 'lucide-triangle-alert',
        })
      } else if (r.olaDueBy && checkOverdue(r.olaDueBy)) {
        list.push({
          key: 'ola',
          label: t('ola_overdue'),
          tone: 'danger',
          icon: 'lucide-triangle-alert',
        })
      }

      // firstResponseTime === 0 means nobody has replied yet; a late reply
      // that DID happen is history, not an open breach.
      const responseOverdue =
        isSlaRunning.value && checkOverdue(r.responseDue) && r.firstResponseTime === 0
      if (r.responseDueViolated) {
        list.push({
          key: 'first_response',
          label: t('first_response_sla_violate'),
          tone: 'danger',
          icon: 'lucide-triangle-alert',
        })
      } else if (r.responseDue && responseOverdue) {
        list.push({
          key: 'first_response',
          label: t('first_response_overdue'),
          tone: 'danger',
          icon: 'lucide-triangle-alert',
        })
      }
    }

    return list
  })

  return { tags }
}
