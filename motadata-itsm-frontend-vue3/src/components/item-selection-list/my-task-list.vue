<template>
  <FlotoCrudContainer
    ref="list"
    as-table
    :scrollable="searchable || scrollable"
    :module-name="moduleName"
    :immediate="!searchable"
    :fetch-fn="fetchTicketFn"
    :columns="tableColumns"
    :selectable="selectable"
    v-bind="$attrs"
    @selection-change="$emit('selection-change', $event)"
  >
    <template v-if="searchable" v-slot:add-controls="{ refreshList }">
      <MRow class="items-center">
        <MCol>
          <h2 class="font-normal inline-block mb-0">
            {{ tc(moduleName, 2) }}
          </h2>
          <FlotoSearchSelector
            :value="currentSelectedSearch"
            :class="{ invisible: hideSearchSelector }"
            exclude-archived-spam-qual
            :allow-pin="false"
            :persist-search="false"
            :module-name="moduleName"
            @change="currentSelectedSearch = $event"
          />
        </MCol>
      </MRow>
      <MRow class="my-4">
        <MCol
          :class="{
            invisible: ((currentSelectedSearch || {}).systemName || '').indexOf('archive') >= 0,
          }"
        >
          <FlotoSearchBar
            v-model="searchCriteria"
            :default-value="currentSelectedSearch ? currentSelectedSearch.qualifications : []"
            :should-notify-on-default-change="notifyOnDefaultChange"
            :allow-save-search="false"
            :persist-criteria="false"
            :module-name="moduleName"
            @change="refreshList"
          />
        </MCol>
      </MRow>
    </template>
    <template v-slot:form>
      <span />
    </template>
    <template v-slot:subject="{ item, update, remove }">
      <td class="text-ellipsis">
        <div class="flex flex-1 justify-between">
          <FlotoTaskDrawer :default-task="item" disabled @remove="remove(item)" @update="update">
            <template v-slot:trigger="{ open }">
              <a @click="open">
                <ResourceListTitle
                  :name="item.name"
                  :user-id="item.owner"
                  :subject="item.subject"
                  :created-at="item.createdAt"
                />
              </a>
            </template>
          </FlotoTaskDrawer>
          <div class="hover-action-container">
            <FlotoLink
              target="_blank"
              class="icon"
              :to="
                modulesStore.getModuleRoute('my-tasks', 'view', {
                  params: { id: item.id },
                })
              "
            >
              <MIcon name="external-link" />
            </FlotoLink>
          </div>
        </div>
      </td>
    </template>
    <template v-slot:reference="{ item }">
      <td class="text-ellipsis">
        <template v-if="item.parentId">
          <template
            v-if="
              [Constants.REQUEST, Constants.PROBLEM, Constants.CHANGE, Constants.RELEASE].indexOf(
                item.moduleName
              ) >= 0
            "
          >
            <a
              target="_blank"
              :href="
                router.resolve(
                  modulesStore.getModuleRoute('ticket', 'view', {
                    params: { id: item.parentId, ticketType: item.moduleName },
                  })
                ).href
              "
            >
              {{ item.reference }}
            </a>
          </template>
          <template v-if="[Constants.PROJECT].indexOf(item.moduleName) >= 0">
            <a
              target="_blank"
              :href="
                router.resolve(
                  modulesStore.getModuleRoute('project', 'view', {
                    params: { id: item.parentId },
                  })
                ).href
              "
            >
              {{ item.reference }}
            </a>
          </template>
        </template>
        <template v-else> --- </template>
      </td>
    </template>
    <template v-slot:status="{ item, update }">
      <td class="text-ellipsis">
        <FlotoStatusPicker
          :model-value="item.statusId"
          :module-name="Constants.TASK"
          :disabled="!canUpdateTaskStatus(item.moduleName)"
          :allowed-status="isProjectMilestoneTask(item) ? ['open', 'closed'] : []"
          @change="update({ id: item.id, statusId: $event })"
        />
      </td>
    </template>
    <template v-slot:priority="{ item, update }">
      <td class="text-ellipsis">
        <FlotoPriorityPicker
          :disabled="!canUpdateTaskPriority(item.moduleName)"
          :model-value="item.priorityId"
          @change="update({ id: item.id, priorityId: $event })"
        />
      </td>
    </template>
    <template v-slot:due_by="{ item }">
      <td class="text-ellipsis">
        <span
          v-if="
            item.timeRange.endTime &&
            item.closedAt &&
            getItemStatus(item) === 'Closed' &&
            item.closedAt < item.timeRange.endTime
          "
        >
          ---
        </span>
        <FlotoDueDatePicker
          v-else-if="item.timeRange.endTime"
          :model-value="item.timeRange.endTime"
          :show-icon="false"
          disabled
          :calculated-diff="getOverdueDiffFn(item)"
          :module-name="Constants.TASK"
          :status-id="item.statusId"
        />
        <span v-else>---</span>
      </td>
    </template>
    <template v-slot:taskTypeId="{ item, update }">
      <td class="text-ellipsis">
        <FlotoTaskTypePicker
          :model-value="item.taskTypeId"
          disabled
          @update:model-value="update({ id: item.id, taskTypeId: $event })"
        />
      </td>
    </template>
    <template v-slot:actions="{ item }">
      <td
        :class="{
          'sticky-action': actionSticked.indexOf(item.id) >= 0,
          'hover-action-container': hoverableActions,
        }"
      >
        <slot
          name="action"
          :item="item"
          :stick-action="() => stickActionFor(item)"
          :unstick-action="() => unStickActionFor(item)"
        />
      </td>
    </template>
    <template v-slot="slotData">
      <slot v-bind="slotData"></slot>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import Moment from 'moment'
import CloneDeep from 'lodash/cloneDeep'
import Uniq from 'lodash/uniq'
import { transformSearchCriteriasForServer, transformSearchCriteriaForServer } from '@data/search'
import { searchMyTasksApi } from '@modules/my-tasks/my-tasks-api'
import ResourceListTitle from '@components/resource/resource-list-title.vue'
import { useModulesStore } from '@state/modulesStore'
import { useTaskComputed } from '@state/task/helpers'
import { useStatusComputed } from '@state/status/helpers'
import { useTaskPermissions } from '@composables/useTaskPermission'
import { useItemSelectionList } from '@/composables/useItemSelectionList'
import Constants from '@/constants'

// AIDEV-NOTE: Migrated from Vue 2 - 2025-01-22
// Original: Vue 2 Options API with mixins
// Changes: Converted to Composition API, updated imports, removed mixins
// Verified: Component structure and functionality preserved

// Props
const props = defineProps({
  moduleName: {
    type: String,
    default: 'project',
  },
  fetchFn: {
    type: Function,
    default: undefined,
  },
  hasActions: {
    type: Boolean,
    default: false,
  },
  searchable: {
    type: Boolean,
    default: false,
  },
  scrollable: {
    type: Boolean,
    default: false,
  },
  selectable: {
    type: Boolean,
    default: false,
  },
  hiddenColumns: {
    type: Array,
    default: () => [],
  },
  excludeItemsById: {
    type: Array,
    default: () => [],
  },
  hoverableActions: {
    type: Boolean,
    default: false,
  },
  hideSearchSelector: { type: Boolean, default: false },
  notifyOnDefaultChange: { type: Boolean, default: true },
})

// Emits
const emit = defineEmits(['selection-change'])

// Composables
const router = useRouter()
const { tc, t } = useI18n()
const modulesStore = useModulesStore()
const { canUpdateTaskStatus, canUpdateTaskPriority } = useTaskPermissions()
const { initModule } = useItemSelectionList()

// Store computed values
const { taskTypeOptions } = useTaskComputed()
const { taskStatus } = useStatusComputed()

// Refs
const list = ref(null)
const searchCriteria = ref(transformSearchCriteriasForServer(props.moduleName, []))
const actionSticked = ref([])
const currentSelectedSearch = ref(null)

// Computed table columns
const tableColumns = computed(() => [
  {
    name: t('subject'),
    key: 'subject',
    minWidth: '200px',
    class: 'resource-link',
  },
  {
    name: t('reference'),
    key: 'reference',
    width: '100px',
    minWidth: '100px',
  },
  {
    name: `${t('task_type')}`,
    key: 'taskTypeId',
    width: '130px',
    minWidth: '130px',
  },
  {
    name: t('status'),
    key: 'status',
    width: '160px',
    minWidth: '160px',
  },
  {
    name: t('priority'),
    key: 'priority',
    width: '120px',
  },
  {
    name: t('due_by'),
    key: 'due_by',
    width: '200px',
    minWidth: '200px',
  },
  ...(props.hasActions
    ? [
        {
          name: tc('action', 2),
          key: 'actions',
          width: '80px',
        },
      ]
    : []),
])

// Methods
const fetchTicketFn = (limit, offset) => {
  if (props.searchable && !currentSelectedSearch.value && !props.fetchFn) {
    return Promise.resolve({ items: [], total: 0 })
  }
  const criterias = CloneDeep(searchCriteria.value)
  if (props.excludeItemsById.length) {
    const q = transformSearchCriteriaForServer(props.moduleName, {
      operator: { value: 'not_in' },
      paramName: 'id',
      value: props.excludeItemsById,
      valueType: 'long',
    })
    criterias.quals.push(q)
  }
  return props.fetchFn
    ? props.fetchFn(props.moduleName, criterias, limit, offset)
    : searchMyTasksApi(criterias, limit, offset)
}

const getItemStatus = (item) => {
  const statusList = taskStatus.value || []
  return (statusList.find((s) => s.key === item.statusId) || {}).systemName
}

const getOverdueDiffFn = (item) => {
  const status = getItemStatus(item)
  if (status === 'Closed' && item.closedAt && item.timeRange.endTime) {
    if (item.closedAt < item.timeRange.endTime) {
      return 0
    }
    const actual = Moment.unix(Math.abs(item.timeRange.endTime) / 1000)
    const today = Moment.unix(Math.abs(item.closedAt) / 1000)
    const diff = actual.diff(today, 'millisecond')
    return diff
  }
  return undefined
}

const isProjectMilestoneTask = (task) => {
  const taskTypeList = taskTypeOptions.value || []
  const taskTypeId = (taskTypeList.find((t) => t.systemName === 'Milestone') || {}).id
  if (task.moduleName === Constants.PROJECT && task.taskTypeId === taskTypeId) {
    return true
  }
  return false
}

const getProjectTaskType = (task) => {
  if (task.type === 'summary_task') {
    return 'summary_task'
  }
  if (isProjectMilestoneTask(task)) {
    return 'milestone'
  }
  return 'task'
}

const refresh = () => {
  list.value?.refresh()
}

const stickActionFor = (item) => {
  actionSticked.value = Uniq([...actionSticked.value, item.id])
}

const unStickActionFor = (item) => {
  actionSticked.value = actionSticked.value.filter((id) => id !== item.id)
}

// Expose methods for parent components
defineExpose({
  refresh,
})
watch(
  () => currentSelectedSearch.value,
  (newValue) => {
    const quals = newValue ? newValue.qualifications || [] : []
    searchCriteria.value = transformSearchCriteriasForServer(props.moduleName, quals)
  },
  { immediate: true }
)

onMounted(() => {
  initModule(props.moduleName)
})
</script>
