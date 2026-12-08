<template>
  <!-- Chrome only — the row keeps its own internal layout. `bordered`/`padded`
       follow the layout prop: the V2 detail's list gets the card, every other
       surface keeps the flat row. -->
  <DetailCard
    class="task-item !pl-3.5"
    :class="{ 'task-done': isDone }"
    dense
    :bordered="isCard"
    :padded="isCard"
  >
    <MRow :gutter="0">
      <MCol>
        <MRow>
          <MCol>
            <div class="heading">
              <div class="heading__main flex flex-1 items-center">
                <!-- V2 renders done-state as a checkbox in front of the row (the
                   prototype's closed tasks are ticked), replacing the separate
                   Close/Reopen button below. Same handler either way. -->
                <MCheckbox
                  v-if="isCard && !effectiveDisabled && (isDone ? canReopenTask : canCloseTask)"
                  :checked="isDone"
                  :aria-label="isDone ? t('reopen') : t('close')"
                  class="task-v2-check !mr-2"
                  @change="handleChangeStatus(isDone ? 'open' : 'closed')"
                />
                <span
                  v-if="allowTaskHeader"
                  class="resource-name-pill mr-2 flex items-center whitespace-nowrap"
                >
                  <MIcon v-if="!isCard" :name="'tasks'" :size="lg" class="mr-1" />
                  {{ task.name }}
                </span>
                <span v-if="allowTaskHeader" class="task-subject">
                  <MTooltip>
                    <template v-slot:trigger>
                      <span> {{ task.subject }} </span>
                    </template>
                    {{ task.subject }}
                  </MTooltip>
                </span>
                <MTooltip
                  v-if="
                    allowEdit && !effectiveDisabled && !isDone && canUpdateTask(task.moduleName)
                  "
                >
                  <template v-slot:trigger>
                    <MButton
                      class="!ml-2 icon-button rounded"
                      variant="default"
                      @click="emit('edit', task)"
                    >
                      <MIcon
                        :id="`edit-btn-${task.name}:${task.subject}`"
                        variant="default"
                        name="lucide-square-pen"
                        size="lg"
                      />
                    </MButton>
                  </template>
                  {{ t('edit') }}
                </MTooltip>
                <slot name="task-actions">
                  <MTooltip v-if="!isInActiveTask">
                    <template v-slot:trigger>
                      <FlotoTaskDrawer
                        :default-task="task"
                        :disabled="effectiveDisabled"
                        :details-disabled="detailsDisabled"
                        :parent-id="task.parentId"
                        :module-name="task.moduleName"
                        :is-resource-archived="isResourceArchived"
                        :hide-conversation="isInActiveTask"
                        :hide-work="isInActiveTask"
                        @remove="emit('remove', task)"
                        @update="emit('update', $event)"
                      >
                        <template v-slot:trigger="{ open }">
                          <MButton
                            id="view-details-btn"
                            variant="default"
                            class="!ml-1 icon-button rounded"
                            @click="open"
                          >
                            <MIcon size="lg" name="lucide-eye" />
                          </MButton>
                        </template>
                      </FlotoTaskDrawer>
                    </template>
                    {{ t('view') }}
                  </MTooltip>
                  <div v-if="isDone" class="check-icon-button !ml-2 rounded" :style="closeStyle">
                    <MIcon name="double-check-alt" size="lg" />
                  </div>

                  <MTooltip v-else-if="(overDue !== false || dueIn !== false) && !isInActiveTask">
                    <template v-slot:trigger>
                      <a class="cursor-default">
                        <div class="clock-icon-button rounded !ml-2" :style="clockStyle">
                          <MIcon name="lucide-clock" size="sm" />
                        </div>
                      </a>
                    </template>
                    {{ overDue || dueIn }} <br />
                    ({{ datetime(task.timeRange.endTime) }})
                  </MTooltip>
                </slot>
              </div>
              <div class="flex items-center">
                <slot name="task-actions">
                  <div
                    v-if="!effectiveDisabled && !isCard"
                    class="status-button ml-2 flex items-center cursor-pointer"
                    @click="
                      canReopenTask && isDone
                        ? handleChangeStatus('open')
                        : canCloseTask && !isDone
                          ? handleChangeStatus('closed')
                          : null
                    "
                  >
                    <div class="button-content">
                      <MIcon :name="isDone ? 'reopen' : 'double-check-alt'" size="lg" />
                      <span class="button-text">
                        {{ isDone ? t('reopen') : t('close') }}
                      </span>
                    </div>
                  </div>
                </slot>
                <FlotoDeleteBtn
                  v-if="allowTaskDeleteAction && canArchiveTask(task.moduleName)"
                  :id="`delete-btn-${task.name}:${task.subject}`"
                  size="lg"
                  class="mx-1"
                  :message="t('confirm_delete_item', { item: tc('task') })"
                  @confirm="emit('remove')"
                />
              </div>
            </div>
          </MCol>
        </MRow>
        <FlotoForm>
          <template #default>
            <MRow class="mb-1 ml-2 task-fields-row" :gutter="8">
              <MCol
                v-if="allowedSystemFields.indexOf('statusId') >= 0"
                auto-size
                class="task-field-col"
              >
                <FlotoFormItem :label="fieldLabel(t('status'))" :validation-label="t('status')">
                  <FlotoStatusPicker
                    :model-value="task.statusId"
                    module-name="task"
                    :disabled="
                      isDisabledUserToReopenClosedTasks ||
                      isDone ||
                      !canUpdateTaskStatus(task.moduleName) ||
                      singleFieldRulesStateFn('statusId').disable
                    "
                    :allowed-status="isProjectMilestoneTask ? ['open', 'closed', 'cancelled'] : []"
                    @update:model-value="handleChange({ statusId: $event })"
                  >
                  </FlotoStatusPicker>
                </FlotoFormItem>
              </MCol>
              <MCol
                v-if="allowedSystemFields.indexOf('priorityId') >= 0"
                auto-size
                class="task-field-col"
              >
                <FlotoFormItem :label="fieldLabel(t('priority'))" :validation-label="t('priority')">
                  <FlotoPriorityPicker
                    :model-value="task.priorityId"
                    :disabled="
                      effectiveDisabled ||
                      detailsDisabled ||
                      isDone ||
                      !canUpdateTaskPriority(task.moduleName) ||
                      singleFieldRulesStateFn('priorityId').disable
                    "
                    @update:model-value="handleChange({ priorityId: $event })"
                  >
                  </FlotoPriorityPicker>
                </FlotoFormItem>
              </MCol>
              <MCol
                v-if="allowedSystemFields.indexOf('taskTypeId') >= 0"
                auto-size
                class="task-field-col"
              >
                <FlotoFormItem
                  :label="fieldLabel(tc('task_type'))"
                  :validation-label="tc('task_type')"
                >
                  <div class="task-field-inline flex items-center gap-1">
                    <MIcon v-if="isCard" name="lucide-tag" size="md" class="text-light" />
                    <FlotoTaskTypePicker
                      :model-value="task.taskTypeId"
                      :disabled="
                        effectiveDisabled ||
                        isProjectMilestoneTask ||
                        detailsDisabled ||
                        isDone ||
                        !canUpdateTask(task.moduleName) ||
                        singleFieldRulesStateFn('taskTypeId').disable
                      "
                      @update:model-value="handleChange({ taskTypeId: $event })"
                    >
                    </FlotoTaskTypePicker>
                  </div>
                </FlotoFormItem>
              </MCol>
              <MCol
                v-if="allowedSystemFields.indexOf('groupId') >= 0"
                auto-size
                class="task-field-col"
              >
                <FlotoFormItem
                  :label="fieldLabel(tc('user_group'))"
                  :validation-label="tc('user_group')"
                >
                  <div class="task-field-inline flex items-center gap-1">
                    <MIcon v-if="isCard" name="lucide-users" size="md" class="text-light" />
                    <component
                      :is="
                        task.moduleName === Constants.PROJECT && hasProjectRequesterLicense
                          ? 'FlotoUserGroupPicker'
                          : 'FlotoTechnicianGroupPicker'
                      "
                      :as-input="false"
                      :model-value="task.groupId"
                      :disabled="
                        effectiveDisabled ||
                        detailsDisabled ||
                        isDone ||
                        !canUpdateTask(task.moduleName) ||
                        singleFieldRulesStateFn('groupId').disable
                      "
                      @update:model-value="handleChange({ groupId: $event })"
                    >
                    </component>
                  </div>
                </FlotoFormItem>
              </MCol>
              <MCol
                v-if="allowedSystemFields.indexOf('technicianId') >= 0"
                auto-size
                class="task-field-col"
              >
                <FlotoFormItem
                  :label="fieldLabel(tc('assignee'))"
                  :validation-label="tc('assignee')"
                >
                  <component
                    :is="
                      task.moduleName === Constants.PROJECT && hasProjectRequesterLicense
                        ? 'FlotoRequesterPicker'
                        : 'FlotoTechnicianPicker'
                    "
                    :model-value="task.technicianId"
                    size="default"
                    :disabled="
                      effectiveDisabled ||
                      detailsDisabled ||
                      isDone ||
                      !canAssignTask(task.moduleName) ||
                      singleFieldRulesStateFn('technicianId').disable
                    "
                    keep-unassigned
                    :group-id="task.groupId"
                    change-technician-on-group-change
                    @update:model-value="handleChange({ technicianId: $event })"
                  >
                  </component>
                </FlotoFormItem>
              </MCol>
              <MCol
                v-if="
                  allowedSystemFields.indexOf('startTime') >= 0 ||
                  allowedSystemFields.indexOf('endTime') >= 0
                "
                auto-size
                class="task-field-col task-date-col"
              >
                <FlotoFormItem
                  :label="fieldLabel(dateRangeLabel)"
                  :validation-label="dateRangeLabel"
                >
                  <div class="task-field-inline ml-2 flex items-center gap-1">
                    <MIcon v-if="isCard" name="lucide-calendar" size="md" class="text-light" />
                    <template
                      v-if="(task.timeRange || {}).startTime || (task.timeRange || {}).endTime"
                    >
                      <span v-if="allowedSystemFields.indexOf('startTime') >= 0">{{
                        datetime((task.timeRange || {}).startTime)
                      }}</span>
                      <span
                        v-if="
                          (task.timeRange || {}).startTime &&
                          (task.timeRange || {}).endTime &&
                          allowedSystemFields.indexOf('endTime') >= 0 &&
                          allowedSystemFields.indexOf('startTime') >= 0
                        "
                        class="text-center my-1"
                      >
                        {{ isCard ? '→' : '-' }}
                      </span>
                      <span v-if="allowedSystemFields.indexOf('endTime') >= 0">{{
                        datetime(task.timeRange.endTime)
                      }}</span>
                    </template>
                    <template v-else> --- </template>
                  </div>
                </FlotoFormItem>
              </MCol>
              <MCol
                v-if="
                  task.moduleName === Constants.PROJECT &&
                  allowedSystemFields.indexOf('completion') >= 0
                "
                auto-size
                class="task-field-col"
              >
                <FlotoFormItemReadOnly :label="tc('completion', 2)">
                  {{ task.completion || 0 }} %
                </FlotoFormItemReadOnly>
              </MCol>
              <MCol
                v-if="
                  task.moduleName === Constants.PROJECT &&
                  allowedSystemFields.indexOf('duration') >= 0
                "
                auto-size
                class="task-field-col"
              >
                <FlotoFormItemReadOnly :label="`${t('duration_days')}`">
                  {{ tc('count_days', task.duration, { count: task.duration || 0 }) }}
                </FlotoFormItemReadOnly>
              </MCol>
              <MCol
                v-if="
                  task.moduleName === Constants.PROJECT &&
                  allowedSystemFields.indexOf('estimatedTime') >= 0
                "
                auto-size
                class="task-field-col"
              >
                <FlotoFormItemReadOnly
                  :label="`${t('estimates_unit', { unit: tc(task.estimatedTimeUnit, 2) })}`"
                >
                  {{ task.estimatedTime || 0 }}
                  {{ tc(task.estimatedTimeUnit, 2) }}
                </FlotoFormItemReadOnly>
              </MCol>
            </MRow>
          </template>
          <template #submit>
            <span />
          </template>
        </FlotoForm>
      </MCol>
    </MRow>
  </DetailCard>
</template>

<script setup>
import { computed, inject, onMounted } from 'vue'
import Pick from 'lodash/pick'
import Moment from 'moment'
import { getTagStyleFromColor } from '@/utils/color'
import { getFieldByRequesterAccess } from '@/modules/support-portal/helpers/field-access'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useLicenseComputed } from '@/state/license'
import { useAuthComputed } from '@/state/auth/helpers'
import { useFormComputed, useFormStore } from '@/state/form'
import { useFormMethods } from '@/state/form/helpers'
import { useTaskComputed, useTaskMethods } from '@/state/task'
import { useStatusComputed, useStatusMethods } from '@/state/status'
import { usePreferenceComputed } from '@/state/preference'
import { useTaskPermissions } from '@/composables/useTaskPermission'
import duration from '@/filters/duration'
import datetime from '@/filters/datetime'
import DetailCard from '@/components/detail-card/detail-card.vue'
import { useAuthStore } from '@/state/auth/authStore'

defineOptions({ name: 'Task' })

const { t, tc } = useI18n()
const props = defineProps({
  task: { type: Object, required: true },
  markBgColor: { type: Boolean, default: false },
  allowEdit: { type: Boolean, default: false },
  allowTaskHeader: { type: Boolean, default: true },
  disabled: { type: Boolean, default: false },
  parentInStage: { type: Boolean, default: false },
  allowDelete: { type: Boolean, default: false },
  isInActiveTask: { type: Boolean, default: false },
  detailsDisabled: { type: Boolean, default: false },
  // 'card' (V2 detail list: checkbox, glyphs, no labels) or 'classic' (labels above pickers).
  layout: { type: String, default: 'classic', validator: (v) => ['card', 'classic'].includes(v) },
  isResourceArchived: { type: Boolean, default: false },
})

const emit = defineEmits(['edit', 'remove', 'update'])

const formRulesContext = inject('formRulesContext', {
  fieldRulesState: {},
})

const isCard = computed(() => props.layout === 'card')

// The classic row keeps labels; the card uses glyphs instead.
const fieldLabel = (text) => (isCard.value ? '' : text)

const { isPortalLogin, user } = useAuthComputed()
const { taskTypeOptions } = useTaskComputed()
const { initTaskType } = useTaskMethods()
const { taskStatus } = useStatusComputed()
const { hasProjectRequesterLicense } = useLicenseComputed()
const { allowUserToDeleteTasks, allowUserToReopenClosedTasks, theme } = usePreferenceComputed()
const { taskForm } = useFormComputed()
const { canUpdateTask, canUpdateTaskStatus, canUpdateTaskPriority, canAssignTask, canArchiveTask } =
  useTaskPermissions()
const { fetchTaskForm } = useFormMethods()

const { findStatus, fetchTaskStatus } = useStatusMethods()

const taskFindStatus = (statusName) => findStatus(Constants.TASK, statusName)

const formStore = useFormStore()

const taskFields = (args = {}) => formStore.taskFields(args)

const taskPortalFields = computed(() => formStore.getPortalFields(Constants.TASK))

const allowedSystemFields = computed(() => {
  let fields = []

  if (isPortalLogin.value) {
    fields = getFieldByRequesterAccess(taskPortalFields.value, user.value)
  } else {
    fields = taskFields({
      exclude: [],
    })
  }

  return fields.filter((f) => f.isSystemField).map((f) => f.paramName)
})

const dateRangeLabel = computed(() => {
  const hasStart = allowedSystemFields.value.indexOf('startTime') >= 0
  const hasEnd = allowedSystemFields.value.indexOf('endTime') >= 0
  return `${hasStart ? t('start') : ''} ${t('date')} ${hasStart && hasEnd ? ' - ' : ''} ${
    hasEnd ? t('end') : ''
  } ${t('date')}`
})

const isProjectMilestoneTask = computed(() => {
  const taskTypeId = (taskTypeOptions.value.find((t) => t.systemName === 'Milestone') || {}).id
  if (props.task.moduleName === Constants.PROJECT && props.task.taskTypeId === taskTypeId) {
    return true
  }
  return false
})

const isDone = computed(() => {
  const closedStatus = taskFindStatus('closed')
  if (closedStatus) {
    return closedStatus.id === props.task.statusId
  }
  return false
})

const overDue = computed(() => {
  if (isDone.value) {
    return false
  }
  if (!(props.task.timeRange || {}).endTime) {
    return false
  }
  const diff = Moment().unix() * 1000 - props.task.timeRange.endTime
  if (diff > 0) {
    return `${t('overdue_by_duration', { duration: duration(diff) })}`
  }
  return false
})

const dueIn = computed(() => {
  if (isDone.value) {
    return false
  }
  if (!(props.task.timeRange || {}).endTime) {
    return false
  }
  const diff = Math.abs(Moment().unix() * 1000 - props.task.timeRange.endTime)
  return `${t('due_in_duration', { duration: duration(diff) })}`
})

// Staged parent still blocks add/edit/status-change (BE keeps enforcing this via
// validateTaskParentState); only deletion is exempt.
const effectiveDisabled = computed(() => props.disabled || props.parentInStage)

const isDisabledUserToReopenClosedTasks = computed(() => {
  const currentTask = taskStatus.value.find((f) => f.key === props.task.statusId)
  if (effectiveDisabled.value) {
    return true
  }
  if (props.detailsDisabled) {
    return true
  }
  if (
    currentTask &&
    !allowUserToReopenClosedTasks.value &&
    (currentTask.systemName || '').toLowerCase() === 'closed'
  ) {
    return true
  }
  return false
})

const allowTaskDeleteAction = computed(() => {
  if (allowUserToDeleteTasks.value) {
    return !props.disabled && props.allowDelete
  }
  return false
})

const canReopenTask = computed(() => canUpdateTaskStatus(props.task.moduleName))
const canCloseTask = computed(() => canUpdateTaskStatus(props.task.moduleName))

const closeStyle = computed(() => {
  const checkColor = getComputedStyle(document.documentElement).getPropertyValue(
    '--primary-button-bg'
  )
  return getTagStyleFromColor(checkColor, theme.value)
})

const clockStyle = computed(() => {
  const checkColor = getComputedStyle(document.documentElement).getPropertyValue(
    overDue.value ? '--error-button-bg' : '--success-button-bg'
  )
  const borderColor = overDue.value ? '--secondary-red' : '--secondary-green'
  return getTagStyleFromColor(checkColor, theme.value, borderColor)
})

// Methods
const handleChange = (change) => {
  emit('update', { ...props.task, ...change })
}

const handleChangeStatus = (status) => {
  const foundStatus = taskFindStatus(status)
  if (!foundStatus) {
    console.error(`Status '${status}' not found for task module`)
    return
  }
  const change = {
    statusId: foundStatus.id,
  }
  handleChange(change)
}

const singleFieldRulesStateFn = (paramName) => {
  if (!paramName) {
    return {}
  }

  const form = taskForm.value
  const fields = form ? form.fields || [] : []

  const currentField = (fields || []).find((f) => f.paramName === paramName)

  if (isPortalLogin.value) {
    const prepairedRuleState = {
      ...(formRulesContext.fieldRulesState || {}),

      [paramName]: {
        ...((formRulesContext.fieldRulesState || {})[paramName] || {}),

        disable:
          !(currentField || {}).requesterCanEdit ||
          ((formRulesContext.fieldRulesState || {})[paramName] || {}).disable,
      },
    }

    return (prepairedRuleState || {})[paramName] || {}
  } else {
    return (formRulesContext.fieldRulesState || {})[paramName] || {}
  }
}

onMounted(() => {
  fetchTaskForm()
})
</script>

<style lang="less" scoped>
/* Prototype card treatment, applied ONLY inside the V2 ticket detail surface.
   .detail-v2-root is an ancestor there (detail-v2.vue) — Vue's scoped compiler only
   attaches the data attribute to the last selector, so this stays an ordinary
   descendant match and does not leak. my-tasks, service-catalog and the
   support portal render this same component and keep the existing flat row. */
.detail-v2-root {
  /* Geometry only — colours stay the shared .resource-name-pill primary so the
     task id reads as the same chip as every other resource id. */
  .resource-name-pill {
    padding: 2px 6px;
    font-size: var(--text-caption);
    font-weight: 600;
    line-height: 16.5px;
  }

  .task-item.task-done .task-subject {
    color: var(--detail-text-muted);
    text-decoration: line-through;
  }

  .task-item.task-done .check-icon-button {
    display: none;
  }

  .task-fields-row {
    row-gap: 8px;
  }

  .task-date-col {
    flex: 1 1 auto !important;
    min-width: 200px;
    max-width: 100%;

    .task-field-inline {
      margin-left: 0;
    }
  }
  .task-field-col:not(.task-date-col) {
    flex: 0 0 auto !important;
    margin-right: 8px;
  }

  /* Hover reads as a fill, not an accented border — matches the relation and
     approval cards on this surface. */
  .task-item:hover {
    background: var(--detail-surface);
  }

  .task-item .heading :deep(button) {
    opacity: 0;
    /* background/colour included so the hover tint eases in like the
       prototype's `transition-colors` instead of snapping. */
    transition:
      opacity 0.15s,
      background-color 0.15s,
      color 0.15s;
  }
  .task-item:hover .heading :deep(button),
  .task-item:focus-within .heading :deep(button) {
    opacity: 1;
  }
  .task-item .heading .task-subject {
    flex: 1 1 auto;
    min-width: 0;
    max-width: none !important;
  }

  .task-item .heading :deep(button) {
    width: 22px !important;
    height: 22px !important;
    min-width: 22px !important;
    padding: 4px !important;
    border: 0 !important;
    border-radius: 4px !important;
    background: transparent !important;
    box-shadow: none !important;
    color: var(--detail-text-muted) !important;
  }
  /* Edit / view: neutral at rest, accent on hover. Scoped to .icon-button so
     it cannot reach the delete button, which owns a different colour. */
  .task-item .heading :deep(.icon-button:hover) {
    background: var(--neutral-lightest) !important;
    color: var(--primary) !important;
  }

  /* Delete stays danger-coloured throughout; only the tint behind it appears
     on hover. Uses the component's real class rather than an attribute guess. */
  .task-item .heading :deep(.delete-icon-button) {
    color: var(--error-button-bg) !important;
  }
  .task-item .heading :deep(.delete-icon-button:hover) {
    background: var(--tag-red-bg) !important;
    color: var(--error-button-bg) !important;
  }
}

.heading {
  display: flex;
  flex: 1;
  align-items: center;
  margin-bottom: 8px;
  position: relative;
  padding-right: 0;

  .mark-icon {
    position: absolute;
    top: 0;
    right: 5px;
  }
}

/* Title/actions row inside .heading. Grows so the trailing action cluster is
   pushed to the right edge. */
/* Task id uses the shared .resource-name-pill chip; the V2 detail surface only
   tightens its geometry (.detail-v2-root .resource-name-pill below). */
/* Single-line, ellipsised subject; width capped by an inline max-width. The V2
   surface additionally lets it flex-grow. */
.task-subject {
  display: inline-block;
  margin-right: 8px;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-weight: 600 !important;

  /* Flat-row surfaces (my-tasks, service-catalog, the portal) lay this out
     inline rather than in a flex row, so the ellipsis needs an explicit cap.
     The 650px is what the nav rail + page gutters take on those pages; the
     detail surface overrides this to none, where flex sizing does the job. */
  max-width: calc(100vw - 650px);
}

/* Icon + inline picker pairs in the meta field row. */
// Compacts the inline-editable status/priority/type/group/assignee/date
// pickers into tighter, chip-like columns instead of wide evenly-spaced
// grid cells — pickers themselves stay fully interactive/unchanged.
.task-fields-row {
  flex-wrap: wrap;
  row-gap: 4px;
}

.task-field-col {
  min-width: 0;

  :deep(.ant-form-item) {
    margin-bottom: 0;
  }

  :deep(.ant-form-item-label) {
    padding-bottom: 0;

    > label {
      height: auto;
      font-size: var(--text-caption);
      color: var(--neutral-regular);
    }
  }
}

.status-button {
  border-radius: 8px;
  display: flex;
  gap: 4px;
  align-items: center;
  justify-content: center;
  min-width: 26px;
  padding: 4px 6px;
  background-color: var(--primary);
  transition: all 0.3s ease-in-out;
  animation: fade-in 0.3s ease-in-out;
  color: var(--primary-contrast-text, var(--page-background-color));

  @keyframes fade-in {
    from {
      opacity: 0;
      transform: translateY(-5px);
    }

    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .button-content {
    display: flex;
    align-items: center;
    white-space: nowrap;
  }

  .button-text {
    max-width: 0;
    margin-left: 0;
    overflow: hidden;
    opacity: 0;
    transition: all 0.3s ease-in-out;
  }

  &:hover {
    .button-text {
      max-width: 200px;
      margin-left: 8px;
      opacity: 1;
      animation: text-fade 0.3s ease-in-out;
    }
  }
}

:global {
  @keyframes fade-in {
    from {
      opacity: 0;
      transform: translateY(-5px);
    }

    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
}

:global {
  @keyframes text-fade {
    from {
      opacity: 0;
    }

    to {
      opacity: 1;
    }
  }
}
</style>
