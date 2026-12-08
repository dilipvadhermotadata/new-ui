<template>
  <FormRulesProvider :module-name="Constants.TASK">
    <!-- Outside the loader: it unmounts its content while loading, which would remount the
         toolbar-start search empty on every refetch, including the one its own Apply triggers. -->
    <MRow :gutter="0">
      <MCol v-if="!disabled && showToolbar" :size="12" class="!flex items-center">
        <div class="flex-1 min-w-0 me-1">
          <slot name="toolbar-start" />
        </div>
        <MTooltip>
          <template #trigger>
            <MButton
              shape="circle"
              variant="neutral-lighter"
              :shadow="false"
              class="mx-1"
              :aria-label="t('refresh')"
              @click="refresh"
            >
              <MIcon name="sync" size="md" />
            </MButton>
          </template>
          {{ t('refresh') }}
        </MTooltip>
        <MButton
          v-if="canCreateTask(props.moduleName)"
          id="add-task-btn"
          class="mx-1"
          variant="primary"
          @click="() => handleCreate('task')"
        >
          {{ t('add_task') }}
        </MButton>
        <MButton
          v-if="canCreateTask(props.moduleName)"
          id="add-summary-task-btn"
          class="mx-1"
          variant="primary"
          @click="() => handleCreate('summary_task')"
        >
          {{ t('add_summary_task') }}
        </MButton>
        <MButton
          v-if="canCreateTask(props.moduleName)"
          id="add-milestone-btn"
          class="mx-1"
          variant="primary"
          @click="() => handleCreate('milestone')"
        >
          {{ t('add_milestone') }}
        </MButton>
      </MCol>
    </MRow>

    <FlotoContentLoader :loading="loading">
      <!-- Outside the grid so it can claim the loader's free height and centre. -->
      <DetailEmptyState
        v-if="!error && !loading && !taskList.length"
        icon="tasks"
        :title="isFiltered ? t('no_plan_items_match') : t('no_plan_yet')"
        :subtitle="
          isFiltered
            ? t('no_plan_items_match_subtitle')
            : t('no_plan_yet_subtitle', { module: tc(moduleName) })
        "
      />
      <MRow v-else :gutter="0">
        <MCol :size="12">
          <FlotoLoadError
            v-if="error"
            size="small"
            :message="errorMessage"
            :authorization-error="error?.response && error.response.status === 403"
          />
          <div v-else>
            <div v-if="loading" class="px-2 py-3">
              <FlotoSkeleton :rows="6" />
            </div>
            <div v-else>
              <HierarchyExplorer
                v-model="taskList"
                class="no-tree-line plan-tree"
                :sortable="canSort"
                :use-bg="false"
                :use-margin="false"
                remove-expand-icon
                :max-level="5"
                :default-value="taskList"
                :add-fn="addFn"
                :remove-fn="removeFn"
                :allow-drop="canSort"
                :bulk-update-fn="bulkUpdateFn"
                :scroll-sensitivity="200"
                :force-fallback="true"
                notify-parent
                @move="handleChangeOrder"
                @add="handleAdd"
                @remove="handleRemove"
              >
                <template v-slot="{ item, canAdd, toggle, remove }">
                  <ProjectTaskItem
                    :item="item"
                    :tasks="tasks"
                    :can-add="canAdd"
                    :toggle-expand="toggle"
                    :disabled="disabled"
                    :task-type-options="taskTypeOptions"
                    :resource-id="resourceId"
                    @add-action="handleCreate"
                    @update="updateFn"
                    @edit="handleEdit"
                    @remove="handleRemoveProjectTaskItem(item, remove)"
                  />
                </template>
                <template #item-footer="{ item }">
                  <div
                    v-if="item.type === 'summary_task' && item.expanded && canAddToSummary"
                    class="not-draggable flex items-center gap-4 px-3 pb-3 ps-10"
                  >
                    <MButton
                      variant="link"
                      size="small"
                      class="!px-0"
                      @click="handleCreate('task', item)"
                    >
                      <MIcon name="plus" size="xs" class="me-1" />
                      {{ t('add_task') }}
                    </MButton>
                    <MButton
                      variant="link"
                      size="small"
                      class="!px-0"
                      @click="handleCreate('milestone', item)"
                    >
                      <MIcon name="plus" size="xs" class="me-1" />
                      {{ t('add_milestone') }}
                    </MButton>
                  </div>
                </template>
              </HierarchyExplorer>
            </div>
          </div>
        </MCol>
      </MRow>
      <FlotoDrawerForm :open="showCreateDrawer" @cancel="hideDrawer" @submit="createFn">
        <template #header>
          {{
            formData.taskId ? `${tc('edit')}: ${formData.name}` : t('add_type', { type: tc(type) })
          }}
        </template>
        <ProjectTaskForm
          :task="formData"
          :resource="props.resource"
          :type="type"
          @change="handleChangeFormData"
        />
        <template #actions="{ hide, submit }">
          <MButton id="update-add-btn" :loading="processing" @click="submit">
            {{ formData.taskId ? tc('update') : tc('add') }}
          </MButton>
          <MButton id="cancel-btn" variant="default" @click="hide">
            {{ t('cancel') }}
          </MButton>
        </template>
      </FlotoDrawerForm>
    </FlotoContentLoader>
  </FormRulesProvider>
</template>

<script setup>
import { ref, onMounted, watch, computed } from 'vue'
import { useRouter } from 'vue-router'
import CloneDeep from 'lodash/cloneDeep'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'
import { useModulesStore } from '@/state/modulesStore'
import Constants from '@/constants'
import { defaultTask } from '@/data/task'
import {
  getPlanningTasksApi,
  createTaskApi,
  updateTaskApi,
  deleteTaskApi,
  createSummaryTaskApi,
  updateSummaryTaskApi,
  updateTasksApi,
  projectTasksBulkUpdateApi,
  deleteSummaryTaskApi,
} from './api'
import { buildHierarchy } from '@/data/recursive'
import { useTaskComputed } from '@/state/task/helpers'
import { useTaskPermissions } from '@/composables/useTaskPermission'
import ProjectTaskItem from './project-task-item.vue'
import HierarchyExplorer from '@/components/sortable/hierarchy-explorer.vue'
import ProjectTaskForm from './project-task-form.vue'
import DetailEmptyState from '@/components/detail-empty-state/detail-empty-state.vue'
import FormRulesProvider from '@/components/providers/form-rules-provider/form-rules-provider.vue'

defineOptions({ name: 'ProjectTaskContainer' })

const props = defineProps({
  resourceId: { type: [String, Number], required: true },
  resource: { type: Object, required: true },
  moduleName: { type: String, default: Constants.PROJECT },
  disabled: { type: Boolean, default: false },
  qualification: { type: Object, default: undefined },
  // The detail page's Planning tab draws its own toolbar and drives this one through the expose.
  showToolbar: { type: Boolean, default: true },
  // Created/edited tasks return to the project detail instead of the Edit Planning page.
  returnToView: { type: Boolean, default: false },
})

const router = useRouter()
const modulesStore = useModulesStore()
const { t, tc } = useI18n()
const { isPortalLogin } = useAuthComputed()
const { taskTypeOptions } = useTaskComputed()
const { canCreateTask } = useTaskPermissions()

const loading = ref(false)
const processing = ref(false)
const error = ref(null)
const items = ref([])
const taskList = ref([])
const showCreateDrawer = ref(false)
const formData = ref({})
const type = ref('task')

// A reorder renumbers only the visible siblings and saves the whole tree, so it would corrupt the
// order of tasks a search has hidden.
const isFiltered = computed(() => !!props.qualification)
const canSort = computed(() => !props.disabled && !isFiltered.value)

const canAddToSummary = computed(() => !props.disabled && canCreateTask(props.moduleName))

const backLinkRoute = () => {
  const routeName = props.returnToView ? 'view' : 'edit'
  return modulesStore.getModuleRoute(
    isPortalLogin.value ? 'support-portal' : 'project',
    isPortalLogin.value ? `${routeName}-project` : routeName,
    { params: { id: props.resourceId } }
  )
}

const milestoneId = computed(() => {
  return (taskTypeOptions.value.find((t) => t.systemName === 'Milestone') || {}).id
})

const defaultTaskData = computed(() => {
  const task = CloneDeep(defaultTask)
  if (type.value === 'milestone') {
    const taskTypeId = milestoneId.value
    return {
      ...task,
      taskTypeId,
    }
  }
  return task
})
const emit = defineEmits(['task-exist', 'changed'])

let fetchSeq = 0

const fetchTasks = () => {
  const seq = ++fetchSeq
  loading.value = true
  error.value = null
  const filters = {
    moduleName: props.moduleName,
    qualification: props.qualification,
    milestoneId: milestoneId.value,
    serchable: props.disabled,
  }
  return getPlanningTasksApi(filters, props.resourceId)
    .then((data) => {
      if (seq !== fetchSeq) return
      items.value = (data || {}).items || []
      taskList.value = (data || {}).hierarchy || []
      emit('task-exist', items.value.length > 0)
    })
    .catch((e) => {
      if (seq === fetchSeq) error.value = e
    })
    .finally(() => {
      if (seq === fetchSeq) loading.value = false
    })
}

const refresh = () => fetchTasks()
// Task edits move the project's own counts and completion, so the host refetches alongside the list.
const refreshAfterChange = () => {
  emit('changed')
  return refresh()
}

onMounted(fetchTasks)
watch(() => [props.resourceId, props.qualification], fetchTasks)

const errorMessage = computed(() => {
  if (error.value?.response?.data?.code === 'FAuthx7.template') {
    return error.value.response.data.userMessage
  }
  if (error.value?.response?.status === 404) {
    return error.value.response.data.userMessage
  }
  return undefined
})

// Vue2-parity handlers for HierarchyExplorer
const addFn = (data) => {
  return Promise.resolve([data])
}

const removeFn = (item) => {
  if (item.type === 'summary_task') {
    return deleteSummaryTaskApi(props.moduleName, props.resourceId, {
      id: item.taskId,
    })
  }
  return deleteTaskApi(props.moduleName, props.resourceId, { id: item.taskId })
}

const saveTask = (data) => {
  const payload = { ...data, id: data.taskId, moduleName: props.moduleName }
  return data.type === 'summary_task'
    ? updateSummaryTaskApi(props.moduleName, props.resourceId, payload)
    : updateTaskApi(props.moduleName, props.resourceId, payload)
}

const updateFn = (data) => saveTask(data).then(() => refreshAfterChange())

const bulkUpdateFn = (children, parent) => {
  // Persist children under given parent (summary/task root) like Vue2 bulk update
  const payload = (children || []).map((item) => ({
    ...item,
    taskParentId: parent ? parent.taskId : 0,
    taskParentModel: parent ? parent.type : null,
  }))
  return updateTasksApi(props.moduleName, props.resourceId, payload).then(() => {
    return children
  })
}

const tasks = items // alias for slot prop parity

const handleRemoveProjectTaskItem = (item, remove) => {
  return remove(item).then(() => refreshAfterChange())
}

// Applies the new sibling order optimistically, saves it once, then refreshes once. A failed save
// (the API layer already toasts it) restores the pre-move lists and refetches the server's truth.
const persistOrder = (siblings, { moved, before = saveSnapshot() } = {}) => {
  const withOrder = (siblings || []).map((i, index) => ({ ...i, order: index + 1 }))
  const flatList = tasks.value.map((t) => {
    if (moved && t.taskId === moved.taskId) return moved
    return withOrder.find((o) => o.taskId === t.taskId) || t
  })
  tasks.value = flatList
  taskList.value = buildHierarchy(flatList, 'children', 'taskId', 'taskParentId')

  return projectTasksBulkUpdateApi(props.resourceId, taskList.value, true)
    .then(() => refreshAfterChange())
    .catch(() => {
      tasks.value = before.tasks
      taskList.value = before.taskList
      return refresh()
    })
}

const saveSnapshot = () => ({ tasks: tasks.value, taskList: taskList.value })

const handleRemove = (event) => {
  const before = saveSnapshot()
  setTimeout(() => persistOrder(event.items, { before }), 300)
}

const handleAdd = (event, parent) => {
  const before = saveSnapshot()
  setTimeout(() => {
    const moved = {
      ...event.item,
      taskParentId: parent ? parent.taskId : 0,
      taskParentModel: parent ? parent.type : null,
    }
    saveTask(moved)
      .then(() => persistOrder(event.items, { moved, before }))
      .catch(() => {
        tasks.value = before.tasks
        taskList.value = before.taskList
        return refresh()
      })
  }, 300)
}

const handleChangeOrder = (event) => {
  persistOrder(event.items)
}

const handleCreate = (taskType, parentItem) => {
  type.value = taskType
  if (taskType === 'summary_task') {
    const task = CloneDeep(defaultTaskData.value)
    formData.value = { ...task }
    showCreateDrawer.value = true
    return
  }
  // For task and milestone, navigate to task creation page
  router.push(
    modulesStore.getModuleRoute(
      isPortalLogin.value ? 'support-portal' : 'my-tasks',
      isPortalLogin.value ? 'create-task' : 'create',
      {
        query: {
          moduleName: props.moduleName,
          refModel: props.moduleName,
          refId: props.resourceId,
          backLink: JSON.stringify(backLinkRoute()),
          ...(taskType === 'milestone' ? { taskType: taskType } : {}),
          ...(parentItem && parentItem.taskId
            ? {
                taskParentId: parentItem.taskId,
                taskParentModel: parentItem.type,
              }
            : {}),
        },
      }
    )
  )
}

const handleEdit = (data) => {
  const item = CloneDeep(data)
  const taskType =
    item.type !== 'summary_task'
      ? milestoneId.value === item.taskTypeId
        ? 'milestone'
        : 'task'
      : 'summary_task'
  type.value = taskType
  if (item.type === 'summary_task') {
    formData.value = { ...item }
    showCreateDrawer.value = true
    return
  }
  router.push(
    modulesStore.getModuleRoute(
      isPortalLogin.value ? 'support-portal' : 'my-tasks',
      isPortalLogin.value ? 'edit-task' : 'edit',
      {
        params: { id: item.taskId },
        query: {
          moduleName: props.moduleName,
          refModel: props.moduleName,
          refId: props.resourceId,
          backLink: JSON.stringify(backLinkRoute()),
        },
      }
    )
  )
}

const hideDrawer = () => {
  showCreateDrawer.value = false
  formData.value = {}
}

const handleChangeFormData = (data) => {
  formData.value = {
    ...formData.value,
    ...data,
  }
}

const createFn = () => {
  const data = formData.value
  processing.value = true
  if (type.value === 'task' || type.value === 'milestone') {
    return createTask({ ...data })
      .then(() => {
        hideDrawer()
      })
      .finally(() => {
        processing.value = false
      })
  }
  if (type.value === 'summary_task') {
    return createSummaryTask(data)
      .then(() => {
        hideDrawer()
      })
      .finally(() => {
        processing.value = false
      })
  }
}

const createTask = (data) => {
  if (data.taskId) {
    return updateTaskApi(props.moduleName, props.resourceId, {
      ...data,
      id: data.taskId,
      moduleName: props.moduleName,
    }).then(() => refreshAfterChange())
  }
  return createTaskApi(props.moduleName, props.resourceId, {
    ...data,
    moduleName: props.moduleName,
  }).then(() => refreshAfterChange())
}

defineExpose({ refresh, handleCreate })

const createSummaryTask = (data) => {
  if (data.taskId) {
    return updateSummaryTaskApi(props.moduleName, props.resourceId, {
      ...data,
      id: data.taskId,
      moduleName: props.moduleName,
    }).then(() => refreshAfterChange())
  }
  return createSummaryTaskApi(props.moduleName, props.resourceId, {
    ...data,
    moduleName: props.moduleName,
  }).then(() => refreshAfterChange())
}
</script>

<style lang="less" scoped>
// Restyles the shared tree into the plan's card list without touching its other consumers.
.plan-tree {
  :deep(.sortable-list),
  :deep(.sortable-list-child) {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin: 0;
    list-style: none;
  }

  :deep(.title-container) {
    min-height: 0;
    padding: 0;
    margin: 0;
    border-radius: 0;
  }

  :deep(.sortable-list > .sortable-item:has(> .hierarchy-item .plan-item--summary)) {
    overflow: hidden;
    border: 1px solid var(--detail-border);
    border-radius: 8px;
  }

  // Every item renders a child list, empty or not; only real content may add space, or the
  // gap between cards drifts. !important beats NestedSortableList's inline level indent.
  :deep(.sortable-list-child) {
    padding: 0 !important;
  }

  // Sub-tasks hang 68px in from their parent task, 12px below it, wherever that task sits.
  :deep(.sortable-list-child:has(> .sortable-item)) {
    padding: 12px 0 0 68px !important;
  }

  // A summary keeps its padding while empty: it is the drop zone for its first item.
  :deep(
    .sortable-list
      > .sortable-item:has(> .hierarchy-item .plan-item--summary)
      > .sortable-list-child
  ) {
    padding: 12px 12px 12px 40px !important;
  }

  // Sub-task connector: a rail down the left and a tick into each card.
  :deep(
    .sortable-item:not(:has(> .hierarchy-item .plan-item--summary))
      > .sortable-list-child
      > .sortable-item
  ) {
    position: relative;

    // hierarchy.less draws its own tree on these pseudo-elements; clear its margin, border
    // and height or the rail stops short and the tick misses the card.
    &::before,
    &::after {
      position: absolute;
      left: -18px;
      margin: 0;
      content: '';
      pointer-events: none;
      background: var(--detail-border);
      border: 0;
      border-radius: 0;
    }

    &::before {
      top: -12px;
      bottom: -12px;
      width: 1px;
      height: auto;
    }

    &::after {
      top: 26px;
      width: 18px;
      height: 1px;
    }

    &:last-child::before {
      bottom: auto;
      height: 38px;
    }
  }
}
</style>
