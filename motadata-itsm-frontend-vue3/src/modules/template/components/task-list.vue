<template>
  <FlotoCrudContainer
    ref="listRef"
    sortable
    as-table
    descending-sorting
    :scrollable="false"
    :bulk-update-fn="bulkUpdateTask"
    :fetch-fn="getTasks"
    :delete-fn="deleteTask"
    :columns="tableColumns"
    :per-page="1000"
    @drag-start="isDragging = true"
    @drag-end="isDragging = false"
  >
    <template #add-controls="{ refreshList }">
      <MRow :gutter="0">
        <MCol :size="12" class="m-align-button mb-3">
          <MButton id="create-task-btn" variant="neutral" @click="handlecreateTask">
            {{ t('create_task') }}
          </MButton>
        </MCol>
      </MRow>
    </template>
    <template #form>
      <span />
    </template>
    <template #subject="{ item, index }">
      <td class="resource-link">
        <FlotoAnchorLink @click="editTask(item)">
          {{ index + 1 }}. {{ item.subject }}
        </FlotoAnchorLink>
      </td>
    </template>
    <template #priorityId="{ item }">
      <td class="text-ellipsis">
        <FlotoPriorityPicker :model-value="item.priorityId" disabled />
      </td>
    </template>
    <template #taskTypeId="{ item }">
      <td class="text-ellipsis">
        <FlotoTaskTypePicker :model-value="item.taskTypeId" disabled />
      </td>
    </template>
    <template #estimatedTime="{ item }">
      <td class="text-ellipsis">{{ item.estimatedTime }} {{ item.estimatedTimeUnit }}</td>
    </template>
    <template #technicianId="{ item }">
      <td class="text-ellipsis">
        <FlotoTechnicianPicker :model-value="item.technicianId" disabled class="w-full" />
      </td>
    </template>
    <template #actions="{ item, remove }">
      <td>
        <a href="javascript:;" class="cursor-move drag-handle mx-1">
          <MIcon name="arrows" />
        </a>
        <FlotoAnchorLink :aria-label="t('edit')" @click="editTask(item)">
          <MTooltip>
            <template #trigger>
              <MIcon class="mx-1" name="pencil" />
            </template>
            {{ t('edit') }}
          </MTooltip>
        </FlotoAnchorLink>
        <FlotoDeleteBtn
          only-icon
          class="mx-1"
          :message="t('confirm_delete_item', { item: tc('task') })"
          @confirm="remove"
        />
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import SortBy from 'lodash/sortBy'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import { getTasksApi, deleteTaskApi, updateTasksApi } from '@/components/task/api'
import { useTaskComputed, useTaskMethods } from '@/state/task/helpers'

defineOptions({ name: 'TaskLists' })

const { t, tc } = useI18n()
const router = useRouter()
const { getModuleRoute } = useModules()

const props = defineProps({
  moduleName: { type: String, required: true },
  parentId: { type: Number, default: undefined },
  addRoute: { type: Object, default: undefined },
})

const isDragging = ref(false)
const searchTerm = ref('')
const listRef = ref(null)

const tableColumns = [
  { name: `${tc('subject')}`, key: 'subject' },
  { name: `${tc('priority')}`, key: 'priorityId' },
  { name: `${tc('task_type')}`, key: 'taskTypeId' },
  { name: `${tc('estimated_time')}`, key: 'estimatedTime' },
  { name: `${tc('assignee')}`, key: 'technicianId' },
  {
    name: `${tc('action', 2)}`,
    key: 'actions',
    width: '120px',
  },
]

const templateModuleName = computed(() => {
  return `${props.moduleName}_template`
})

const { taskTypeOptions } = useTaskComputed()
const { initTaskType } = useTaskMethods()

onMounted(() => {
  if (!taskTypeOptions.value || taskTypeOptions.value.length === 0) {
    initTaskType()
  }
})

function handlecreateTask() {
  const link = getModuleRoute('templates', 'edit', {
    params: { id: props.parentId },
    query: { type: props.moduleName, activeTab: 'tasks' },
  })
  router.push(
    getModuleRoute('my-tasks', 'create', {
      query: {
        moduleName: templateModuleName.value,
        refModel: templateModuleName.value,
        refId: props.parentId,
        backLink: JSON.stringify(link),
        ignoreFormRules: 'true',
      },
    })
  )
}

function editTask(task) {
  const link = getModuleRoute('templates', 'edit', {
    params: { id: props.parentId },
    query: { type: props.moduleName, activeTab: 'tasks' },
  })
  router.push(
    getModuleRoute('my-tasks', 'edit', {
      params: { id: task.id },
      query: {
        moduleName: templateModuleName.value,
        refModel: templateModuleName.value,
        refId: props.parentId,
        backLink: JSON.stringify(link),
        ignoreFormRules: 'true',
      },
    })
  )
}

function getTasks() {
  return getTasksApi({ moduleName: templateModuleName.value }, props.parentId).then((data) => {
    return {
      ...data,
      items: SortBy(data.items || [], 'order'),
    }
  })
}

function deleteTask(item) {
  return deleteTaskApi(templateModuleName.value, props.parentId, item)
}

function bulkUpdateTask(_, items) {
  const payload = {}
  items.forEach((i, index) => {
    payload[i.id] = { objOrder: index + 1 }
  })
  return updateTasksApi(templateModuleName.value, props.parentId, payload)
}
</script>
