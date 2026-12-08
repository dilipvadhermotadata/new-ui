<template>
  <MyTaskKanbanView
    v-if="view === 'kanban'"
    :dashboard-module-name="dashboardModuleName"
    :default-qualifications="defaultQualifications"
    :search-title="searchTitle"
    :back-link="backLink"
    @viewChange="view = $event"
  />
  <AutoRefreshProvider
    v-else-if="view === 'list'"
    :key="Constants.TASK"
    :module-name="Constants.TASK"
    @timer-count-change="timerCounter = $event"
  >
    <FlotoCrudContainer
      ref="crudContainerRef"
      :resource-name="tc('task')"
      as-table
      :default-item="defaultTaskData"
      :create-fn="createTask"
      :fetch-fn="fetchTasks"
      :immediate="dashboardModuleName !== null"
      :update-fn="updateTask"
      :delete-fn="deleteTask"
      :columns="columns"
      :selectable="effectiveSelectable"
      :show-no-data="false"
      class="h-100 resource-list-table-layout"
      prepend-new-item
      :module-name="Constants.TASK"
      @pageChange="bulkUpdateErrors = null"
    >
      <template v-slot:add-controls="{ refreshList, items, sortedColumn }">
        <FlotoPageHeader :use-padding="true" :back-link="backLink">
          <template v-slot:title>
            {{ tc('task', 2) }}
          </template>
          <template v-slot:title-append>
            <slot name="search-selector" :refresh-list="refreshList">
              <FlotoSearchSelector
                v-if="searchTitle === null"
                :module-name="Constants.TASK"
                allow-pin
                persist-search
                @change="handleSearchChange($event, refreshList)"
              />
              <div v-else class="inline-block ml-4 text-neutral cursor-pointer md-text-base flex-1">
                {{ searchTitle }}
              </div>
            </slot>
          </template>
          <template v-slot:after-title>
            <span v-if="timerCounter" class="flex">
              {{ tc('auto_refresh_timer') }}
              <CallTimer
                :key="resetTimerCount"
                class="!mx-1"
                type="decrement"
                :start-time="timerCounter"
              />
            </span>
            <FlotoLink
              v-if="canShowCreateTaskLink"
              id="create-task-btn"
              class="!mx-1"
              as-button
              :to="modules.getModuleRoute('my-tasks', 'create')"
            >
              {{ t('create_task') }}
            </FlotoLink>
            <MTooltip>
              <template v-slot:trigger>
                <MButton
                  id="refresh-btn"
                  shape="circle"
                  variant="neutral-lighter"
                  :shadow="false"
                  class="!mx-1"
                  :aria-label="t('refresh')"
                  @click="refreshList"
                >
                  <MIcon name="sync" size="md" />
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
            <MTooltip v-if="allowKanbanView" placement="topRight">
              <template v-slot:trigger>
                <MButton
                  shape="circle"
                  variant="neutral-lighter"
                  :shadow="false"
                  class="!mx-1"
                  @click="view = 'kanban'"
                >
                  <MIcon name="columns" size="md" />
                </MButton>
              </template>
              {{ t('kanban_view') }}
            </MTooltip>
            <ExportDrawer
              v-if="(items || []).length > 0"
              :module-name="Constants.TASK"
              :default-selected-columns="defaultSelectedColumns"
              :create-fn="(data) => handleExportSubmit(data, sortedColumn)"
            >
              <template v-slot:trigger="{ open }">
                <MTooltip>
                  <template v-slot:trigger>
                    <MButton
                      shape="circle"
                      variant="neutral-lighter"
                      :shadow="false"
                      class="!mx-1"
                      :aria-label="t('export')"
                      @click="open"
                    >
                      <MIcon name="file-export" size="md" />
                    </MButton>
                  </template>
                  {{ t('export') }}
                </MTooltip>
              </template>
            </ExportDrawer>
            <ExportButton
              v-if="(items || []).length > 0"
              :button-text="t('download')"
              class="!mx-1"
              :header="`${t('download')}`"
              :file-name="tc('task', 2)"
              :options="[
                { text: t('excel'), value: 'excel' },
                { text: t('csv'), value: 'csv' },
              ]"
              :default-data="{ exportFormat: 'excel' }"
              :download-fn="(data) => handleDownloadTasks(data, sortedColumn)"
            >
              <template v-slot:trigger>
                <MTooltip>
                  <template v-slot:trigger>
                    <MButton
                      shape="circle"
                      variant="neutral-lighter"
                      :aria-label="t('download')"
                      :shadow="false"
                    >
                      <MIcon name="download" size="md" />
                    </MButton>
                  </template>
                  {{ t('download') }}
                </MTooltip>
              </template></ExportButton
            >
            <ListPageActionMenu
              :module-name="Constants.TASK"
              :items="items"
              @refresh="refreshList"
            />
          </template>
        </FlotoPageHeader>
        <MRow v-if="!dashboardModuleName">
          <MCol
            :class="{
              invisible: (currentSelectedSearch.systemName || '').indexOf('spam') >= 0,
            }"
            class="mb-2 mx-2"
          >
            <slot name="search" :refresh-list="refreshList">
              <FlotoSearchBar
                :module-name="Constants.TASK"
                :persist-criteria="true"
                :default-value="currentSelectedSearch.qualifications"
                :exclude-search-params="
                  hasProjectRequesterLicense ? ['technicianId', 'groupId', 'createdById'] : []
                "
                :addition-search-params="additionSearchParams"
                @change="refreshList"
              />
            </slot>
          </MCol>
        </MRow>
      </template>
      <template v-slot:before-list>
        <MRow v-if="bulkUpdateErrors?.length" class="px-2 mb-2">
          <MCol>
            <MAlert type="error" banner :show-icon="false" class="bulk-update-alert">
              <span class="ml-2 text-secondary-red">
                {{
                  t('bulk_update_error', {
                    resource: tc(Constants.TASK, bulkUpdateErrors.length),
                  })
                }}
              </span>
              <BulkUpdateErrorDrawer :module-name="Constants.TASK" :errors="bulkUpdateErrors">
                <b
                  class="text-underline ml-2 text-secondary-red inline-flex items-center whitespace-nowrap"
                  style="text-decoration: underline"
                >
                  <span>{{ t('view_error_details') }}</span>
                  <MIcon name="chevron-right" class="ml-1" />
                </b>
              </BulkUpdateErrorDrawer>
              <template v-slot:close-btn>
                <MIcon name="times" @click="bulkUpdateErrors = null" />
              </template>
            </MAlert>
          </MCol>
        </MRow>
      </template>
      <template v-slot:bulk-actions="slotData">
        <BulkActions
          v-bind="slotData"
          :module-name="Constants.TASK"
          :mode="bulkActionMode"
          :refresh-list="refresh"
          @bulk-update-error="handleBulkUpdateErrors"
        />
      </template>
      <template v-slot:form> <span /></template>
      <template v-slot:list-items="listSlotData">
        <div class="w-full flex flex-col flex-1">
          <MRow class="min-h-0 flex-no-wrap flex-1" :gutter="0">
            <MCol :size="12" class="flex flex-col h-full">
              <FlotoFixedView :no-height="listSlotData.items.length !== 0">
                <FlotoScrollView class="h-full">
                  <div
                    class="flex flex-col min-w-0"
                    :class="{
                      'flex-1 h-full': listSlotData.items.length === 0,
                    }"
                  >
                    <ActiveTechniciansProvider>
                      <ListTable
                        v-if="columns.length"
                        :key="`${columns.length}`"
                        :shrink-table="false"
                        :selectable="effectiveSelectable"
                        :resource-name="tc(moduleName)"
                        :columns="columns"
                        view="list"
                        show-no-data
                        :has-actions="isAllowedActionColumn"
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
                              rowSlotData.item.referenceInStage ||
                              !isTaskCanEdit(rowSlotData.item)
                            "
                            :is-form-rule-qualified-for-edit-on-load="
                              isFormRuleQualifiedForEditOnLoad
                            "
                            :is-project-milestone-task="isProjectMilestoneTask"
                            :is-disabled-user-to-reopen-closed-tasks="
                              isDisabledUserToReopenClosedTasks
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
                                <span class="flex items-center">
                                  <FlotoLink
                                    v-if="
                                      !item.archived &&
                                      !isTaskClosed(item) &&
                                      !item.referenceInStage &&
                                      isTaskCanEdit(item)
                                    "
                                    as-button
                                    variant="transparent"
                                    class="small-icon-button"
                                    :to="
                                      modules.getModuleRoute('my-tasks', 'edit', {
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
                                        <MIcon name="pencil" size="lg" />
                                      </template>
                                      {{ t('edit') }}
                                    </MTooltip>
                                  </FlotoLink>
                                  <FlotoTaskDrawer
                                    v-if="isTaskCanView(item)"
                                    :default-task="item"
                                    :disabled="item.referenceInStage"
                                    :details-disabled="
                                      isFormRuleQualifiedForEditOnLoad || !isTaskCanEdit(item)
                                    "
                                    :is-resource-archived="
                                      item.referenceArchived || !item.reference
                                    "
                                    @remove="() => listSlotData.remove(item)"
                                    @update="(event) => listSlotData.update(event)"
                                  >
                                    <template v-slot:trigger="{ open }">
                                      <MButton
                                        as-button
                                        variant="transparent"
                                        class="small-icon-button"
                                        :aria-label="t('view')"
                                        @click="open"
                                      >
                                        <MTooltip>
                                          <template v-slot:trigger>
                                            <MIcon name="eye" size="lg" />
                                          </template>
                                          {{ t('view') }}
                                        </MTooltip>
                                      </MButton>
                                    </template>
                                  </FlotoTaskDrawer>
                                  <FlotoDeleteBtn
                                    v-if="
                                      allowUserToDeleteTasks &&
                                      !item.archived &&
                                      isTaskCanArchive(item)
                                    "
                                    only-icon
                                    size="lg"
                                    :message="
                                      t('confirm_delete_item', {
                                        item: tc('task'),
                                      })
                                    "
                                    :disabled="item.moduleName === Constants.PROJECT"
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
                                </span>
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
import { useRoute } from 'vue-router'
import { useModules } from '@composables/useModules'
import { useTaskPermissions } from '@composables/useTaskPermission'
import { useLicenseComputed, useLicenseMethods } from '@state/license/helpers'
import { usePageComputed, usePageMethods } from '@state/page/helpers'
import { useTaskComputed, useTaskMethods } from '@state/task/helpers'
import { useStatusComputed, useStatusMethods } from '@state/status/helpers'
import { usePreferenceComputed, usePreferenceMethods } from '@state/preference/helpers'
import { useFormComputed, useFormMethods } from '@state/form/helpers'
import { useFormStore } from '@/state/form/formStore'
import { useUserGroupComputed, useUserGroupMethods } from '@state/user-group/helpers'
import { useTechnicianComputed, useTechnicianMethods } from '@state/technician/helpers'
import emitter from '@utils/emitter'
import Pick from 'lodash/pick'
import Moment from 'moment'
import CloneDeep from 'lodash/cloneDeep'
import { defaultTask } from '@data/task'
import { flattenFields, getOperatorMaps } from '@data/form'
import { updateTaskApi, createTaskApi, deleteTaskApi } from '@components/task/api'
import { executionTypeMap, userTypeMap, eventTypeMap } from '@data/form-rules'
import {
  transformSearchCriteriasForServer,
  isArchivedQualExist,
  isSpamQualExist,
} from '@data/search'
import { searchMyTasksApi } from '../my-tasks-api'
import MyTaskKanbanView from '../components/my-task-kanban-view.vue'
import CallTimer from '@components/call-timer.vue'
import { getAvailableColumnsForTable } from '../helpers/table-columns'
import ListTable from '../components/list-table.vue'
import ExportDrawer from '@components/export/export-drawer.vue'
import ExportButton from '@modules/reports/components/export-button.vue'
import ColumnSelector from '@components/crud/column-selector.vue'
import TableRow from '../components/list-table-row.vue'
import { exportDataApi } from '@modules/ticket/ticket-api'
import { getEncryptedPassword } from '@utils/password'
import { downloadApi } from '@src/modules/reports/reports-api'
import AutoRefreshProvider from '@components/providers/auto-refresh-provider.vue'
import ActiveTechniciansProvider from '@components/providers/active-technicians-provider.vue'
import ListPageActionMenu from '../components/list-page-actions-menu.vue'
import { generateId } from '@utils/id'
import { dropdownTypeMap } from '@data/qualification'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import DependencyViewDrawer from '@modules/project/components/project-task/dependency-view-drawer.vue'
import BulkActions from '../components/bulk-actions.vue'
import BulkUpdateErrorDrawer from '../components/bulk-update-error-drawer.vue'
defineOptions({ name: 'MyTasksPage' })

// Props
const props = defineProps({
  searchTitle: { type: String, default: null },
  dashboardModuleName: { type: String, default: null },
  defaultQualifications: { type: Object, default: null },
  allowKanbanView: { type: Boolean, default: true },
  backLink: { type: Object, default: undefined },
  isWidgetCall: { type: Boolean, default: false },
  selectable: { type: Boolean, default: false },
})
// Emits
const emit = defineEmits(['viewChange'])

// Composables
const { t, tc } = useI18n()
const route = useRoute()
const modules = useModules()
const { canCreateTask, canViewTask, canUpdateTask, canArchiveTask } = useTaskPermissions()
const eventBus = emitter

// Store composables
const { hasProjectRequesterLicense: hasProjectRequesterLicenseComputed } = useLicenseComputed()
const { fetchLicense } = useLicenseMethods()

const { taskSearches, taskSelectedSearch, taskSearchCriterias } = usePageComputed()
const { selectPageSearch } = usePageMethods()

const { taskTypeOptions } = useTaskComputed()
const { fetchTaskTypes } = useTaskMethods()

const { taskStatus } = useStatusComputed()
const { fetchTaskStatus } = useStatusMethods()

const {
  allowUserToReopenClosedTasks,
  allowUserToDeleteTasks,
  defaultListingColumns,
  userPreferences,
  attachmentPassword,
} = usePreferenceComputed()
const { updateModulePreference } = usePreferenceMethods()

const { taskForm } = useFormComputed()
const { fetchTaskForm } = useFormMethods()
const formStore = useFormStore()

const { userGroupsOptions } = useUserGroupComputed()
const { fetchUserGroups } = useUserGroupMethods()

const { technicianOptions } = useTechnicianComputed()
const { fetchTechnicians } = useTechnicianMethods()

// Inject
const formRulesContext = inject('formRulesContext')

// Reactive data
const defaultTaskData = ref(CloneDeep(defaultTask))
const view = ref('list')
const isFormRuleQualifiedForEditOnLoad = ref(false)
const allAvailableColumns = ref([])
const customFieldColumns = ref([])
const columns = ref([])
const orderedColumns = ref([])
const sortableColumnOptions = ref([])
const timerCounter = ref(0)
const resetTimerCount = ref(1)
const crudContainerRef = ref(null)
const bulkUpdateErrors = ref(null)

// Computed properties
const moduleName = computed(() => Constants.TASK)
const hasProjectRequesterLicense = hasProjectRequesterLicenseComputed

const currentSelectedSearch = computed(() => taskSelectedSearch() || {})
const searchCriterias = computed(() => taskSearchCriterias() || [])
const formRulesUserTypeFilter = computed(() => [
  userTypeMap['all'],
  userTypeMap['technician'],
  userTypeMap['logged_in_user'],
])

const defaultSelectedColumns = computed(() => columns.value.map((c) => c.key))

const isAllowedActionColumn = computed(
  () => !isArchivedQualExist(currentSelectedSearch.value.qualifications)
)

const isArchivedSelection = computed(() =>
  isArchivedQualExist(currentSelectedSearch.value.qualifications)
)

const canShowCreateTaskLink = computed(
  () => !props.dashboardModuleName && canCreateTask(Constants.TASK)
)

// Standalone task list keeps bulk selection; dashboard views (dashboardModuleName
// set) fall back to the `selectable` prop (default false) so they don't grow a
// checkbox/bulk column — matching the Vue 2 list which had selection disabled.
const effectiveSelectable = computed(() => (props.dashboardModuleName ? props.selectable : true))

const additionSearchParams = computed(() => {
  if (hasProjectRequesterLicense.value) {
    return [
      {
        key: generateId(),
        name: `${tc('assignee')}`,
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
        name: `${t('user_group')}`,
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
        name: `${tc('created_by')}`,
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

const bulkActionMode = computed(() => {
  if (isArchivedQualExist(currentSelectedSearch.value.qualifications)) {
    return 'archive'
  }
  return undefined
})

// Lifecycle
const autoRefresh = () => {
  refresh()
  resetTimerCount.value++
}

onMounted(() => {
  eventBus.on(`app:${Constants.TASK}:list:refresh`, autoRefresh)
})

onUnmounted(() => {
  eventBus.off(`app:${Constants.TASK}:list:refresh`, autoRefresh)
})

// Async init after hooks are registered
onMounted(async () => {
  // Check for qualification in history state and select search
  const qualification = (window.history.state || {}).qualification
  if (qualification) {
    const unwatch = watch(
      () => taskSearches(),
      (searches) => {
        const search = (searches || []).find(
          (s) => (s.systemName || '').toLowerCase() === qualification.toLowerCase()
        )
        if (search) {
          selectPageSearch(moduleName.value, search)
          unwatch()
        }
      },
      { immediate: true }
    )
  }

  // Fetch the form and status needed for columns and status names.
  // fetchPage already runs once at module level (useInitTaskModule via main.vue),
  // which persists across list <-> detail navigation. Re-fetching here would
  // overwrite the user's applied search filter on every back-navigation remount.
  await Promise.all([fetchTaskForm(), fetchTaskStatus()])

  if (route.params.qualification) {
    const allSearches = taskSearches() || []
    const search = allSearches.find(
      (s) => (s.systemName || '').toLowerCase() === (route.params.qualification || '').toLowerCase()
    )
    if (search) {
      selectPageSearch(moduleName.value, search)
    }
  }

  // Form rules logic
  // formRulesContext is an unprovided inject when this list is rendered without a
  // FormRulesProvider ancestor (e.g. the dashboard KPI widget view), so guard the
  // access — matching the Vue 2 behaviour where the context was simply absent.
  const isFormRuleQualified = formRulesContext?.isFormRuleQualified?.({
    executionTypes: [executionTypeMap['create_and_edit'], executionTypeMap['edit']],
    userTypes: formRulesUserTypeFilter.value,
    eventType: eventTypeMap['load'],
  })

  const isFormRuleQualifiedForFieldChange =
    ((formRulesContext?.formRules || {})[eventTypeMap['change']] || []).filter(
      (r) =>
        [executionTypeMap['create_and_edit'], executionTypeMap['edit']].indexOf(
          r.formRuleExecutionOn
        ) >= 0
    ).length > 0

  isFormRuleQualifiedForEditOnLoad.value = isFormRuleQualified || isFormRuleQualifiedForFieldChange

  // Initial columns after form fetch
  prepareAvailableColumns()
  changeOrderedColumns()
})

// Methods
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

const fetchTasks = (limit, offset, sortedColumn) => {
  const qualification = transformSearchCriteriasForServer(Constants.TASK, searchCriterias.value)
  return searchMyTasksApi(
    props.defaultQualifications || qualification,
    limit,
    offset,
    sortedColumn,
    { isWidgetCall: props.isWidgetCall }
  )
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
  const statuses = Array.isArray(taskStatus.value) ? taskStatus.value : []
  const currentTask = statuses.find((f) => f.key === (task || {}).statusId)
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
  const columns = value.map((v) => v.key)
  const moduleName = Constants.TASK
  updateModulePreference({
    moduleName,
    columns,
  }).then(() => refreshFn())
}

const changeOrderedColumns = () => {
  orderedColumns.value = Object.freeze(defaultListingColumns.value(Constants.TASK))
  columns.value = orderedColumns.value
    .map((key) => allAvailableColumns.value.find((c) => c.key === key))
    .filter(Boolean)
}

const prepareAvailableColumns = () => {
  const form = formStore.getFormByModule(Constants.TASK)
  const fieldsArray = Array.isArray(form.fields) ? form.fields : []
  const allFields = flattenFields(fieldsArray)
  const filteredFields = allFields.filter(
    (f) =>
      ['text', 'radio', 'dropdown', 'dependent', 'datetime', 'number', 'url', 'currency'].indexOf(
        f.type
      ) >= 0
  )
  const availableColumns = Object.freeze(getAvailableColumnsForTable(filteredFields))
  allAvailableColumns.value = availableColumns
  sortableColumnOptions.value = Object.freeze(
    availableColumns.filter((c) => c.sortable).map((c) => ({ text: c.name, key: c.key }))
  )
}

const getAvailableAttachmentPassword = (data) => {
  const availableAttachmentPassword = data.protectedPassword
    ? getEncryptedPassword(data.protectedPassword)
    : getEncryptedPassword(attachmentPassword.value)
  return data.enabled ? availableAttachmentPassword : ''
}

const handleExportSubmit = (data, sortedColumn) => {
  const requestData = {}
  const qualification = transformSearchCriteriasForServer(Constants.TASK, searchCriterias.value)
  requestData.model = Constants.TASK
  requestData.exportFormat = data.exportFormat
  requestData.enabled = data.enabled
  requestData.attachmentPassword = getAvailableAttachmentPassword(data)
  const requestedColumns = []
  data.columns.forEach((c, i) => requestedColumns.push({ propKey: c, orderNumber: i + 1 }))
  requestData.columns = requestedColumns
  requestData.qualification = props.defaultQualifications || qualification
  return exportDataApi(requestData, undefined, sortedColumn)
}

const handleDownloadTasks = (data, sortedColumn) => {
  const requestData = {}
  requestData.model = Constants.TASK
  requestData.exportFormat = data.exportFormat
  requestData.enabled = data.enabled
  requestData.attachmentPassword = getAvailableAttachmentPassword(data)
  const requestedColumns = []
  defaultSelectedColumns.value.forEach((c, i) =>
    requestedColumns.push({ propKey: c, orderNumber: i + 1 })
  )
  requestData.columns = requestedColumns
  const qualification = transformSearchCriteriasForServer(Constants.TASK, searchCriterias.value)
  requestData.qualification = props.defaultQualifications || qualification
  return downloadApi(Constants.TASK, requestData, sortedColumn)
}

const handleSearchChange = (search, refreshList) => {
  if (search.systemName && search.systemName.indexOf('archive') >= 0) {
    emit('viewChange', 'list')
  }
  // No selectPageSearch here: persist-search already stores a picked search, and the selector
  // also emits on every remount, where re-selecting would wipe the search bar's chips.
  refreshList()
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

const handleBulkUpdateErrors = (failed) => {
  bulkUpdateErrors.value = failed?.length ? failed : null
}
// Watchers
watch(
  () => formStore.forms[Constants.TASK],
  () => {
    prepareAvailableColumns()
    changeOrderedColumns()
  }
)

watch(userPreferences, () => {
  changeOrderedColumns()
})
</script>
