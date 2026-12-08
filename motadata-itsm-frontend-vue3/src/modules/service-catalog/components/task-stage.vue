<template>
  <div ref="stageContainer" class="flex flex-col pl-3 pr-0">
    <div class="flex justify-between items-center">
      <h5 class="text-primary mb-0">
        {{ t('stage_count_tasks', { count: stage }) }}
      </h5>

      <MTooltip>
        <template #trigger>
          <MButton
            class="!flex justify-center button-primary rounded items-center p-2"
            variant="neutral"
            @click="handlecreateTask"
          >
            <MIcon name="plus" size="lg" />
          </MButton>
        </template>
        {{ t('create_task') }}
      </MTooltip>
    </div>
    <div class="min-h-full flex-no-wrap overflow-x-hidden mb-2 relative" style="min-height: 180px">
      <div class="flex flex-col overflow-hidden flex-1">
        <FlotoScrollView :show-duration="0">
          <SortableList
            tag="div"
            :model-value="tasks"
            class="task-stage-list flex flex-wrap flex-1"
            handle=".drag-handle"
            @drag-start="emit('start-dragging')"
            @drag-end="emit('stop-dragging')"
            @update="updateTaskOrder"
            @remove="handleTaskRemovedFromStage"
            @add="handleTaskAddedToStage"
          >
            <template #item="{ item: singleTask }">
              <TaskItem
                class="task-unit cursor-default"
                :task="singleTask"
                @edit="editTask(singleTask)"
                @delete="confirmDeleteTask(singleTask.id)"
              />
            </template>
          </SortableList>
        </FlotoScrollView>
      </div>
      <div
        v-if="!loading && tasks.length === 0"
        class="flex items-center justify-center absolute inset-0"
      >
        <FlotoNoData size="small" :col-size="1" />
      </div>
    </div>

    <FlotoDrawerForm :open="showForm" @submit="handleTaskSubmit" @cancel="hideForm">
      <template #header>
        {{ task.id ? `${tc('edit')}: ${task.name}` : t('add_task') }}
      </template>
      <TaskForm
        :task="task"
        use-estimated-time
        :use-start-time="false"
        :use-end-time="false"
        :use-status="false"
      />
      <template #actions="{ submit, hide }">
        <MButton class="mx-1" :loading="processing" @click="submit">
          {{ t(task.id ? 'update' : 'add') }}
        </MButton>
        <MButton variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
    <FlotoConfirmModal v-model="showModal" @confirm="handleRemoveTask">
      <template #icon>
        <MIcon name="trash-alt" class="w-full text-secondary-red" size="2x" />
      </template>
      <template #message>
        {{
          t('confirm_delete_item', {
            item: tc('task'),
          })
        }}
      </template>
    </FlotoConfirmModal>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useModules } from '@/composables/useModules'
import { getDetailLinkForModule } from '@utils/get-module-detail-link'
import SortBy from 'lodash/sortBy'
import {
  getTasksApi,
  createTaskApi,
  updateTaskApi,
  deleteTaskApi,
  moveTaskApi,
} from '@components/task/api'
import { useTaskMethods } from '@/state/task/helpers'
import TaskForm from '@components/task/task-form.vue'
import SortableList from '@components/sortable/sortable-list.vue'
import TaskItem from './task-item.vue'

defineOptions({ name: 'TaskStage' })

const { initTaskType } = useTaskMethods()
initTaskType()

const props = defineProps({
  stage: { type: Number, required: true },
  parentId: { type: Number, required: true },
})

const emit = defineEmits(['start-dragging', 'stop-dragging'])

const { t, tc } = useI18n()
const router = useRouter()
const { getModuleRoute } = useModules()

const stageContainer = ref(null)
const tasks = ref([])
const task = ref({})
const loading = ref(true)
const showForm = ref(false)
const processing = ref(false)
const showModal = ref(false)
const deleteTaskId = ref(null)

// created() equivalent
getTasks()

function handlecreateTask() {
  const link = getDetailLinkForModule(
    Constants.SERVICE_CATALOG,
    props.parentId,
    { getModuleRoute },
    Constants.SERVICE_CATALOG,
    { activeTab: 'task' }
  )
  router.push(
    getModuleRoute('my-tasks', 'create', {
      query: {
        moduleName: Constants.SERVICE_CATALOG,
        refModel: Constants.SERVICE_CATALOG,
        refId: props.parentId,
        backLink: JSON.stringify(link.link),
        stage: props.stage,
      },
    })
  )
}

function scrollToRight() {
  if (stageContainer.value) {
    let lastItem = stageContainer.value.querySelector('.task-unit:last-child')
    if (lastItem) {
      lastItem.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      })
      lastItem = null
    }
  }
}

function hideForm() {
  task.value = {}
  showForm.value = false
}

function createTask() {
  task.value = {
    subject: undefined,
    statusId: undefined,
    technicianId: 0,
    description: undefined,
    fileAttachments: undefined,
    taskTypeId: 1,
    priorityId: 1,
    notifyBefore: 0,
    stage: props.stage,
    estimatedTimeUnit: 'hours',
    notifyBeforeHoursTimeUnit: 'hours',
  }
  showForm.value = true
}

function editTask(taskData) {
  const link = getDetailLinkForModule(
    Constants.SERVICE_CATALOG,
    props.parentId,
    { getModuleRoute },
    Constants.SERVICE_CATALOG,
    { activeTab: 'task' }
  )
  router.push(
    getModuleRoute('my-tasks', 'edit', {
      params: { id: taskData.id },
      query: {
        moduleName: Constants.SERVICE_CATALOG,
        refModel: Constants.SERVICE_CATALOG,
        refId: props.parentId,
        backLink: JSON.stringify(link.link),
        stage: props.stage,
      },
    })
  )
}

function getTasks() {
  getTasksApi({ moduleName: Constants.SERVICE_CATALOG, stage: props.stage }, props.parentId).then(
    ({ items }) => {
      tasks.value = SortBy(items, 'order')
      loading.value = false
    }
  )
}

function handleTaskSubmit() {
  processing.value = true
  let fn
  if (task.value.id) {
    fn = updateTaskApi
  } else {
    fn = createTaskApi
  }
  fn(Constants.SERVICE_CATALOG, props.parentId, {
    ...task.value,
  })
    .then(() => {
      getTasks()
      hideForm()
    })
    .finally(() => (processing.value = false))
}

function confirmDeleteTask(id) {
  deleteTaskId.value = id
  showModal.value = true
}

function handleRemoveTask() {
  deleteTaskApi(Constants.SERVICE_CATALOG, props.parentId, {
    id: deleteTaskId.value,
  }).then(() => {
    getTasks()
    deleteTaskId.value = null
    showModal.value = false
  })
}

function handleTaskRemovedFromStage(info) {
  tasks.value = tasks.value.filter((t) => t.id !== info.item.id)
}

function handleTaskAddedToStage(info) {
  const updateTaskData = {
    newOrder: info.index + 1,
    id: info.item.id,
    stage: props.stage,
  }
  moveTaskApi(updateTaskData)
    .then((data) => {
      prepaireStageWiseTasks(data.items)
    })
    .catch(() => {
      getTasks()
    })
}

function prepaireStageWiseTasks(allUpdatedTasks) {
  tasks.value = SortBy(
    allUpdatedTasks.filter((t) => t.stage === props.stage),
    'order'
  )
}

function updateTaskOrder(info) {
  const updateTaskData = {
    newOrder: info.index + 1,
    id: info.item.id,
    stage: props.stage,
  }
  moveTaskApi(updateTaskData)
    .then(() => {
      getTasks()
    })
    .catch(() => {
      getTasks()
    })
}
</script>

<style lang="less" scoped>
.task-stage-list :deep(.sortable-item) {
  width: 33.33%;
  padding: 0 4px;
}
</style>
