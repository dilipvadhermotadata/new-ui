<template>
  <div class="flex flex-1 min-w-0 select-none">
    <div
      class="plan-item group/row relative flex flex-1 min-w-0 items-center gap-3"
      :class="
        isSummary
          ? 'plan-item--summary cursor-pointer bg-[var(--detail-surface)] px-3 py-4'
          : [
              'plan-item--card rounded-lg border border-[var(--detail-border)] py-4 pr-4 pl-12 transition hover:border-[var(--border-color-hover)] hover:shadow-[0_1px_3px_var(--neutral-shadow-light)]',
              isSubTask
                ? 'plan-item--sub bg-[var(--detail-surface)]'
                : 'bg-[var(--page-background-color)]',
            ]
      "
      @click="isSummary && toggleExpand && toggleExpand()"
    >
      <span
        v-if="isSummary"
        class="detail-text-muted flex size-6 shrink-0 items-center justify-center rounded"
      >
        <MIcon :name="chevronIcon" size="sm" />
      </span>
      <!-- Wrapped: `.ant-btn` is un-layered `position: relative`, so the pin lives on the span. -->
      <span
        v-else-if="hasChildren"
        class="plan-item__gutter absolute top-1/2 left-2.5 flex -translate-y-1/2"
        @click.stop
      >
        <MTooltip>
          <template #trigger>
            <MButton
              shape="circle"
              variant="transparent"
              size="small"
              :shadow="false"
              :aria-label="tc(item.expanded ? 'collapse' : 'expand')"
              @click="toggleExpand && toggleExpand()"
            >
              <MIcon :name="chevronIcon" size="sm" class="detail-text-muted" />
            </MButton>
          </template>
          {{ tc(item.expanded ? 'collapse' : 'expand') }}
        </MTooltip>
      </span>
      <span
        v-else-if="!disabled"
        class="plan-item__gutter plan-item__grip detail-text-muted absolute top-1/2 left-3.5 flex -translate-y-1/2 cursor-grab opacity-0 transition-opacity group-hover/row:opacity-100! group-focus-within/row:opacity-100!"
      >
        <!-- Reveal utilities carry `!`: the UI kit's un-layered .opacity-0 outranks layered group-hover. -->
        <MIcon name="grip-vertical" size="sm" :aria-label="t('drag_to_reorder')" />
      </span>

      <div class="min-w-0 flex-1">
        <template v-if="isSummary">
          <div class="flex items-center gap-2.5">
            <span class="detail-title truncate">{{ item.name }}</span>
            <span
              class="plan-count-pill shrink-0 rounded-xs bg-[var(--page-background-color)] px-1.5 py-0.5 text-caption font-medium shadow-[inset_0_0_0_1px_var(--detail-border)]"
            >
              {{ tc('count_items', childCount, { count: childCount }) }}
            </span>
          </div>
          <div class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
            <MTooltip>
              <template #trigger>
                <span class="detail-text-muted inline-flex items-center gap-1 text-sm">
                  <MIcon name="calendar" size="xs" />
                  {{ dateRangeText }}
                </span>
              </template>
              {{ t('start_date_end_date') }}
            </MTooltip>
            <MTooltip v-if="overDue">
              <template #trigger>
                <span :class="[tagBase, 'plan-tag--danger bg-[var(--detail-tag-danger-bg)]']">{{
                  tc('overdue')
                }}</span>
              </template>
              {{ overDue }}
            </MTooltip>
          </div>
        </template>

        <template v-else>
          <div class="flex items-center gap-2 min-w-0">
            <span class="flex size-4 shrink-0 items-center justify-center" @click.stop>
              <MTooltip v-if="isMilestone">
                <template #trigger>
                  <span
                    class="block size-[9px] rotate-45 rounded-xs bg-[var(--secondary-yellow)]"
                  />
                </template>
                {{ tc('milestone') }}
              </MTooltip>
              <ColorPicker
                v-else
                :disabled="disabled"
                :model-value="item.color"
                @update:model-value="
                  $emit('update', {
                    type: item.type,
                    taskId: item.taskId,
                    taskParentId: item.taskParentId,
                    taskParentModel: item.taskParentModel,
                    color: $event,
                  })
                "
              />
            </span>
            <span v-if="canToggleDone" class="flex shrink-0" @click.stop>
              <MCheckbox
                :checked="isDone"
                :aria-label="isDone ? t('reopen') : t('close')"
                @change="handleToggleDone"
              />
            </span>
            <span
              class="plan-item__id resource-name-pill mr-0! shrink-0 whitespace-nowrap px-1.5! py-0.5! text-caption! font-semibold!"
            >
              {{ item.name }}
            </span>
            <!-- MDrawer wraps its trigger in a bare span; without min-w-0 on it the subject can't ellipsise. -->
            <span class="flex min-w-0 [&>span]:flex [&>span]:min-w-0">
              <FlotoTaskDrawer
                :disabled="disabled || !canUpdateTask(item.moduleName)"
                :default-task="{ ...item, id: item.taskId }"
                @update="($event) => handleTaskDetailUpdate($event, item)"
              >
                <template #trigger="{ open }">
                  <FlotoAnchorLink
                    class="plan-item__subject min-w-0 truncate text-base font-medium"
                    :class="{ 'plan-item__subject--done': isDone }"
                    @click.stop="open"
                  >
                    {{ item.subject }}
                  </FlotoAnchorLink>
                </template>
              </FlotoTaskDrawer>
            </span>
            <MTooltip v-if="hasChildren">
              <template #trigger>
                <span
                  class="shrink-0 tabular-nums"
                  :class="[
                    tagBase,
                    doneChildCount === childCount
                      ? 'plan-tag--success bg-[var(--detail-tag-success-bg)]'
                      : 'plan-tag--neutral bg-[var(--detail-tag-neutral-bg)]',
                  ]"
                >
                  {{ doneChildCount }}/{{ childCount }}
                </span>
              </template>
              {{ t('sub_tasks_completed', { done: doneChildCount, total: childCount }) }}
            </MTooltip>
          </div>

          <!-- flex-wrap breaks between fields first; a field only truncates once a line is narrower than it. -->
          <div class="plan-item__meta mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <span class="w-[150px] min-w-0">
              <FlotoUserDrawer
                v-if="item.technicianId"
                show-avatar
                :size="16"
                :user-id="item.technicianId"
                :disabled="true"
              />
              <span v-else class="detail-text-muted text-sm">{{ tc('unassigned') }}</span>
            </span>
            <span class="w-[110px] min-w-0">
              <FlotoStatusPicker :model-value="item.statusId" module-name="task" disabled />
            </span>
            <span class="w-[95px] min-w-0">
              <FlotoPriorityPicker :model-value="item.priorityId" disabled />
            </span>
            <MTooltip>
              <template #trigger>
                <span class="detail-value inline-flex items-center gap-1.5">
                  <MIcon name="calendar" size="xs" class="detail-text-muted" />
                  {{ dateRangeText }}
                </span>
              </template>
              {{ t('start_date_end_date') }}
            </MTooltip>
            <MTooltip v-if="!isMilestone && item.duration">
              <template #trigger>
                <span class="detail-text-muted inline-flex items-center gap-1 text-sm">
                  <MIcon name="clock" size="xs" />
                  {{ tc('count_days', item.duration, { count: item.duration || 0 }) }}
                </span>
              </template>
              {{ t('duration_day', 2) }}
            </MTooltip>
            <MTooltip v-if="item.estimatedTime">
              <template #trigger>
                <span class="detail-text-muted inline-flex items-center gap-1 text-sm">
                  <MIcon name="hourglass" size="xs" />
                  {{ item.estimatedTime }} {{ item.estimatedTimeUnit }}
                </span>
              </template>
              {{ t('estimates') }}
            </MTooltip>
            <MTooltip v-if="overDue">
              <template #trigger>
                <span :class="[tagBase, 'plan-tag--danger bg-[var(--detail-tag-danger-bg)]']">{{
                  tc('overdue')
                }}</span>
              </template>
              {{ overDue }} <br />
              ({{ datetime(item.timeRange.endTime) }})
            </MTooltip>
            <MTooltip v-else-if="dueIn">
              <template #trigger>
                <MIcon name="clock" size="sm" class="text-secondary-green" />
              </template>
              {{ dueIn }} <br />
              ({{ datetime(item.timeRange.endTime) }})
            </MTooltip>
          </div>
        </template>
      </div>

      <div class="flex shrink-0 flex-col items-end justify-center gap-2" @click.stop>
        <div class="actions flex items-center gap-0.5">
          <DependencyViewDrawer
            v-if="!isSummary && (item.predecessors.length || item.successors.length)"
            :task="item"
            :tasks="tasks"
            :resource-id="resourceId"
            @change="handleDependencyGraphUpdate"
          >
            <MTooltip>
              <template #trigger>
                <MButton
                  shape="circle"
                  variant="transparent"
                  size="small"
                  :shadow="false"
                  :aria-label="t('predecessors_and_successors')"
                >
                  <MIcon name="tasks" size="sm" class="detail-text-muted" />
                </MButton>
              </template>
              {{ t('predecessors_and_successors') }}
            </MTooltip>
          </DependencyViewDrawer>
          <div v-if="!disabled" class="plan-item__actions flex items-center gap-0.5">
            <MTooltip v-if="!isDone && canUpdateTask(item.moduleName)">
              <template #trigger>
                <MButton
                  shape="circle"
                  variant="transparent"
                  size="small"
                  :shadow="false"
                  :aria-label="t('edit')"
                  @click="$emit('edit', item)"
                >
                  <MIcon name="square-pen" size="sm" class="detail-text-muted" />
                </MButton>
              </template>
              {{ t('edit') }}
            </MTooltip>
            <FlotoDeleteBtn
              v-if="allowUserToDeleteTasks && canArchiveTask(item.moduleName)"
              :message="
                isSummary || hasChildren
                  ? t('confirm_remove_task', {
                      type: `${tc(isMilestone ? 'milestone' : item.type)}`,
                    })
                  : t('confirm_remove_item', {
                      item: `${tc(isMilestone ? 'milestone' : item.type)}`,
                    })
              "
              @confirm="$emit('remove', item)"
            >
              <MButton
                shape="circle"
                variant="transparent"
                size="small"
                :shadow="false"
                :aria-label="t('delete')"
              >
                <MIcon name="trash-alt" size="sm" class="detail-text-muted" />
              </MButton>
            </FlotoDeleteBtn>
            <MDropdown v-if="hasMenuItems" ref="dropdownMenu">
              <template #trigger>
                <MButton
                  shape="circle"
                  variant="transparent"
                  size="small"
                  :shadow="false"
                  :aria-label="t('more_actions')"
                >
                  <MIcon name="ellipsis-v" size="sm" class="detail-text-muted" />
                </MButton>
              </template>
              <template #menu>
                <MMenu class="action-menu p-1-5">
                  <MMenuItem v-if="canAddChildTask">
                    <a
                      @click="
                        () => {
                          $emit('add-action', 'task', item)
                          hide()
                        }
                      "
                    >
                      <MIcon name="tasks" class="action-menu-icon" />
                      <span class="ml-1 action-menu-text">
                        {{ item.type === 'task' ? tc('add_sub_task') : t('add_task') }}
                      </span>
                    </a>
                  </MMenuItem>
                  <MMenuItem v-if="isSummary">
                    <a
                      @click="
                        () => {
                          $emit('add-action', 'milestone', item)
                          hide()
                        }
                      "
                    >
                      <MIcon name="diamond" class="action-menu-icon" />
                      <span class="ml-1 action-menu-text">
                        {{ t('add_milestone') }}
                      </span>
                    </a>
                  </MMenuItem>
                  <MMenuItem v-if="!isSummary">
                    <a @click="handleAddDependency('predecessors')">
                      <MIcon name="stream" class="action-menu-icon" />
                      <span class="ml-1 action-menu-text">
                        {{ t('add_predecessors') }}
                      </span>
                    </a>
                  </MMenuItem>
                  <MMenuItem v-if="!isSummary">
                    <a @click="handleAddDependency('successors')">
                      <MIcon name="stream" class="action-menu-icon" />
                      <span class="ml-1 action-menu-text">
                        {{ t('add_successors') }}
                      </span>
                    </a>
                  </MMenuItem>
                </MMenu>
              </template>
            </MDropdown>
          </div>
        </div>
        <span class="flex w-[92px] items-center gap-2">
          <ProgressViewer
            :model-value="item.completion"
            type="line"
            :size="['52px', 4]"
            :show-info="false"
            :stroke-color="progressColor"
            trail-color="var(--detail-tag-neutral-bg)"
            class="!m-0 flex"
          />
          <span class="detail-text-muted w-8 text-right text-caption tabular-nums">
            {{ completionValue }}%
          </span>
        </span>
      </div>
    </div>
    <FlotoDrawer :open="Boolean(dependency)" @hide="hideDependencyDrawer">
      <template #title> {{ t('add_dependency_type', { type: tc(dependency) }) }} </template>
      <DependencySelectionList v-model="selectedItems" :tasks="availableTaskList" />
      <template #actions="{ hide: hideDrawer }">
        <MButton id="add-btn" outline :loading="processing" @click="handleSubmitDependency">
          {{ t('add') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="hideDrawer">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawer>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import Moment from 'moment'
import ColorPicker from '@/components/color-picker.vue'
import ProgressViewer from '@/components/numeric-slider/progress-viewver.vue'
import DependencySelectionList from './dependency-selection-list.vue'
import DependencyViewDrawer from './dependency-view-drawer.vue'
import { useStatusMethods } from '@/state/status/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useTaskPermissions } from '@/composables/useTaskPermission'
import { useAuthComputed } from '@/state/auth/helpers'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'

defineOptions({ name: 'ProjectTaskItem' })

const props = defineProps({
  item: { type: Object, required: true },
  tasks: { type: Array, required: true },
  canAdd: { type: Boolean, default: false },
  toggleExpand: { type: Function, default: undefined },
  disabled: { type: Boolean, default: false },
  taskTypeOptions: { type: Array, default: () => [] },
  resourceId: { type: Number, default: undefined },
})

const emit = defineEmits(['add-action', 'update', 'edit', 'remove'])

const dependency = ref(null)
const processing = ref(false)
const selectedItems = ref([])

const { findStatus } = useStatusMethods()
const { allowUserToDeleteTasks } = usePreferenceComputed()
const { canUpdateTask, canArchiveTask, canCloseTask, canReopenTask } = useTaskPermissions()
const { isRtl } = useAuthComputed()
const { t, tc } = useI18n()

const tagBase = 'inline-flex items-center rounded-xs px-1.5 py-0.5 text-caption font-semibold'

const isSummary = computed(() => props.item.type === 'summary_task')
const isSubTask = computed(() => props.item.taskParentModel === 'task')
const childCount = computed(() => (props.item.children || []).length)
const hasChildren = computed(() => childCount.value > 0)

const chevronIcon = computed(
  () => `chevron-${props.item.expanded ? 'down' : isRtl?.value ? 'left' : 'right'}`
)

const closedStatusId = computed(() => (findStatus('task', 'closed') || {}).id)

const doneChildCount = computed(
  () => (props.item.children || []).filter((c) => c.statusId === closedStatusId.value).length
)

const isMilestone = computed(() => {
  const taskTypeId = (props.taskTypeOptions.find((t) => t.systemName === 'Milestone') || {}).id
  return taskTypeId === props.item.taskTypeId
})

const taskList = computed(() => {
  return props.tasks
    .filter((t) => t.type !== 'summary_task')
    .filter((t) => t.taskId !== props.item.taskId)
})

const taskListForPredecessors = computed(() => {
  let successors = []
  taskList.value.forEach((t) => {
    successors = [...successors, ...(t.successors || [])]
  })
  return taskList.value
    .filter((t) => (t.timeRange || {}).endTime <= (props.item.timeRange || {}).startTime)
    .filter((t) => successors.indexOf(t.taskId) === -1)
})

const taskListForSuccessors = computed(() => {
  let predecessors = []
  taskList.value.forEach((t) => {
    predecessors = [...predecessors, ...(t.predecessors || [])]
  })
  return taskList.value
    .filter((t) => (t.timeRange || {}).startTime >= (props.item.timeRange || {}).endTime)
    .filter((t) => predecessors.indexOf(t.taskId) === -1)
})

const availableTaskList = computed(() => {
  if (dependency.value === 'predecessors') return taskListForPredecessors.value
  if (dependency.value === 'successors') return taskListForSuccessors.value
  return []
})

const isDone = computed(() => {
  const closedStatus = findStatus('task', 'closed')
  if (closedStatus) {
    return closedStatus.id === props.item.statusId
  }
  return false
})

const completionValue = computed(() => Number(props.item.completion) || 0)

// A summary has no status of its own; it is late while its window has passed unfinished.
const isFinished = computed(() => (isSummary.value ? completionValue.value >= 100 : isDone.value))

const overDue = computed(() => {
  if (isFinished.value) return false
  if (!(props.item.timeRange || {}).endTime) return false
  const diff = Moment().unix() * 1000 - props.item.timeRange.endTime
  if (diff > 0) {
    return t('overdue_by_hours', { hours: Math.ceil(diff / (1000 * 60 * 60)) })
  }
  return false
})

const dueIn = computed(() => {
  if (isDone.value) return false
  if (!(props.item.timeRange || {}).endTime) return false
  const diff = Math.abs(Moment().unix() * 1000 - props.item.timeRange.endTime)
  return t('due_in_hours', { hours: Math.ceil(diff / (1000 * 60 * 60)) })
})

// The ticket task card's format: the user's date-time format, start → end.
const dateRangeText = computed(() => {
  const { startTime, endTime } = props.item.timeRange || {}
  const start = datetime(startTime)
  const end = datetime(endTime)
  if (isMilestone.value || !start || !end || startTime === endTime) {
    return end || start || '---'
  }
  return `${start} → ${end}`
})

const progressColor = computed(() => {
  if (completionValue.value >= 100) return 'var(--secondary-green)'
  return overDue.value ? 'var(--secondary-red)' : 'var(--primary)'
})

// Same gating the ticket task card applies to its done checkbox.
const canToggleDone = computed(
  () =>
    !props.disabled &&
    Boolean(closedStatusId.value) &&
    (isDone.value ? canReopenTask?.(props.item.moduleName) : canCloseTask?.(props.item.moduleName))
)

const handleToggleDone = () => {
  const status = findStatus('task', isDone.value ? 'open' : 'closed')
  if (!status) return
  emit('update', {
    type: props.item.type,
    taskId: props.item.taskId,
    taskParentId: props.item.taskParentId,
    taskParentModel: props.item.taskParentModel,
    statusId: status.id,
  })
}

const canAddChildTask = computed(() => isSummary.value || props.item.taskParentModel !== 'task')
const hasMenuItems = computed(() => canAddChildTask.value || !isSummary.value)

const dropdownMenu = ref(null)
const hide = () => {
  dropdownMenu.value && dropdownMenu.value.hide && dropdownMenu.value.hide()
}

const handleAddDependency = (dep) => {
  dependency.value = dep
  selectedItems.value = props.item[dep] || []
  hide()
}

const handleSubmitDependency = () => {
  if (processing.value) return
  processing.value = true
  if (dependency.value === 'predecessors') {
    emit('update', {
      ...props.item,
      type: props.item.type,
      taskId: props.item.taskId,
      predecessors: selectedItems.value,
    })
  }
  if (dependency.value === 'successors') {
    emit('update', {
      ...props.item,
      type: props.item.type,
      taskId: props.item.taskId,
      successors: selectedItems.value,
    })
  }
  processing.value = false
}

const hideDependencyDrawer = () => {
  dependency.value = null
}

const handleTaskDetailUpdate = (event) => {
  emit('update', event)
}

const handleDependencyGraphUpdate = (event) => {
  emit('update', event)
}
</script>

<style lang="less" scoped>
// Text colours stay here: the un-layered `span { color: inherit }` beats Tailwind's layered utilities.
.plan-item__subject {
  color: var(--detail-text);
}

.plan-item__subject--done {
  color: var(--detail-text-faint);
  text-decoration: line-through;
}

.plan-count-pill {
  color: var(--detail-text-secondary);
}

.plan-tag--danger {
  color: var(--detail-tag-danger-text);
}

.plan-tag--success {
  color: var(--detail-tag-success-text);
}

.plan-tag--neutral {
  color: var(--detail-tag-neutral-text);
}
</style>
