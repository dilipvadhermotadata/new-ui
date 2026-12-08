<template>
  <tr
    :key="item.id"
    :data-index="index"
    :class="{
      'active-item': selectedItemIds.indexOf(item.id) >= 0 || (activeItem || {}).id === item.id,
    }"
    @click="onRowClick(item)"
  >
    <td class="checkbox" style="z-index: 0">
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
      <ResourceListTitle
        v-if="column.key === 'name'"
        :name="item.name"
        :subject="item.displayName"
        external-link
        internal-link
        :link="
          item.archived === false
            ? getModuleRoute(
                isPortalLogin ? 'support-portal' : 'project',
                isPortalLogin ? 'view-project' : 'view',
                {
                  params: { id: item.id },
                }
              )
            : undefined
        "
      />
      <template v-else-if="column.key === 'displayName'">
        {{ item.displayName }}
      </template>
      <template v-else-if="column.key === 'projectStatus'">
        <ProjectStatusPicker
          :model-value="item.projectStatus"
          :module-name="moduleName"
          disabled
          @update:model-value="
            update({
              id: item.id,
              projectStatus: $event,
            })
          "
        />
      </template>
      <template v-else-if="column.key === 'priorityId'">
        <FlotoPriorityPicker
          :disabled="isProjectDisabled"
          :model-value="item.priorityId"
          @update:model-value="update({ id: item.id, priorityId: $event })"
        />
      </template>
      <template v-else-if="column.key === 'technicianId'">
        <component
          :is="hasProjectRequesterLicense ? 'FlotoRequesterPicker' : 'FlotoTechnicianPicker'"
          max-width="100%"
          keep-unassigned
          :active-technicians="activeTechniciansContext.activeTechnicians"
          :disabled="isProjectDisabled"
          :model-value="item.technicianId"
          :group-id="item.groupId"
          @update:model-value="update({ id: item.id, technicianId: $event })"
        />
      </template>
      <template v-else-if="column.key === 'startDate'">
        {{ item.startDate === 0 ? '---' : datetime(item.startDate) }}
      </template>
      <template v-else-if="column.key === 'endDate'">
        {{ item.endDate === 0 ? '---' : datetime(item.endDate) }}
      </template>
      <template v-else-if="column.key === 'dueBy'">
        <FlotoDueDatePicker
          v-if="item.endDate"
          :model-value="item.endDate"
          :show-icon="false"
          disabled
          compact-view
          :module-name="moduleName"
          :status-id="item.statusId"
        />
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'completedTask'">
        {{ item.completedTask }}
      </template>
      <template v-else-if="column.key === 'completedMilestone'">
        {{ item.completedMilestone }}
      </template>
      <template v-else-if="column.key === 'completedProject'">
        {{ item.completedProject }}
      </template>
      <template v-else-if="column.key === 'projectTypeId'">
        <FlotoProjectTypePicker
          :disabled="isProjectDisabled"
          placeholder="---"
          :model-value="item.projectTypeId"
          :additional-options="additionalOptions"
          @update:model-value="update({ id: item.id, projectTypeId: $event })"
        />
      </template>
      <template v-else-if="column.key === 'riskTypeId'">
        <ProjectRiskTypePicker
          :disabled="isProjectDisabled"
          placeholder="---"
          :model-value="item.riskTypeId"
          @update:model-value="update({ id: item.id, riskTypeId: $event })"
        />
      </template>
      <template v-else-if="column.key === 'projectSource'">
        <ProjectSourcePicker
          disabled
          placeholder="---"
          :model-value="item.projectSource"
          text-only
          as-input
          @update:model-value="update({ id: item.id, projectSource: $event })"
        />
      </template>
      <template v-else-if="column.key === 'locationId'">
        <FlotoLocationPicker
          :disabled="isProjectDisabled"
          :model-value="item.locationId"
          placeholder="---"
          :as-input="false"
          @update:model-value="update({ id: item.id, locationId: $event })"
        />
      </template>
      <template v-else-if="column.key === 'companyId'">
        <CompanyPicker
          :model-value="item.companyId"
          :disabled="isProjectDisabled"
          placeholder="---"
          @update:model-value="update({ id: item.id, companyId: $event })"
        />
      </template>
      <template v-else-if="column.key === 'tags'">
        <span v-if="(item.tags || []).length" :title="item.tags.join(', ')">
          {{ item.tags.join(', ') }}
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'createdTime'">
        <div class="page-secondary-text-color text-ellipsis">
          {{ item.createdAt === 0 ? '---' : datetime(item.createdAt) }}
        </div>
      </template>
      <template v-else-if="column.key === 'planningStartDate'">
        {{ item.planningStartDate === 0 ? '---' : datetime(item.planningStartDate) }}
      </template>
      <template v-else-if="column.key === 'implementationStartDate'">
        {{ item.implementationStartDate === 0 ? '---' : datetime(item.implementationStartDate) }}
      </template>
      <template v-else-if="column.key === 'closeDate'">
        {{ item.closedTime === 0 ? '---' : datetime(item.closedTime) }}
      </template>
      <template v-else-if="column.key === 'updatedTime'">
        {{ item.updatedTime === 0 ? '---' : datetime(item.updatedTime) }}
      </template>
      <template v-else-if="column.key === 'createdById'">
        <FlotoUserDrawer :user-id="item.createdBy" :disabled="isPortalLogin" />
      </template>
      <template v-else-if="column.key === 'updatedById'">
        <FlotoUserDrawer :user="item.lastUpdatedByData" :disabled="isPortalLogin" />
      </template>
      <template v-else-if="/^\d+$/.test(column.key)">
        <ListTableCustomFieldValue :module-name="moduleName" :column="column" :item="item" />
      </template>
      <ListTableCustomFieldValue
        v-else-if="column.customField"
        :module-name="moduleName"
        :item="item"
        :column="column"
      />
      <template v-else>
        {{ item[column.key] }}
      </template>
    </td>
  </tr>
</template>

<script setup>
/**
 * Project List Table Row Component
 * Handles inline editing and display of project data
 */
import { computed, inject } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'
import { useLicenseComputed } from '@/state/license/helpers'
import { useModulesStore } from '@/state/modulesStore'
import CompanyPicker from '@components/data-picker/company-picker.vue'
import ProjectRiskTypePicker from '@components/data-picker/project-risk-type-picker.vue'
import ProjectSourcePicker from '@components/data-picker/project-source-picker.vue'
import ProjectStatusPicker from '@components/data-picker/project-status-picker.vue'
import ResourceListTitle from '@components/resource/resource-list-title.vue'
import ListTableCustomFieldValue from '@components/table/list-table-custom-field-value.vue'
import datetime from '@/filters/datetime'

defineOptions({
  name: 'ProjectListTableRow',
})

const props = defineProps({
  item: { type: Object, required: true },
  index: { type: Number, required: true },
  columns: { type: Array, required: true },
  columnWidths: { type: Array, default: () => [] },
  selectedItemIds: { type: Array, required: true },
  activeItem: { type: Object, default: null },
  toggleSelectItem: { type: Function, required: true },
  onRowClick: { type: Function, required: true },
  moduleName: { type: String, required: true },
  update: { type: Function, required: true },
  view: { type: String, default: 'list' },
})

const { t, tc } = useI18n()
const { isPortalLogin } = useAuthComputed()
const { hasProjectRequesterLicense } = useLicenseComputed()
const modulesStore = useModulesStore()

const activeTechniciansContext = inject('activeTechniciansContext', { activeTechnicians: [] })

const isProjectDisabled = computed(() => {
  return (
    props.item.archived ||
    props.item.projectStatus === 'closed' ||
    props.item.projectStatus === 'cancelled'
  )
})

const additionalOptions = computed(() => [
  {
    key: 0,
    id: 0,
    value: 0,
    label: tc('none'),
    text: tc('none'),
    archived: false,
  },
])

const getModuleRoute = (moduleName, routeName, options = {}) => {
  return modulesStore.getModuleRoute(moduleName, routeName, options)
}
</script>
