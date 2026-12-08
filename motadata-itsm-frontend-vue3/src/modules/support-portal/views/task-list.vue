<template>
  <AutoRefreshProvider
    :key="Constants.TASK"
    :module-name="Constants.TASK"
    @timer-count-change="timerCounter = $event"
  >
    <FlotoCrudContainer
      ref="crudContainerRef"
      :resource-name="t('task')"
      as-table
      :default-item="defaultTaskData"
      :create-fn="createTask"
      :fetch-fn="fetchTasks"
      :update-fn="updateTask"
      :delete-fn="deleteTask"
      :columns="columns"
      :selectable="false"
      :show-no-data="false"
      class="h-100 resource-list-table-layout"
      prepend-new-item
      :module-name="Constants.TASK"
    >
      <template v-slot:add-controls="{ refreshList, items, create }">
        <FlotoPageHeader :back-link="backLink">
          <template v-slot:title>
            {{ t('task', 2) }}
          </template>
          <template v-slot:title-append>
            <slot name="search-selector" :refresh-list="refreshList">
              <FlotoScrollDropdown
                v-model="selectedSearch"
                class="header-selector search-selector"
                :options="taskSearchOptions"
                @update:model-value="refreshList"
              >
                <template v-slot:trigger>
                  <div
                    ref="trigger"
                    tabindex="0"
                    role="button"
                    class="inline-block ml-4 text-neutral cursor-pointer md-text-base font-normal search-selector-trigger"
                    @keydown="handleKeyDown"
                  >
                    {{ __t((taskSearchOptions.find((o) => o.key === selectedSearch) || {}).text) }}
                    <MIcon name="chevron-down" class="ms-1" />
                  </div>
                </template>
                <template v-slot:menu-item="{ item, selectItem }">
                  <a
                    tabindex="0"
                    href="javascript:;"
                    :aria-label="__t(item.text)"
                    class="item-link flex-1"
                    @click.stop="selectItem(item)"
                  >
                    {{ __t(item.text) }}
                  </a>
                </template>
              </FlotoScrollDropdown>
              <!-- <FlotoSearchSelector
                v-if="searchTitle === null"
                :module-name="Constants.TASK"
                :allow-pin="false"
                :persist-search="false"
                :options="taskSearchOptions"
                @change="refreshList"
              /> -->
            </slot>
          </template>
          <template v-slot:after-title>
            <span v-if="timerCounter" class="flex">
              {{ t('auto_refresh_timer') }}
              <CallTimer
                :key="resetTimerCount"
                class="mx-1"
                type="decrement"
                :start-time="timerCounter"
              />
            </span>
            <!-- <FlotoLink
              v-if="canShowCreateTaskLink"
              id="create-task-btn"
              class="mx-1"
              as-button
              :to="modulesStore.getModuleRoute('support-portal', 'create-task')"
            >
              {{ t('create_task') }}
            </FlotoLink> -->
            <MTooltip>
              <template v-slot:trigger>
                <MButton
                  id="refresh-btn"
                  shape="circle"
                  variant="neutral-lighter"
                  :shadow="false"
                  class="mx-1"
                  :aria-label="t('refresh')"
                  @click="refreshList"
                >
                  <MIcon name="sync" />
                </MButton>
              </template>
              {{ t('refresh') }}
            </MTooltip>
            <ColumnSelector
              class="mx-1"
              :value="columns"
              :column-order="orderedColumns"
              :available-columns="allAvailableColumns"
              @change="($event) => updateColumnPreferences($event, refreshList)"
            />
            <ExportDrawer
              v-if="(items || []).length > 0"
              :module-name="Constants.TASK"
              :default-selected-columns="defaultSelectedColumns"
              :create-fn="handleExportSubmit"
            >
              <template v-slot:trigger="{ open }">
                <MTooltip>
                  <template v-slot:trigger>
                    <MButton
                      shape="circle"
                      variant="neutral-lighter"
                      :shadow="false"
                      class="mx-1"
                      @click="open"
                    >
                      <MIcon name="file-export" />
                    </MButton>
                  </template>
                  {{ t('export') }}
                </MTooltip>
              </template>
            </ExportDrawer>
            <ListPageActionMenu
              :module-name="Constants.TASK"
              :items="items"
              @refresh="refreshList"
            />
          </template>
        </FlotoPageHeader>
        <MRow v-if="!dashboardModuleName" class="!mx-1">
          <MCol>
            <FlotoSearchBar
              :module-name="Constants.TASK"
              :allow-save-search="false"
              :persist-criteria="true"
              :persist-key="searchKey"
              :addition-search-params="additionSearchParams"
              :exclude-search-params="
                hasProjectRequesterLicense ? ['technicianId', 'groupId', 'createdById'] : []
              "
              @change="applyCriteria($event, refreshList)"
            />
          </MCol>
        </MRow>
      </template>
      <template v-slot:form> <span /></template>
      <template v-slot:list-items="listSlotData">
        <div class="w-full flex flex-col flex-1">
          <MRow class="min-h-0 flex-no-wrap flex-1" :gutter="0">
            <MCol v-bind="{ size: 0 }" class="flex flex-col overflow-hidden">
              <FlotoFixedView :no-height="listSlotData.items.length !== 0">
                <FlotoScrollView class="h-full">
                  <div
                    class="flex flex-col min-w-0 h-full"
                    :class="{
                      'flex-1 h-full': listSlotData.items.length === 0,
                    }"
                  >
                    <ActiveTechniciansProvider>
                      <ListTable
                        v-if="listSlotData.items.length >= 0"
                        :key="`${columns.length}`"
                        :shrink-table="false"
                        :selectable="false"
                        :resource-name="t(moduleName)"
                        :columns="columns"
                        view="list"
                        show-no-data
                        :has-actions="!isArchivedSelection"
                        v-bind="listSlotData"
                        @update="listSlotData.update"
                        @remove="listSlotData.remove"
                        @item-click="listSlotData.activateItem"
                      >
                        <template v-slot:row="rowSlotData">
                          <TableRow
                            v-bind="rowSlotData"
                            :module-name="moduleName"
                            :disabled="
                              isArchivedSelection ||
                              isAutomationStatus(rowSlotData.item) ||
                              isTaskClosed(rowSlotData.item) ||
                              !isTaskCanEdit(rowSlotData.item)
                            "
                            :is-form-rule-qualified-for-edit-on-load="
                              isFormRuleQualifiedForEditOnLoad
                            "
                            :is-project-milestone-task="isProjectMilestoneTask"
                            :is-disabled-user-to-reopen-closed-tasks="
                              isDisabledUserToReopenClosedTasks
                            "
                            :can-task-view="
                              !rowSlotData.item.archived &&
                              !isTaskClosed(rowSlotData.item) &&
                              isTaskCanEdit(rowSlotData.item)
                            "
                            :get-overdue-diff-fn="getOverdueDiffFn"
                            :get-item-status="getItemStatus"
                          >
                            <template v-slot:actions="{ item, disabled }">
                              <td
                                v-if="
                                  disabled && !isTaskClosed(item) && !canViewTask(item.moduleName)
                                "
                              >
                                ---
                              </td>
                              <td v-else @click="() => listSlotData.toggleSelectAll()">
                                <FlotoLink
                                  v-if="
                                    !item.archived && !isTaskClosed(item) && isTaskCanEdit(item)
                                  "
                                  :to="
                                    modulesStore.getModuleRoute('support-portal', 'edit-task', {
                                      params: { id: item.id },
                                      ...(item.moduleName
                                        ? {
                                            query: {
                                              moduleName: item.moduleName,
                                            },
                                          }
                                        : {}),
                                    })
                                  "
                                >
                                  <MTooltip>
                                    <template v-slot:trigger>
                                      <MIcon name="pencil" size="small" />
                                    </template>
                                    {{ t('edit') }}
                                  </MTooltip>
                                </FlotoLink>
                                <FlotoTaskDrawer
                                  v-if="isTaskCanView(item)"
                                  :default-task="item"
                                  :details-disabled="
                                    isFormRuleQualifiedForEditOnLoad || !isTaskCanEdit(item)
                                  "
                                  :is-resource-archived="item.referenceArchived || !item.reference"
                                  @remove="() => listSlotData.remove(item)"
                                  @update="(event) => listSlotData.update(event)"
                                >
                                  <template v-slot:trigger="{ open }">
                                    <FlotoAnchorLink
                                      :aria-label="t('view')"
                                      class="mx-2"
                                      @click="open"
                                    >
                                      <MTooltip>
                                        <template v-slot:trigger>
                                          <MIcon name="eye" />
                                        </template>
                                        {{ t('view') }}
                                      </MTooltip>
                                    </FlotoAnchorLink>
                                  </template>
                                </FlotoTaskDrawer>
                                <FlotoDeleteBtn
                                  v-if="
                                    allowUserToDeleteTasks &&
                                    !item.archived &&
                                    isTaskCanArchive(item)
                                  "
                                  only-icon
                                  :message="
                                    t('confirm_delete_item', {
                                      item: t('task'),
                                    })
                                  "
                                  :disabled="
                                    item.moduleName === Constants.PROJECT ||
                                    isFormRuleQualifiedForEditOnLoad
                                  "
                                  @confirm="() => listSlotData.remove(item)"
                                />
                                <DependencyViewDrawer
                                  v-if="
                                    item.moduleName === Constants.PROJECT &&
                                    ((item.predecessors || []).length ||
                                      (item.successors || []).length) &&
                                    isTaskCanView(item)
                                  "
                                  :can-delete="false"
                                  :resource-id="item.parentId"
                                  class="ml-2"
                                  :task="item"
                                  :disabled="isFormRuleQualifiedForEditOnLoad"
                                />
                              </td>
                            </template>
                          </TableRow>
                        </template>
                      </ListTable>
                    </ActiveTechniciansProvider>
                  </div>
                </FlotoScrollView>
              </FlotoFixedView>
            </MCol>
          </MRow>
        </div>
      </template>
    </FlotoCrudContainer>
  </AutoRefreshProvider>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, inject, watch } from 'vue'
import Pick from 'lodash/pick'
import Moment from 'moment'
import CloneDeep from 'lodash/cloneDeep'
import emitter from '@/utils/emitter'
import { defaultTask } from '@/data/task'
import { flattenFields, getOperatorMaps } from '@/data/form'
import { updateTaskApi, createTaskApi, deleteTaskApi } from '@/components/task/api'
import CallTimer from '@/components/call-timer.vue'
import AutoRefreshProvider from '@/components/providers/auto-refresh-provider.vue'
import ColumnSelector from '@/components/crud/column-selector.vue'
import DependencyViewDrawer from '@/modules/project/components/project-task/dependency-view-drawer.vue'
import { executionTypeMap, userTypeMap, eventTypeMap } from '@/data/form-rules'
import { searchMyTasksApi } from '@/modules/my-tasks/my-tasks-api'
import { getAvailableColumnsForTable } from '@/modules/support-portal/helpers/task-table-columns.js'
import ListTable from '@/modules/users/components/list-table.vue'
import ExportDrawer from '@/components/export/export-drawer.vue'
import TableRow from '@/modules/my-tasks/components/list-table-row.vue'
import { exportDataApi } from '@/modules/ticket/ticket-api'
import { getEncryptedPassword } from '@/utils/password'
import ActiveTechniciansProvider from '@/components/providers/active-technicians-provider.vue'
import ListPageActionMenu from '@/modules/my-tasks/components/list-page-actions-menu.vue'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
  transformBatchQualForServer,
  dropdownTypeMap,
} from '@/data/qualification'
import { generateId } from '@/utils/id'
import { getFieldByRequesterAccess } from '@/modules/support-portal/helpers/field-access'
import { useI18n } from '@/composables/useI18n'
import { usePersistedSearch } from '@/composables/usePersistedSearch'
import { useModulesStore } from '@/state/modulesStore'
import { useTaskPermissions } from '@/composables/useTaskPermission'
import { useLicenseComputed } from '@/state/license/helpers'
import { useTaskComputed } from '@/state/task/helpers'
import { useStatusComputed } from '@/state/status/helpers'
import { usePreferenceComputed, usePreferenceMethods } from '@/state/preference/helpers'
import { useFormComputed } from '@/state/form/helpers'
import { useAuthComputed } from '@/state/auth/helpers'
import Constants from '@/constants'

defineOptions({ name: 'SupportPortalTaskList' })

// Props
const props = defineProps({
  searchTitle: { type: String, default: null },
  dashboardModuleName: { type: String, default: null },
  defaultQualifications: { type: Object, default: null },
  allowKanbanView: { type: Boolean, default: true },
  backLink: { type: Object, default: undefined },
  isWidgetCall: { type: Boolean, default: false },
})

// Composables
const { t, tc, __t, __tc } = useI18n()
const modulesStore = useModulesStore()
const { canCreateTask, canViewTask, canUpdateTask, canArchiveTask } = useTaskPermissions()

// Store composables
const { hasProjectRequesterLicense } = useLicenseComputed()
const { taskTypeOptions } = useTaskComputed()
const { taskStatus } = useStatusComputed()
const {
  allowUserToReopenClosedTasks,
  allowUserToDeleteTasks,
  defaultListingColumnsForSupportPortal,
  userPreferences,
  attachmentPassword,
} = usePreferenceComputed()
const { updateModulePreference } = usePreferenceMethods()
const { taskForm } = useFormComputed()
const { user } = useAuthComputed()

// Inject
const formRulesContext = inject('formRulesContext', {})
// Reactive data
const defaultTaskData = ref(CloneDeep(defaultTask))
const taskSearchOptions = ref([
  { text: 'all_open_tasks', key: 'all_open_tasks' },
  { text: 'task_reported_by_me', key: 'task_reported_by_me' },
  { text: 'my_tasks', key: 'my_tasks' },
  { text: 'all_tasks', key: 'all_tasks' },
  { text: 'all_archived_task', key: 'all_archived_task' },
])
const moduleName = computed(() => Constants.TASK)
const view = ref('list')
const isFormRuleQualifiedForEditOnLoad = ref(false)
const allAvailableColumns = ref([])
const customFieldColumns = ref([])
const columns = ref([])
const orderedColumns = ref([])
const sortableColumnOptions = ref([])
const timerCounter = ref(0)
const resetTimerCount = ref(1)
// Own key: `task` is the technician My Tasks list's entry.
const searchKey = 'support_portal_task'
const searchCriterias = ref(usePersistedSearch(Constants.TASK, { key: searchKey }))
const selectedSearch = ref('all_open_tasks')
const crudContainerRef = ref(null)
const trigger = ref(null)
// Computed properties
const formRulesUserTypeFilter = computed(() => [
  userTypeMap['all'],
  userTypeMap['technician'],
  userTypeMap['logged_in_user'],
])

const isArchivedSelection = computed(() => selectedSearch.value === 'all_archived_task')

const defaultSelectedColumns = computed(() => columns.value.map((c) => c.key))

const canShowCreateTaskLink = computed(() => {
  return (
    // Check if not in dashboard mode
    !props.dashboardModuleName &&
    // Check if user has create permission for any module
    canCreateTask(Constants.TASK)
  )
})

const getAccessViolatedColumns = computed(() => {
  const hideColumns = []
  if (hasProjectRequesterLicense.value) {
    hideColumns.push('technicianGroup')
  } else {
    hideColumns.push('userGroup')
  }
  return hideColumns
})
const additionSearchParams = computed(() => {
  if (hasProjectRequesterLicense.value) {
    return [
      {
        key: generateId(),
        name: `${t('assignee')}`,
        paramName: 'technicianId',
        inputType: 'requester',
        valueType: 'long',
        vuexOptionKey: 'requesterOptions',
        options: dropdownTypeMap.assignee().options,
        exclusive: true,
        operators: [...getOperatorMaps().listWithEqual],
        allowedModules: [Constants.TASK],
      },
      {
        key: generateId(),
        name: t('user_group'),
        paramName: 'groupId',
        inputType: 'dropdown',
        valueType: 'long',
        vuexOptionKey: 'userGroupsOptions',
        exclusive: true,
        searchableDropdown: true,
        operators: [...getOperatorMaps().list],
        allowedModules: [Constants.TASK],
      },
      {
        key: generateId(),
        name: `${t('created_by')}`,
        paramName: 'createdById',
        inputType: 'requester',
        valueType: 'long',
        vuexOptionKey: 'requesterOptions',
        exclusive: true,
        operators: [...getOperatorMaps().list],
        allowedModules: [Constants.TASK],
      },
    ]
  }
  return []
})

const getClosedTasks = computed(() => {
  return taskStatus.value
    .filter((s) => s.systemName === 'Not Started' || s.systemName === 'Closed')
    .map((s) => s.key)
})
// Lifecycle hooks
const autoRefresh = () => {
  refresh()
  resetTimerCount.value++
}

onMounted(() => {
  emitter.on(`app:${Constants.TASK}:list:refresh`, autoRefresh)

  const isFormRuleQualified = formRulesContext.isFormRuleQualified({
    executionTypes: [executionTypeMap['create_and_edit'], executionTypeMap['edit']],
    userTypes: formRulesUserTypeFilter.value,
    eventType: eventTypeMap['load'],
  })
  const isFormRuleQualifiedForFieldChange =
    ((formRulesContext.formRules || {})[eventTypeMap['change']] || []).filter(
      (r) =>
        [executionTypeMap['create_and_edit'], executionTypeMap['edit']].indexOf(
          r.formRuleExecutionOn
        ) >= 0
    ).length > 0
  isFormRuleQualifiedForEditOnLoad.value = isFormRuleQualified || isFormRuleQualifiedForFieldChange
})

onUnmounted(() => {
  emitter.off(`app:${Constants.TASK}:list:refresh`, autoRefresh)
})

// Methods (defined before watchers to avoid initialization errors)
const changeOrderedColumns = () => {
  orderedColumns.value = Object.freeze(defaultListingColumnsForSupportPortal.value(Constants.TASK))
  columns.value = orderedColumns.value
    .map((key) => allAvailableColumns.value.find((c) => c.key === key))
    .filter(Boolean)
}

const prepareAvailableColumns = () => {
  const allFields = flattenFields(taskForm.value.fields || [])
  const filteredFields = allFields.filter(
    (f) =>
      [
        'text',
        'radio',
        'dropdown',
        'dependent',
        'datetime',
        'number',
        'url',
        'currency',
        'SystemFieldRest',
      ].indexOf(f.type) >= 0 &&
      f.useOnPortal &&
      ['reference', 'subject', 'duration'].indexOf(f.paramName) === -1
  )
  const flattenFilteredFields = flattenFields(filteredFields)
  // First filter by requester access
  let fields = getFieldByRequesterAccess(flattenFilteredFields, user.value)
  allAvailableColumns.value = Object.freeze(
    getAvailableColumnsForTable(fields, getAccessViolatedColumns.value)
  )
}

// Watchers
watch(
  () => taskForm.value,
  () => {
    prepareAvailableColumns()
  },
  { immediate: true }
)

watch(
  () => userPreferences.value,
  () => {
    changeOrderedColumns()
  },
  { immediate: true }
)
// Methods
const buildSearchQualification = () => {
  switch (selectedSearch.value) {
    case 'all_open_tasks':
      return [
        buildRelationalQualificationStructure(
          'task.statusId',
          'not_in',
          getClosedTasks.value,
          'long',
          'property'
        ),
      ]
    case 'task_reported_by_me':
      return [
        transformBatchQualForServer(
          [
            buildRelationalQualificationStructure(
              'task.createdById',
              'equal',
              'current_user',
              'variable',
              'property'
            ),
            buildRelationalQualificationStructure(
              'task.statusId',
              'not_in',
              getClosedTasks.value,
              'long',
              'property'
            ),
          ],
          'and'
        ),
      ]
    case 'my_tasks':
      return [
        transformBatchQualForServer(
          [
            buildRelationalQualificationStructure(
              'task.technicianId',
              'equal',
              'current_user',
              'variable',
              'property'
            ),
            buildRelationalQualificationStructure(
              'task.statusId',
              'not_in',
              getClosedTasks.value,
              'long',
              'property'
            ),
          ],
          'and'
        ),
      ]
    case 'all tasks':
      return []
    case 'all_archived_task':
      return [buildRelationalQualificationStructure('removed', 'equal', true, 'boolean', 'db')]
    default:
      return []
  }
}
const handleKeyDown = ($event) => {
  // ' ' => spacebar
  if ($event instanceof KeyboardEvent && $event.key !== ' ') {
    return
  }
  trigger.value.click()
}

const applyCriteria = (searchCriteriasValue, refreshList) => {
  searchCriterias.value = searchCriteriasValue
  refreshList()
}

const isAutomationStatus = (item) => {
  if (item.moduleName !== Constants.PROJECT) {
    const statusName = getItemStatus(item)
    return statusName === 'Not Started'
  }
  return false
}

const getItemStatus = (item) => {
  return ((taskStatus.value || []).find((s) => s.key === item.statusId) || {}).systemName
}

const isTaskClosed = (item) => {
  return getItemStatus(item) === 'Closed'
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
const createTask = (task) => {
  return createTaskApi(undefined, undefined, task)
}

const buildCriterias = () => {
  if (searchCriterias.value) {
    return {
      ...searchCriterias.value,
      quals: [...searchCriterias.value.quals, ...buildSearchQualification()],
    }
  }
  return buildFlatQualificationStructure(buildSearchQualification())
}

const fetchTasks = (limit, offset, sortedColumn) => {
  return searchMyTasksApi(buildCriterias(), limit, offset, sortedColumn, {
    isWidgetCall: props.isWidgetCall,
  })
}

const updateTask = (task) => {
  return updateTaskApi(undefined, undefined, task)
}

const deleteTask = (task) => {
  return deleteTaskApi(undefined, undefined, task)
}
const isProjectMilestoneTask = (task) => {
  const taskTypeId = (taskTypeOptions.value.find((t) => t.systemName === 'Milestone') || {}).id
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

const isDisabledUserToReopenClosedTasks = (task) => {
  const currentTask = taskStatus.value.find((f) => f.key === (task || {}).statusId)
  if (
    currentTask &&
    !allowUserToReopenClosedTasks.value &&
    (currentTask.systemName || '').toLowerCase() === 'closed'
  ) {
    return true
  }

  return isProjectMilestoneTask(task) || isFormRuleQualifiedForEditOnLoad.value
}
const updateColumnPreferences = (value, refreshFn) => {
  const columnsValue = value.map((v) => v.key)
  const moduleNameValue = Constants.TASK
  updateModulePreference({
    moduleName: moduleNameValue,
    columnsForSupportPortal: columnsValue,
  }).then(() => refreshFn())
}

const getAvailableAttachmentPassword = (data) => {
  const availableAttachmentPassword = data.protectedPassword
    ? getEncryptedPassword(data.protectedPassword)
    : getEncryptedPassword(attachmentPassword.value)
  return data.enabled ? availableAttachmentPassword : ''
}

const handleExportSubmit = (data) => {
  const requestData = {}
  const qualification = buildCriterias()
  requestData.model = Constants.TASK
  requestData.exportFormat = data.exportFormat
  requestData.enabled = data.enabled
  requestData.attachmentPassword = getAvailableAttachmentPassword(data)
  const requestedColumns = []
  data.columns.forEach((c, i) => requestedColumns.push({ propKey: c, orderNumber: i + 1 }))
  requestData.columns = requestedColumns
  requestData.qualification = props.defaultQualifications || qualification
  return exportDataApi(requestData)
}

const refresh = () => {
  if (crudContainerRef.value) {
    crudContainerRef.value.refresh()
  }
}

const isTaskCanView = (item) => {
  return canViewTask(item.moduleName)
}

const isTaskCanEdit = (item) => {
  return canUpdateTask(item.moduleName)
}

const isTaskCanArchive = (item) => {
  return canArchiveTask(item.moduleName)
}
</script>
