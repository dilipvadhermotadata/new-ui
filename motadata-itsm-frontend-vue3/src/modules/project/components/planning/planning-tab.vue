<template>
  <div class="flex flex-1 flex-col">
    <!-- Planning is edited in place here; the Edit Planning page stays for the routes that link to it.
         Pinned under the tab bar like the Conversation filter strip; the tab body's top inset moves
         into its padding so the gap under the tabs is painted, not see-through, once it sticks. -->
    <div
      class="planning-toolbar sticky top-[var(--dv2-tabbar-h,0px)] z-[11] mt-[calc(-1*var(--dv2-tab-body-inset,0px))] bg-[var(--page-background-color)] pt-[var(--dv2-tab-body-inset,0px)] pb-3"
    >
      <div class="flex flex-wrap items-center gap-2">
        <!-- Fixed to the toggle's 32px: an odd row height centres the 1px borders on half-pixels,
             which blur once the toolbar is stuck. -->
        <div
          v-if="showProjectWindow"
          id="planning-project-window"
          class="flex h-8 items-center gap-2 rounded border border-[var(--detail-border)] px-2.5"
        >
          <span class="detail-label whitespace-nowrap">{{ t('project_window') }}</span>
          <!-- Wrapped: FlotoDatePicker drops attrs, so the borderless skin goes on a parent. -->
          <span
            class="planning-window-date material-input-no-border min-w-0 shrink-0"
            :style="windowFieldStyle(resource.startDate)"
          >
            <FlotoDatePicker
              id="start-date-picker"
              :model-value="windowDraft.startDate ?? resource.startDate"
              :disabled="!canEditField('startDate')"
              :allow-clear="false"
              :max-date="resource.endDate"
              @update:model-value="updateWindow({ startDate: $event })"
            />
          </span>
          <MIcon name="arrow-right" size="xs" class="detail-text-muted" />
          <span
            class="planning-window-date material-input-no-border min-w-0 shrink-0"
            :style="windowFieldStyle(resource.endDate)"
          >
            <FlotoDatePicker
              id="end-date-picker"
              :model-value="windowDraft.endDate ?? resource.endDate"
              :disabled="!canEditField('endDate')"
              :allow-clear="false"
              :min-date="resource.startDate"
              @update:model-value="updateWindow({ endDate: $event })"
            />
          </span>
        </div>

        <div class="ms-auto flex items-center gap-2">
          <template v-if="canManagePlanning">
            <MTooltip>
              <template #trigger>
                <MButton
                  id="planning-refresh-btn"
                  shape="circle"
                  variant="neutral-lighter"
                  :shadow="false"
                  :aria-label="t('refresh')"
                  @click="refresh"
                >
                  <MIcon name="sync" size="md" />
                </MButton>
              </template>
              {{ t('refresh') }}
            </MTooltip>
            <MTooltip v-if="!isPortalLogin">
              <template #trigger>
                <FlotoLink :to="importRoute">
                  <MButton
                    id="planning-import-btn"
                    shape="circle"
                    variant="neutral-lighter"
                    :shadow="false"
                    :aria-label="t('import_planning')"
                  >
                    <MIcon name="file-import" size="md" />
                  </MButton>
                </FlotoLink>
              </template>
              {{ t('import_planning') }}
            </MTooltip>
            <ExportDrawer
              v-if="hasTasks"
              :module-name="Constants.TASK"
              :default-selected-columns="PLANNING_EXPORT_COLUMNS"
              :create-fn="handleExportSubmit"
            >
              <template #trigger="{ open }">
                <MTooltip>
                  <template #trigger>
                    <MButton
                      id="planning-export-btn"
                      shape="circle"
                      variant="neutral-lighter"
                      :shadow="false"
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
          </template>
          <ViewModeToggle
            v-model="currentView"
            class="planning-view-toggle"
            :options="viewOptions"
          />
          <MDropdown
            v-if="canAddItems"
            :options="addOptions"
            placement="bottomRight"
            @change="handleAdd"
          >
            <template #trigger>
              <!-- `*:mx-0!` drops buttons.less's 8px margins between Ant's icon and text spans. -->
              <MButton
                id="planning-add-btn"
                variant="primary"
                class="flex! items-center! gap-1.5 px-3! *:mx-0!"
              >
                <MIcon name="plus" size="sm" />
                {{ t('add') }}
                <MIcon name="chevron-down" size="sm" />
              </MButton>
            </template>
            <template #menu-item="{ item, selectItem }">
              <a :id="`planning-add-${item.key}`" class="block" @click="selectItem(item)">
                <span class="detail-value block">{{ item.text }}</span>
                <span class="detail-label block">{{ item.hint }}</span>
              </a>
            </template>
          </MDropdown>
        </div>
      </div>

      <PlanningTaskSearch v-if="canManagePlanning" class="mt-3" @change="qualification = $event" />
    </div>

    <!-- v-show, not v-if: Add drives the list's create flows from either view. -->
    <div v-show="currentView === 'list'" class="flex min-h-full w-full flex-1 flex-col">
      <ProjectTaskContainer
        ref="listRef"
        :disabled="!canManagePlanning"
        :show-toolbar="false"
        return-to-view
        :resource-id="resourceId"
        :resource="resource"
        :qualification="qualification"
        @task-exist="handleTaskExist"
        @changed="emit('refresh')"
      />
    </div>
    <div v-if="currentView === 'gantt'" class="flex min-h-full w-full flex-1 flex-col">
      <GanttView
        :key="ganttKey"
        :resource-id="resourceId"
        :resource="resource"
        :qualification="qualification"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import Moment from 'moment'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'
import { useOrganizationComputed } from '@/state/organization'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useLicenseComputed } from '@/state/license/helpers'
import { useFormComputed, useFormMethods } from '@/state/form/helpers'
import { useModulesStore } from '@/state/modulesStore'
import { useTaskPermissions } from '@/composables/useTaskPermission'
import { getFieldByRequesterAccess } from '@/modules/support-portal/helpers/field-access'
import Constants from '@/constants'
import ExportDrawer from '@/components/export/export-drawer.vue'
import ViewModeToggle from '@/components/view-mode-toggle.vue'
import ProjectTaskContainer from '../project-task/project-task-container.vue'
import GanttView from './gantt-view.vue'
import PlanningTaskSearch from './planning-task-search.vue'
import { PLANNING_EXPORT_COLUMNS, exportPlanningTasks } from './planning-export'
import { useKeptPlanningSearch } from './task-filter-qualification'

defineOptions({ name: 'PlanningTab' })

// No payload: the host would re-render the tab for a keyed refresh, dropping this list's state.
const emit = defineEmits(['refresh'])

const props = defineProps({
  resourceId: { type: [String, Number], required: true },
  resource: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  // The detail page's inline-edit writer; the project window saves through it.
  updateApi: { type: Function, default: undefined },
})

const { t, tc } = useI18n()
const { isPortalLogin, user } = useAuthComputed()
const { organization } = useOrganizationComputed()
const { myAllowedModules, attachmentPassword } = usePreferenceComputed()
const { hasProjectRequesterLicense } = useLicenseComputed()
const { projectFields } = useFormComputed()
const { getPortalFields, getPortalEditableFields } = useFormMethods()
const { canCreateTask } = useTaskPermissions()
const modulesStore = useModulesStore()

const currentView = ref('list')
const viewOptions = computed(() => [
  { value: 'list', icon: 'list', label: t('list_view') },
  { value: 'gantt', icon: 'chart-bar-big', label: t('gantt_view') },
])

// Single source of truth for both panes. Starts from the search kept for this project (its own
// page-store key, not the `task` one My Tasks reads), so the panes fetch once, already filtered.
const qualification = ref(useKeptPlanningSearch().qualification)

const listRef = ref(null)
const hasTasks = ref(false)
const ganttKey = ref(0)
const windowDraft = ref({})

const canManagePlanning = computed(() => {
  return (
    (hasProjectRequesterLicense.value ||
      myAllowedModules.value.indexOf('project.task.view') >= 0) &&
    props.resource.projectStatus !== 'cancelled' &&
    props.resource.projectStatus !== 'closed'
  )
})

const canAddItems = computed(() => canManagePlanning.value && canCreateTask(Constants.PROJECT))

const addOptions = computed(() => [
  { key: 'task', text: tc('task'), hint: t('plan_add_task_hint') },
  { key: 'summary_task', text: tc('summary_task'), hint: t('plan_add_summary_task_hint') },
  { key: 'milestone', text: tc('milestone'), hint: t('plan_add_milestone_hint') },
])

const handleAdd = (option) => listRef.value?.handleCreate(option.key)

const refresh = () => {
  listRef.value?.refresh()
}

// Fires after every list fetch (including refresh()'s), so it is the only place the Gantt remounts.
const handleTaskExist = (exists) => {
  hasTasks.value = exists
  if (currentView.value === 'gantt') ganttKey.value += 1
}

// Same visible/editable split the Edit Planning page applies to the two dates.
const fieldKeys = (fields) => (fields || []).map((f) => f.paramName || f.id)
const visibleFields = computed(() =>
  isPortalLogin.value
    ? fieldKeys(getFieldByRequesterAccess(getPortalFields(Constants.PROJECT), user.value))
    : fieldKeys(projectFields({ exclude: [] }))
)
const editableFields = computed(() =>
  isPortalLogin.value
    ? fieldKeys(
        getFieldByRequesterAccess(
          getPortalEditableFields(Constants.PROJECT, { exclude: [] }),
          user.value
        )
      )
    : fieldKeys(projectFields({ exclude: [] }))
)

const showProjectWindow = computed(
  () =>
    canManagePlanning.value && ['startDate', 'endDate'].some((f) => visibleFields.value.includes(f))
)

// Sized to the picker's own text (date + time format, not the longer dateTimeFormat the
// datetime filter uses), so no gap is left before the arrow or the box edge.
const windowFormat = computed(() => {
  const pick = (field, fallback) => user.value?.[field] || organization.value?.[field] || fallback
  return `${pick('dateFormat', 'YYYY-MM-DD')} ${pick('timeFormat', 'HH:mm:ss')}`
})
const windowFieldStyle = (value) => ({
  width: `calc(${Math.max(Moment(value).format(windowFormat.value).length, 8)}ch + 30px)`,
})

const canEditField = (field) => Boolean(props.updateApi) && editableFields.value.includes(field)

// Tasks can re-plan around the new window, so reload them once the project saves.
const updateWindow = (change) => {
  const key = Object.keys(change)[0]
  if (!change[key] || change[key] === props.resource[key]) return
  windowDraft.value = { ...windowDraft.value, [key]: change[key] }
  // The writer already toasts a failed save; dropping the draft snaps the picker back to the saved date.
  Promise.resolve(props.updateApi(change))
    .then(refresh)
    .catch(() => {})
    .finally(() => {
      const { [key]: _drop, ...rest } = windowDraft.value
      windowDraft.value = rest
    })
}

const importRoute = computed(() =>
  modulesStore.getModuleRoute('import-csv-batch', '', {
    params: { moduleName: Constants.TASK },
    query: { importFileType: 'csv', id: props.resourceId },
  })
)

const handleExportSubmit = (data) =>
  exportPlanningTasks(data, {
    projectId: props.resourceId,
    isPortal: isPortalLogin.value,
    attachmentPassword: attachmentPassword.value,
  })
</script>

<style lang="less" scoped>
.planning-window-date {
  :deep(.mx-input-wrapper .mx-input) {
    background: transparent;
  }
}

// Narrower than the shared toggle's 36px segments to match the icon buttons beside it;
// the extra classes outrank the toggle's own rule.
.planning-view-toggle.view-mode-toggle.@{ant-prefix}-radio-group:deep(
    .@{ant-prefix}-radio-button-wrapper
  ) {
  width: 30px;
}
</style>
