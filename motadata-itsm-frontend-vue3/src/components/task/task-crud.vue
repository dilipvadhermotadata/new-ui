<template>
  <div class="task-container">
    <FlotoCrudContainer
      ref="crudContainer"
      :scrollable="false"
      :fetch-fn="getTasks"
      :update-fn="updateTask"
      :create-fn="addTask"
      :delete-fn="deleteTask"
      :default-item="defaultTask"
      :show-no-data="showNoData"
      skeleton="card-list"
      prepend-new-item
    >
      <!-- V2 only: my-tasks / service-catalog / the support portal keep the
           generic FlotoNoData fallback. -->
      <template v-if="isV2" #no-data>
        <DetailEmptyState
          icon="tasks"
          :title="t('no_tasks_yet')"
          :subtitle="t('no_tasks_yet_subtitle', { module: tc(moduleName) })"
        >
          <template v-if="allowCreate" #actions>
            <MButton class="w-auto! min-w-max" variant="outline" @click="$emit('create')">
              <MIcon name="lucide-plus" size="sm" />
              <span>{{ t('add_task') }}</span>
            </MButton>
          </template>
        </DetailEmptyState>
      </template>
      <template v-if="totalStages > 0" v-slot:add-controls>
        <StageTabBar
          v-model="currentActiveStage"
          class="task-stage-tabs"
          :label="t('task_summary')"
          :stages="stageTabs"
        />
      </template>
      <template v-if="!disabled && !parentInStage" v-slot:form-header="{ item }">
        {{ item.id ? t('edit_name', { name: item.name }) : t('add_task') }}
      </template>
      <template v-slot:form-items="{ item: task }">
        <TaskForm :task="task" take-range take-status />
      </template>
      <template v-slot:form-actions="{ submit, cancel, item, processing }">
        <MButton id="add-update-btn" :loading="processing" @click="submit">
          {{ t(item.id ? 'update' : 'add') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="cancel">
          {{ t('cancel') }}
        </MButton>
      </template>
      <template v-slot:item="{ item: task, edit, update, activateItem, remove }">
        <!-- No border/divider of its own: Task renders a bordered DetailCard, so
             wrapping it drew two concentric rules per row where the reference has
             one. The card's own bottom margin does the separating. -->
        <div class="task-row" :class="hasStages ? 'px-3' : ''">
          <Task
            :key="task.id"
            :task="task"
            layout="card"
            mark-bg-color
            allow-edit
            allow-delete
            :disabled="disabled || activeStage < currentActiveStage"
            :parent-in-stage="parentInStage"
            :is-resource-archived="isResourceArchived"
            :details-disabled="isFormRuleQualifiedForEditOnLoad"
            :is-in-active-task="activeStage < currentActiveStage"
            @view="activateItem(task)"
            @edit="$emit('edit', task)"
            @remove="remove"
            @update="update"
          />
        </div>
      </template>
    </FlotoCrudContainer>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick, inject } from 'vue'
import CloneDeep from 'lodash/cloneDeep'
import { defaultTask } from '@data/task'
import Bus from '@utils/emitter'
import { executionTypeMap, userTypeMap, eventTypeMap } from '@/data/form-rules'
import { createTaskApi, updateTaskApi, getTasksApi, deleteTaskApi } from './api'
import TaskForm from './task-form.vue'
import Task from './task.vue'
import StageTabBar from '@/components/stage-tab-bar/stage-tab-bar.vue'
import DetailEmptyState from '@/components/detail-empty-state/detail-empty-state.vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'TaskCrud' })

const { t, tc } = useI18n()

// Define props
const props = defineProps({
  resourceId: { type: Number, required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  parentInStage: { type: Boolean, default: false },
  isResourceArchived: { type: Boolean, default: false },
  hasStages: { type: Boolean, default: false },
  filters: { type: Object, required: true },
  showNoData: { type: Boolean, default: false },
  // Lets the V2 empty state own the only Add Task button when the list is empty.
  allowCreate: { type: Boolean, default: false },
  stages: {
    type: Array,
    default: () => [],
  },
  activeStage: { type: Number, default: undefined },
  totalStages: { type: Number, default: 0 },
})

// Define emits
const emit = defineEmits([
  'refresh',
  'refresh-stages',
  'edit',
  'update:total-count',
  'loaded',
  'create',
])

// Inject formRulesContext
const formRulesContext = inject('formRulesContext')

// Provided by detail-v2.vue; false on every other surface rendering this list.
const isV2 = inject('ticketDetailV2', false)

// Reactive state
const currentActiveStage = ref(props.activeStage || 0)
const crudContainer = ref(null)
// Mirrors the server total so add/remove keep the parent's count — and the
// empty state it drives — correct without a refetch (the crud list removes and
// prepends items locally).
const totalCount = ref(0)
const isFormRuleQualifiedForEditOnLoad = ref(false)

// Computed properties
const defaultTaskRef = computed(() => CloneDeep(defaultTask))
const formRulesUserTypeFilter = computed(() => [
  userTypeMap['all'],
  userTypeMap['technician'],
  userTypeMap['logged_in_user'],
])

// Watchers
watch(
  () => props.activeStage,
  (newValue) => {
    currentActiveStage.value = newValue
  }
)

watch(currentActiveStage, () => {
  crudContainer.value.refresh()
})

// Methods
const setTotalCount = (total) => {
  totalCount.value = Math.max(total, 0)
  emit('update:total-count', totalCount.value)
}

const formatProgress = (stageInfo) => {
  return `${stageInfo.completed}/${stageInfo.total}`
}

const stageTabs = computed(() =>
  props.stages.map((stageInfo, index) => ({
    key: index + 1,
    badge: index + 1,
    label: formatProgress(stageInfo),
  }))
)

const showCreateForm = () => {
  crudContainer.value.showCreateForm()
}

const getTasks = (limit, offset) => {
  return getTasksApi(
    {
      moduleName: props.moduleName,
      filter: props.filters.keyword,
      stage: currentActiveStage.value,
      sortBy: props.filters.sortBy,
      statusIds: props.filters.statusIds,
      statusOperator: props.filters.statusOperator,
      archived: props.isResourceArchived,
    },
    props.resourceId,
    limit,
    offset
  ).then((data) => {
    setTotalCount(data.total)
    // First-fetch signal so the parent can reveal the fully-populated card at
    // once (fires on every fetch; the parent only needs the first).
    emit('loaded')
    return data
  })
}

const deleteTask = (item) => {
  return deleteTaskApi(props.moduleName, props.resourceId, item).then(() => {
    setTotalCount(totalCount.value - 1)
    emit('refresh-stages')
    nextTick(() => emit('refresh'))
  })
}

const addTask = (data) => {
  return createTaskApi(props.moduleName, props.resourceId, {
    ...data,
  }).then((task) => {
    setTotalCount(totalCount.value + 1)
    nextTick(() => emit('refresh'))
    return task
  })
}

const updateTask = (data) => {
  return updateTaskApi(props.moduleName, props.resourceId, data).then((task) => {
    if ('statusId' in data && props.hasStages) {
      emit('refresh-stages')
    }
    nextTick(() => emit('refresh'))
    return task
  })
}

const refresh = () => {
  crudContainer.value.refresh()
}

// Event handler - defined at module level for cleanup
const createTaskHandler = () => {
  crudContainer.value.showCreateForm()
}

// Lifecycle hooks
onMounted(() => {
  const isFormRuleQualified = formRulesContext.isFormRuleQualified({
    executionTypes: [executionTypeMap['create_and_edit'], executionTypeMap['edit']],
    userTypes: formRulesUserTypeFilter.value,
    eventType: eventTypeMap['load'],
  })
  isFormRuleQualifiedForEditOnLoad.value = isFormRuleQualified

  Bus.on('create-task', createTaskHandler)
})

// Cleanup - must be at top level, not inside onMounted
onUnmounted(() => {
  Bus.off('create-task', createTaskHandler)
})

// Expose methods for parent component
defineExpose({
  refresh,
  showCreateForm,
})
</script>

<style lang="less">
.task-container {
  display: flex;
  flex: 1;
  flex-direction: column;

  /* Consumed by task.vue's inline field icons, which render inside this
     container — not dead despite having no user in this file. */
  .text-light {
    color: var(--neutral-regular);
  }
}

/* Outer spacing for the stage tab strip above the task list. */
.task-stage-tabs {
  padding: 0 24px;
  margin: 12px 0 16px;
}

/* The prototype insets its staged list 16px below the stage band. The crud
   list ships no padding of its own, so the first row sat flush against the
   band's rule. Scoped to the collapse — the band is what it needs clearing, and
   the manual list below has none. Not on the content box: the band renders
   inside that box too, so padding there pushes the band down instead. */
.detail-v2-root .task-collapse-menu .task-row:first-child {
  padding-top: 16px;
}

/* V2 detail only: same recessed band the approval levels sit in
   (.approval-stage-tabs in approval-stages.vue) — the active tab reads as a
   white folder tab lifted out of the wash rather than pasted on it. */
.detail-v2-root .task-stage-tabs {
  width: 100%;
  padding: 12px 16px 0;
  margin: 0;
  background: var(--detail-band-bg);
  border-bottom: 1px solid var(--detail-border);
}

/* No :deep() — this style block is unscoped, where it is an invalid selector and
   the rule would be dropped. (approval-stages.vue is scoped, hence its :deep.)

   The band's own rule closes the strip, so Ant's nav underline would double it;
   the active tab then straddles that rule to weld itself to the list below. */
.detail-v2-root .task-stage-tabs .@{ant-prefix}-tabs-top > .@{ant-prefix}-tabs-nav::before {
  border-bottom: 0;
}

.detail-v2-root
  .task-stage-tabs
  .@{ant-prefix}-tabs-card
  > .@{ant-prefix}-tabs-nav
  .@{ant-prefix}-tabs-tab-active {
  margin-bottom: -1px;
  border-bottom-color: var(--page-background-color);
}
</style>
