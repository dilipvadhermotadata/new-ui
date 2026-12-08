<template>
  <DetailHeaderV2
    :resource="resource"
    :module-name="moduleName"
    :pill-text="resource.name"
    :title-text="resource.subject"
    :route-name="isPortal ? 'support-portal' : 'ticket'"
    :route-action="isPortal ? `view-${moduleName}` : 'view'"
    :route-params="isPortal ? {} : { ticketType: moduleName }"
    :is-portal="isPortal"
  >
    <template #before-title>
      <slot name="before-title" />
    </template>
    <template #title-append>
      <slot name="title-append" />
    </template>
    <template #actions>
      <!-- Self-contained: owns its type dropdown and selection drawer, so it
           adds without navigating anywhere. Only refreshes the tab counts
           afterwards. -->
      <AddRelationAction
        v-if="!isPortal"
        class="dv2-add-relation"
        :module-name="moduleName"
        :resource-id="resource.id"
        :disabled="disabled || relationRuleDisabled"
        @added="emit('relation-added', $event)"
      />
      <!-- Inline status change, as the prototype's "● Open ⌄" control. Commits
           through the same updateApi the sidebar uses, so one write path.
           Hidden in portal mode — requesters change status via the
           close/reopen actions the parent supplies, not a free picker. -->
      <!-- Change/Release statuses live inside a workflow stage, and a record
           can only move between the statuses of the stage it is currently in —
           the stage itself advances when a stage-closing status is picked. So
           the picker is scoped to `changeStage` for those two modules (the
           reference prototype lists exactly that stage's statuses under the
           stage name); every other module has one flat status list.
           While a stage status is rejected (prevStatusId set) the only legal
           move is Back to Planning, offered in the sidebar — so the picker is
           read-only then, as the pre-v2 stage strip was. In the approval stage
           it is hidden outright: approvals move the status, not the picker. -->
      <FlotoStatusPicker
        v-if="showStatusPicker"
        :model-value="resource.statusId"
        :module-name="moduleName"
        :stage="stageScope"
        :searchable="!stageScope"
        :disabled="isStatusLocked"
        :hidden-options-keys="statusRules.hiddenOptionsKeys || []"
        :visible-options-keys="statusRules.visibleOptionsKeys || []"
        @update:model-value="handleStatusChange"
      >
        <!-- Stage name as the menu's heading, replacing the search box the
             flat list gets — the options below it are bare status names once
             `stage` is set, so without it they read without their context. -->
        <template v-if="stageScope" #before-menu>
          <!-- Same weight/tone as the sidebar card sub-headings, sitting where the
               flat list draws its search box. -->
          <div
            class="px-2 pb-1.5 pt-1 text-[length:var(--text-caption)] font-semibold text-[var(--detail-text-muted,var(--neutral-regular))]"
          >
            {{ currentStageLabel }}
          </div>
        </template>
        <!-- Same split-button shape as Add Relation; the picker's own default
             trigger is a tag, which reads as a value rather than a control. -->
        <template #trigger="{ toggle, currentItem, isOpen }">
          <SplitButton
            class="dv2-status-trigger"
            :open="isOpen"
            :disabled="isStatusLocked"
            :caret-label="t('status')"
            @click="toggle"
            @toggle="toggle"
          >
            <FlotoDot :bg="(currentItem || currentStatus).color" />
            {{ statusTriggerLabel || t('status') }}
          </SplitButton>
        </template>
      </FlotoStatusPicker>
      <slot name="actions" />
    </template>
  </DetailHeaderV2>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { stageConstants, ticketStageLabel } from '@/utils/status'
import { useStatusComputed } from '@/state/status/helpers'
import SplitButton from '@/components/split-button/split-button.vue'
import AddRelationAction from '@/components/relation/add-relation-action.vue'
import DetailHeaderV2 from '@/components/detail-card/detail-header-v2.vue'

defineOptions({ name: 'TicketDetailHeaderV2' })

const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, default: 'request' },
  disabled: { type: Boolean, default: false },
  updateApi: { type: Function, required: true },
  isPortal: { type: Boolean, default: false },
  // Change/Release only: the stage the record currently sits in. Tracks
  // prevStatusId while a stage status is rejected, which is exactly the stage
  // whose statuses must stay pickable.
  changeStage: { type: String, default: undefined },
  // Read separately from `disabled`, which folds in isChangeDisabled — see
  // showStatusPicker below.
  isTicketClosed: { type: Boolean, default: false },
  singleFieldRulesStateFn: { type: Function, default: () => ({}) },
  /** Status hidden by the form config or a form rule. */
  statusHidden: { type: Boolean, default: false },
})

const emit = defineEmits(['relation-added', 'edit'])

const { t } = useI18n()
const statusComputed = useStatusComputed()

const isChangeOrRelease = computed(
  () => props.moduleName === constants.CHANGE || props.moduleName === constants.RELEASE
)

// Per-module list, not the hardcoded request one this used to read — a Change
// status id never resolved against request statuses, so the trigger fell back
// to the bare "Status" label whenever the picker had not been opened yet.
const moduleStatuses = computed(() => statusComputed[`${props.moduleName}Status`]?.value || [])

const currentStatus = computed(
  () => moduleStatuses.value.find((s) => s.id === props.resource.statusId) || {}
)

const stageScope = computed(() =>
  isChangeOrRelease.value ? props.changeStage || undefined : undefined
)

const currentStageLabel = computed(() => ticketStageLabel(props.moduleName, props.changeStage))

const statusRules = computed(() => props.singleFieldRulesStateFn('statusId') || {})

// The Relations tab is hidden while the count is 0, so this button is the only
// way to create the first relation — without the `relation_tab` rule a form
// rule disabling that tab would be circumventable from here.
const relationRuleDisabled = computed(
  () => !!(props.singleFieldRulesStateFn('relation') || {}).disable
)

// `disabled` folds in detail.vue's isChangeDisabled, which is true for the
// approval and review stages (stageTabMap lists 'field_update' there). That
// flag locks the record's FIELDS in those stages — it was never meant to reach
// the stage status, and the pre-v2 ChangeStagesContainer was rendered with no
// `disabled` binding at all for exactly that reason. Gating the picker on it
// left a Change parked in "Review: Failed" with no way out of the stage.
// Change/Release therefore honour only the gates v1 honoured: the ticket being
// closed, a rejected stage status, and the statusId form rule.
// In the APPROVAL stage the status is moved by the approvals themselves, so
// there is no pickable option at all — v1 rendered it as plain read-only text
// (`stage.key === 'approval'` branch), no control. Hide the picker rather than
// offering a dead one.
const showStatusPicker = computed(() => {
  if (props.isPortal || props.statusHidden) return false
  if (isChangeOrRelease.value)
    return !props.isTicketClosed && props.changeStage !== stageConstants.APPROVAL
  return !props.disabled
})

const isStatusLocked = computed(
  () => !!statusRules.value.disable || (isChangeOrRelease.value && !!props.resource.prevStatusId)
)

// Change/Release status names repeat across stages ("In Progress", "Completed"),
// so the trigger keeps the stage prefix the store already builds into `text`;
// the options inside the menu drop it, being scoped to one stage already.
const statusTriggerLabel = computed(() => {
  const status = currentStatus.value
  if (!status.id) return ''
  return isChangeOrRelease.value ? status.text || status.name : status.name
})

function handleStatusChange(statusId) {
  if (statusId && statusId !== props.resource.statusId) {
    props.updateApi({ statusId })
  }
}
</script>
