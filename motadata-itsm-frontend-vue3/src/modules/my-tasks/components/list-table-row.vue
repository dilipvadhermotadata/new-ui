<template>
  <tr
    :key="item.id"
    :data-index="index"
    :class="{
      'active-item': selectedItemIds.indexOf(item.id) >= 0 || (activeItem || {}).id === item.id,
    }"
    @click="onRowClick(item)"
  >
    <td v-if="selectable" class="checkbox" style="z-index: 0">
      <MCheckbox
        :checked="selectedItemIds.indexOf(item.id) >= 0"
        @click.stop="(e) => e"
        @change="toggleSelectItem(item)"
      />
    </td>
    <td
      v-for="(column, columnIndex) in columns"
      :key="column.key"
      class="text-ellipsis"
      :class="column.class"
      :align="column.align"
      :style="columnWidths[columnIndex] ? { width: `${columnWidths[columnIndex]}px` } : {}"
    >
      <template v-if="column.key === 'subject'">
        <div class="flex flex-1 items-center gap-2">
          <!-- ID opens the detail page; the subject below still opens the drawer. -->
          <FlotoLink
            class="resource-name-pill shrink-0 mr-1"
            :to="taskViewRoute(item.id)"
            @click.stop
          >
            {{ item.name }}
          </FlotoLink>
          <ResourceListTitle
            v-if="disabled"
            :user-id="item.owner"
            :subject="item.subject"
            view="list"
          />
          <FlotoTaskDrawer
            v-else
            :default-task="item"
            :details-disabled="isFormRuleQualifiedForEditOnLoad"
            :is-resource-archived="item.referenceArchived || !item.reference"
            @remove="remove(item)"
            @update="update"
          >
            <template v-slot:trigger="{ open }">
              <a @click="open">
                <ResourceListTitle
                  :user-id="item.owner"
                  :subject="item.subject"
                  :external-link="false"
                />
              </a>
            </template>
          </FlotoTaskDrawer>
        </div>
      </template>
      <template v-else-if="column.key === 'reference'">
        <template v-if="item.parentId && item.reference">
          <a
            v-if="!isReferenceLinkDisabled(item) && referenceHref(item)"
            target="_blank"
            :href="referenceHref(item)"
          >
            {{ referenceLabel(item) }}
          </a>
          <!-- Disabled parent (archived / in-stage) renders plain text, never an <a>, so the
               table's row-hover underline affordance can't make a non-navigable reference look
               clickable. Same fallback for any module we can't build a link for. -->
          <span v-else>{{ referenceLabel(item) }}</span>
        </template>
        <template v-else> --- </template>
      </template>
      <template v-else-if="column.key === 'taskTypeId'">
        <FlotoTaskTypePicker
          :model-value="item.taskTypeId"
          :disabled="
            disabled ? disabled : isProjectMilestoneTask(item) || isFormRuleQualifiedForEditOnLoad
          "
          @update:model-value="update({ id: item.id, taskTypeId: $event })"
        />
      </template>
      <template v-else-if="column.key === 'technicianId'">
        <FlotoTechnicianPicker
          :active-technicians="activeTechniciansContext.activeTechnicians"
          :model-value="item.technicianId"
          :group-id="item.groupId"
          :disabled="
            disabled
              ? disabled
              : isFormRuleQualifiedForEditOnLoad || !canAssignTask(item.moduleName)
          "
          @update:model-value="
            update({
              id: item.id,
              technicianId: $event,
            })
          "
        />
      </template>
      <template v-else-if="column.key === 'statusId'">
        <FlotoStatusPicker
          :model-value="item.statusId"
          :module-name="Constants.TASK"
          :disabled="
            disabled
              ? disabled
              : isDisabledUserToReopenClosedTasks(item) || !canUpdateTaskStatus(item.moduleName)
          "
          :allowed-status="isProjectMilestoneTask(item) ? ['open', 'closed'] : []"
          @update:model-value="update({ id: item.id, statusId: $event })"
        />
      </template>
      <template v-else-if="column.key === 'priorityId'">
        <FlotoPriorityPicker
          :model-value="item.priorityId"
          :disabled="
            disabled
              ? disabled
              : isFormRuleQualifiedForEditOnLoad || !canUpdateTaskPriority(item.moduleName)
          "
          @update:model-value="update({ id: item.id, priorityId: $event })"
        />
      </template>
      <template v-else-if="column.key === 'due_by'">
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
          compact-view
          :calculated-diff="getOverdueDiffFn(item)"
          :module-name="Constants.TASK"
          :status-id="item.statusId"
        />
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'startTime'">
        <span v-if="item.startTime">
          {{ datetime(item.startTime, undefined, false) }}
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'endTime'">
        <span v-if="item.endTime">
          {{ datetime(item.endTime, undefined, false) }}
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'createdById'">
        <FlotoUserDrawer :user-id="item.owner" :disabled="isPortalLogin" />
      </template>
      <template v-else-if="column.key === 'groupId'">
        <component
          :is="
            hasProjectRequesterLicense && [Constants.PROJECT].indexOf(item.moduleName) >= 0
              ? 'FlotoUserGroupPicker'
              : 'FlotoTechnicianGroupPicker'
          "
          :model-value="item.groupId"
          placeholder="---"
          :as-input="false"
          :disabled="disabled ? disabled : isFormRuleQualifiedForEditOnLoad"
          @update:model-value="update({ id: item.id, groupId: $event })"
        />
      </template>
      <template v-else-if="/^\d+$/.test(column.key)">
        <ListTableCustomFieldValue :module-name="moduleName" :column="column" :item="item" />
      </template>
      <template v-else> Column Slot Missing! </template>
    </td>
    <slot v-if="hasActions" name="actions" :item="item" :disabled="disabled" />
  </tr>
</template>

<script setup>
import { computed, inject } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthComputed, useAuthMethods } from '@state/auth/helpers'
import { useLicenseComputed, useLicenseMethods } from '@state/license/helpers'
import { useLocationComputed, useLocationMethods } from '@state/location/helpers'
import { usePreferenceComputed, usePreferenceMethods } from '@state/preference/helpers'
import { useModulesStore } from '@/state/modulesStore'
import { useTaskPermissions } from '@composables/useTaskPermission'
import datetime from '@filters/datetime'
import ResourceListTitle from '@components/resource/resource-list-title.vue'
import ListTableCustomFieldValue from '@components/table/list-table-custom-field-value.vue'
import { getDetailLinkForModule } from '@/utils/get-module-detail-link'
import Constants from '@constants'
import { useI18n } from '@composables/useI18n'

defineOptions({ name: 'TableListRow' })

// Props
const props = defineProps({
  index: { type: Number, required: true },
  columnWidths: { type: Array, required: true },
  moduleName: { type: String, required: true },
  item: { type: Object, required: true },
  selectedItemIds: { type: Array, required: true },
  activeItem: { type: Object, default: undefined },
  onRowClick: { type: Function, required: true },
  toggleSelectItem: { type: Function, required: true },
  update: { type: Function, required: true },
  remove: { type: Function, required: true },
  disabled: { type: Boolean, default: false },
  hasActions: { type: Boolean, default: true },
  selectable: { type: Boolean, default: false },
  view: { type: String, default: 'list' },
  columns: { type: Array, required: true },
  isFormRuleQualifiedForEditOnLoad: { type: Boolean, default: false },
  canTaskView: { type: Boolean, default: true },
  isProjectMilestoneTask: {
    type: Function,
    default() {
      return (e) => e
    },
  },
  isDisabledUserToReopenClosedTasks: {
    type: Function,
    default() {
      return (e) => e
    },
  },
  getOverdueDiffFn: {
    type: Function,
    default() {
      return (e) => e
    },
  },
  getItemStatus: {
    type: Function,
    default() {
      return (e) => e
    },
  },
})

// Composables
const { t, tc } = useI18n()
const router = useRouter()
const modulesStore = useModulesStore()

// Store composables
const { isPortalLogin } = useAuthComputed()

const taskViewRoute = (id) =>
  modulesStore.getModuleRoute(
    isPortalLogin.value ? 'support-portal' : 'my-tasks',
    isPortalLogin.value ? 'view-task' : 'view',
    { params: { id } }
  )
const { hasProjectRequesterLicense, availableModules } = useLicenseComputed()
const { locations } = useLocationComputed()
const { myAllowedModules } = usePreferenceComputed()

// Inject
const activeTechniciansContext = inject('activeTechniciansContext', {})
// Computed properties
const locationList = computed(() => locations.value || [])

// Task permission composable (migrated from taskPermissionsMixin)
const { canAssignTask, canUpdateTaskStatus, canUpdateTaskPriority } = useTaskPermissions()

// Additional computed properties
const locationName = computed(() => {
  if (props.item.location) {
    const location = locationList.value.find((v) => v.id === props.item.location)
    return location ? location.name : '---'
  }
  return '---'
})

// A parent in Stage (Hardware Asset / CI) archives the task and makes it view-only (ACT_011),
// so its reference is non-navigable, same as an archived parent or a disabled list.
const isReferenceLinkDisabled = (row) => {
  return props.disabled === true || row.referenceArchived === true || row.referenceInStage === true
}

const referenceLabel = (row) =>
  row.referenceArchived ? `${row.reference} (${tc('archived')})` : row.reference

// Resolves the parent-record URL for a task's reference. Tickets/projects keep their existing
// routes; asset sub-types and CMDB reuse the shared getDetailLinkForModule util (same one the
// task drawer uses). Returns undefined for any module we can't link.
const referenceHref = (row) => {
  let route
  if (
    [Constants.REQUEST, Constants.PROBLEM, Constants.CHANGE, Constants.RELEASE].indexOf(
      row.moduleName
    ) >= 0
  ) {
    route = modulesStore.getModuleRoute('ticket', 'view', {
      params: { id: row.parentId, ticketType: row.moduleName },
    })
  } else if (row.moduleName === Constants.PROJECT) {
    route = modulesStore.getModuleRoute(
      isPortalLogin.value ? 'support-portal' : 'project',
      isPortalLogin.value ? 'view-project' : 'view',
      { params: { id: row.parentId } }
    )
  } else if (
    [
      Constants.ASSET_HARDWARE,
      Constants.ASSET_NON_IT,
      Constants.ASSET_CONSUMABLE,
      Constants.CMDB,
    ].indexOf(row.moduleName) >= 0
  ) {
    route = getDetailLinkForModule(row.moduleName, row.parentId, modulesStore).link
  }
  return route ? router.resolve(route).href : undefined
}
</script>

<style lang="less" scoped>
tr {
  padding-left: 0.5rem;
  padding-right: 0.5rem;

  &.active-item {
    background-color: var(--user-selected-list-row);
  }

  td {
    .subject-title {
      margin-bottom: 0;
      color: var(--primary);
    }

    a.icon {
      font-size: var(--text-lg) !important;
      color: var(--neutral-regular);
      margin-left: 0.25rem;
      margin-right: 0.25rem;

      &:hover {
        color: var(--primary);
      }
    }
  }
}
</style>
