<template>
  <DetailMetaRow
    :entries="metaEntries"
    :tags="systemTags"
    @tag-click="onTagClick"
    @tag-close="onTagClose"
  >
    <template #entry-icon="{ entry }">
      <SentimentIndicator
        v-if="entry.key === 'sentiment'"
        :sentiment="resource.sentiment"
        :sentiment-reason="resource.sentimentReason"
        :model="moduleName"
        :resource-id="resource.id"
        :is-overall-sentiment="true"
        :is-ticket-closed="isTicketClosed"
        @retry-success="emit('refresh')"
        @regenerate-reason-success="emit('refresh')"
      />
      <FlotoUserDrawer
        v-else-if="entry.key === 'assignee' && resource.technicianId"
        show-avatar
        :size="16"
        :user-id="resource.technicianId"
        :disabled="true"
      />
      <FlotoDot v-else-if="entry.color" :size="8" :bg="entry.color" />
    </template>
  </DetailMetaRow>
</template>

<script setup>
import { computed } from 'vue'
import moment from 'moment'
import { useI18n } from '@/composables/useI18n'
import { ticketStageLabel } from '@/utils/status'
import { useStatusComputed } from '@/state/status/helpers'
import { usePriorityComputed } from '@/state/priority/helpers'
import { useChangeTypeComputed } from '@/state/change-type/helpers'
import { useReleaseTypeComputed } from '@/state/release-type/helpers'
import { useAiTextIntelligenceComputed } from '@/state/ai-text-intelligence'
import { useTicketWork } from '@/modules/ticket/composables/useTicketWork'
import { useSystemTagPills } from '@/modules/ticket/composables/useSystemTagPills'
import SentimentIndicator from '@/components/sentiment-indicator.vue'
import DetailMetaRow from '@/components/detail-card/detail-meta-row.vue'
import constants from '@/constants'

defineOptions({ name: 'TicketPrimaryRowV2' })

const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, default: 'request' },
  isTicketClosed: { type: Boolean, default: false },
  isPortal: { type: Boolean, default: false },
  /** Relation counts keyed by related module, e.g. { request: 5, asset: 2 }. */
  relationCounts: { type: Object, default: () => ({}) },
  /** Approvals still awaiting a decision — shown in the Change/Release meta bar. */
  pendingApprovalCount: { type: Number, default: 0 },
  now: { type: Object, required: true },
  /** Fields hidden by the form config or a form rule — their meta entries go too. */
  hiddenFields: { type: Array, default: () => [] },
  /** Portal requester field-access list, as the sidebar reads it; unset = everything. */
  allowedFields: { type: Array, default: undefined },
})

const emit = defineEmits(['refresh', 'change', 'identifiedAsProblem', 'purchaseRequest'])

const { t, tc } = useI18n()

const { requestStatus, problemStatus, changeStatus, releaseStatus } = useStatusComputed()
const { priorities } = usePriorityComputed()
const { changeTypes } = useChangeTypeComputed()
const { releaseTypes } = useReleaseTypeComputed()
const { hasAiLicense } = useAiTextIntelligenceComputed()

// Problem meta chips read the same cached work units the Analysis tab renders,
// so opening the ticket costs one fetch, not two.
const { work: problemWork } = useTicketWork(
  computed(() => props.moduleName),
  computed(() => props.resource?.id),
  { enabled: () => props.moduleName === constants.PROBLEM }
)

// The API returns sentiment as a lowercase enum ("neutral"); the reference
// renders it title-cased next to the emoji.
const capitalize = (value) => (value ? value.charAt(0).toUpperCase() + value.slice(1) : value)

const isRequestModule = computed(
  () => props.moduleName === constants.REQUEST || props.moduleName === constants.SERVICE_CATALOG
)

// Same gate the V1 header uses: sentiment is an AI-licensed field and only
// exists on request-like modules.
const showSentiment = computed(
  () => hasAiLicense.value && !!props.resource.sentiment && isRequestModule.value && !props.isPortal
)

// Status ids are per-module: matching a Problem/Change/Release id against the
// request list never hits, which silently dropped the Status entry from the
// meta bar for every module but Request. Service catalog rides on request.
const moduleStatuses = computed(() => {
  if (props.moduleName === constants.PROBLEM) return problemStatus.value
  if (props.moduleName === constants.CHANGE) return changeStatus.value
  if (props.moduleName === constants.RELEASE) return releaseStatus.value
  return requestStatus.value
})

const currentStatus = computed(
  () => moduleStatuses.value?.find((s) => s.id === props.resource.statusId) || {}
)

const currentPriority = computed(
  () => priorities.value?.find((p) => p.id === props.resource.priorityId) || {}
)

const isChangeOrRelease = computed(
  () => props.moduleName === constants.CHANGE || props.moduleName === constants.RELEASE
)

// Change/Release statuses sit inside a stage, and both are named here —
// "Planning: In Progress" — as the reference does. The stage comes off the
// status itself, not the changeStage prop, which tracks prevStatusId while a
// transition is pending and would disagree with the name beside it.
const statusValue = computed(() => {
  const name = currentStatus.value.name
  if (!isChangeOrRelease.value) return name
  const stage = ticketStageLabel(props.moduleName, currentStatus.value.stage)
  return stage ? `${stage}: ${name}` : name
})

// The SLA state is a tag pill now, not a labelled KPI entry — the reference
// carries it as "SLA Due" / "SLA Overdue" / "SLA Breached" at the end of the
// row. The countdown the old entry showed rides along as the pill's tooltip.
// Not gated on hiddenFields: the badges here (Known Error, SLA, spam) stay
// visible through a rule Hide on their field, as the pre-v2 detail did.
const { tags: systemTags } = useSystemTagPills(
  computed(() => props.resource),
  computed(() => props.moduleName),
  { now: computed(() => props.now) }
)

// Same two gates the sidebar applies to a business field: a form-rule/config
// hide, and the portal's requester field-access list.
const isHidden = (paramName) =>
  props.hiddenFields.includes(paramName) ||
  (!!props.allowedFields && !props.allowedFields.includes(paramName))

function onTagClick(tag) {
  if (tag.key === 'identified_as_problem') emit('identifiedAsProblem')
  if (tag.key === 'purchase_request') emit('purchaseRequest')
}

function onTagClose(tag) {
  if (tag.key === 'spam') emit('change', { spam: false })
}

// Change/Release type name — the reference labels it plainly "Type", and keeps
// the entry in place when there is no type rather than resequencing the bar.
const ticketTypeEntry = computed(() => {
  const isRelease = props.moduleName === constants.RELEASE
  const id = isRelease ? props.resource.releaseTypeId : props.resource.changeTypeId
  const list = isRelease ? releaseTypes.value : changeTypes.value
  // The change/release-type APIs emit picker-shaped options (key/value/text/label)
  // and drop `name`, so reading `name` alone rendered the label and dot with no value.
  // An archived type is absent from that list — the sidebar picker back-fills it
  // with its own lookup, this falls back to the placeholder rather than vanishing.
  const match = id ? (list || []).find((item) => item.id === id) : undefined
  return {
    key: 'type',
    label: t('type'),
    color: match?.color,
    value: match ? match.text || match.label || match.name : '---',
  }
})

// "Jun 9, 11:10 PM → Jul 1, 12:11 PM". Rendered whenever either end is set, so a
// half-planned change still shows what it has.
const scheduleEntry = computed(() => {
  // A rule hiding both dates hides the window too; with one hidden the other still shows.
  const startDate = isHidden('startDate') ? undefined : props.resource.startDate
  const endDate = isHidden('endDate') ? undefined : props.resource.endDate
  if (!startDate && !endDate) return undefined
  const format = (v) => (v ? moment(Math.abs(v)).format('MMM D, h:mm A') : '—')
  return {
    key: 'schedule',
    label: props.moduleName === constants.RELEASE ? 'Release Schedule' : t('scheduled'),
    value: `${format(startDate)} → ${format(endDate)}`,
  }
})

// Work units carry rich text; a unit that was filled and then cleared leaves
// empty markup behind, which must not read as "Identified".
const hasWorkText = (unit) =>
  Boolean(
    (unit?.text || '')
      .replace(/<[^>]*>/g, '')
      .replace(/&nbsp;/g, ' ')
      .trim()
  )

const problemEntries = computed(() => {
  const rootCauseKnown = hasWorkText(problemWork.value.rootCause)
  const workaroundKnown = hasWorkText(problemWork.value.workaround)
  const affected = Object.values(props.relationCounts || {}).reduce((sum, n) => sum + (n || 0), 0)
  const entries = [
    {
      key: 'root_cause',
      label: t('rootcause'),
      color: rootCauseKnown ? 'var(--secondary-green)' : 'var(--neutral-regular)',
      value: rootCauseKnown ? 'Identified' : 'Not Identified',
    },
  ]
  entries.push({
    key: 'workaround',
    label: t('workaround'),
    color: workaroundKnown ? 'var(--secondary-green)' : 'var(--neutral-regular)',
    value: workaroundKnown ? t('available') : t('not_available'),
  })
  return entries
})

const metaEntries = computed(() => {
  const entries = []
  if (showSentiment.value) {
    entries.push({
      key: 'sentiment',
      label: t('sentiment'),
      value: capitalize(props.resource.sentiment),
    })
  }
  if (currentStatus.value.name && !isHidden('statusId')) {
    entries.push({
      key: 'status',
      label: t('status'),
      color: currentStatus.value.color,
      value: statusValue.value,
    })
  }
  if (currentPriority.value.name && !isHidden('priorityId')) {
    entries.push({
      key: 'priority',
      label: t('priority'),
      color: currentPriority.value.color,
      value: currentPriority.value.name,
    })
  }
  if (!isHidden('technicianId')) {
    entries.push({
      key: 'assignee',
      label: t('assignee'),
      // FlotoUserDrawer renders the name itself when a technician is set.
      value: props.resource.technicianId ? '' : t('unassigned'),
    })
  }
  // Change/Release carry their type and their scheduled window here, as the
  // reference does — the type is otherwise only reachable in the sidebar.
  if (isChangeOrRelease.value) {
    const typeKey = props.moduleName === constants.RELEASE ? 'releaseTypeId' : 'changeTypeId'
    if (ticketTypeEntry.value && !isHidden(typeKey)) entries.push(ticketTypeEntry.value)
    if (scheduleEntry.value) entries.push(scheduleEntry.value)
  }
  // Problem states what it knows and what it is affecting.
  if (props.moduleName === constants.PROBLEM) {
    entries.push(...problemEntries.value)
  }
  // Reference shows the outstanding approval count last.
  if (isChangeOrRelease.value && props.pendingApprovalCount > 0 && !props.isPortal) {
    entries.push({
      key: 'approvals',
      label: tc('approval', 2),
      color: 'var(--secondary-orange)',
      value: t('count_pending', { count: props.pendingApprovalCount }),
    })
  }
  return entries
})

defineExpose({ metaEntries, systemTags })
</script>
