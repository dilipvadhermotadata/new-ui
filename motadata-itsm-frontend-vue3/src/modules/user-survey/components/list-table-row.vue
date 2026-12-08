<template>
  <tr
    :key="item.id"
    :data-index="index"
    :class="{
      'active-item': selectedItemIds.indexOf(item.id) >= 0 || (activeItem || {}).id === item.id,
    }"
    @click="onRowClick(item)"
  >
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
        :external-link="!item.archived"
        :internal-link="!item.archived"
        :link="
          getModuleRoute('user-survey', 'view', {
            params: { id: item.id },
          })
        "
      />
      <template v-else-if="column.key === 'displayName'">
        {{ item.displayName }}
      </template>
      <template v-else-if="column.key === 'departmentId'">
        <FlotoDepartmentPicker
          disabled
          :model-value="item.departmentId"
          as-input
          text-only
          placeholder="---"
          size="small"
          @change="update({ id: item.id, departmentId: $event })"
        />
      </template>
      <template v-else-if="column.key === 'companyId'">
        <CompanyPicker
          :model-value="item.companyId"
          disabled
          placeholder="---"
          @change="update({ id: item.id, companyId: $event })"
        />
      </template>
      <template v-else-if="column.key === 'surveyStatus'">
        <SurveyStatusPicker
          :model-value="item.surveyStatus"
          disabled
          @change="update({ id: item.id, surveyStatus: $event })"
        />
      </template>
      <template v-else-if="column.key === 'surveyStartDate'">
        {{ datetime(item.surveyStartDate) }}
      </template>
      <template v-else-if="column.key === 'surveyEndDate'">
        <span v-if="item.surveyEndDate">{{ datetime(item.surveyEndDate) }}</span>
        <span v-else>{{ '---' }}</span>
      </template>
      <template v-else-if="column.key === 'locationId'">
        <FlotoLocationPicker
          :model-value="item.locationId"
          class="w-full"
          placeholder="---"
          size="small"
          disabled
          text-only
          @change="update({ id: item.id, locationId: $event })"
        />
      </template>
      <template v-else-if="column.key === 'serviceCatalogId'">
        <span v-if="item.serviceCatalogId">
          <ServiceCatalogPicker
            :model-value="item.serviceCatalogId"
            disabled
            text-only
            :placeholder="item.serviceCatalogId ? '' : '---'"
            @change="update({ id: item.id, serviceCatalogId: $event })"
          />
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'source'">
        <SurveySourcePicker
          :model-value="item.source"
          disabled
          @change="update({ id: item.id, source: $event })"
        />
      </template>
      <template v-else-if="column.key === 'scheduleId'">
        <ScheduleSurveyPicker
          :model-value="item.scheduleId"
          disabled
          :placeholder="item.scheduleId && !archivedScheduleId ? '' : '---'"
          @change="update({ id: item.id, scheduleId: $event })"
          @is-archived="archivedScheduleId = $event"
        />
      </template>
      <template v-else-if="column.key === 'lastClosedTime'">
        <div class="page-secondary-text-color text-ellipsis">
          {{ item.lastClosedTime === 0 ? '---' : datetime(item.lastClosedTime) }}
        </div>
      </template>
      <template v-else-if="column.key === 'updatedTime'">
        <div class="page-secondary-text-color text-ellipsis">
          {{ datetime(item.updatedAt) }}
        </div>
      </template>
      <template v-else-if="column.key === 'createdTime'">
        <div class="page-secondary-text-color text-ellipsis">
          {{ datetime(item.createdAt) }}
        </div>
      </template>
      <template v-else-if="column.key === 'owner'">
        <FlotoTechnicianPicker
          :active-technicians="activeTechniciansContext.activeTechnicians"
          :model-value="item.owner"
          disabled
          @change="update({ id: item.id, owner: $event })"
        />
      </template>
      <template v-else-if="column.key === 'tags'">
        <span v-if="(item.tags || []).length" :title="item.tags.join(', ')">
          {{ item.tags.join(', ') }}
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'createdById'">
        <FlotoUserDrawer :user-id="item.createdBy" />
      </template>
      <template v-else> Column Slot Missing! </template>
    </td>
  </tr>
</template>

<script setup>
import { ref, inject } from 'vue'
import { useModules } from '@/composables/useModules'
import ResourceListTitle from '@/components/resource/resource-list-title.vue'
import SurveyStatusPicker from '@/components/data-picker/survey-status-picker.vue'
import SurveySourcePicker from '@/components/data-picker/survey-source-picker.vue'
import ServiceCatalogPicker from '@/components/data-picker/service-catalog-picker.vue'
import ScheduleSurveyPicker from '@/components/data-picker/schedule-survey-picker.vue'
import CompanyPicker from '@/components/data-picker/company-picker.vue'
import datetime from '@/filters/datetime'

defineOptions({ name: 'TableListRow', inheritAttrs: false })

defineProps({
  index: { type: Number, required: true },
  columnWidths: { type: Array, required: true },
  moduleName: { type: String, required: true },
  item: { type: Object, required: true },
  selectedItemIds: { type: Array, required: true },
  activeItem: { type: Object, default: undefined },
  onRowClick: { type: Function, required: true },
  toggleSelectItem: { type: Function, required: true },
  update: { type: Function, required: true },
  view: { type: String, default: 'list' },
  columns: { type: Array, required: true },
})

const { getModuleRoute } = useModules()
const activeTechniciansContext = inject('activeTechniciansContext')

const archivedScheduleId = ref(false)
</script>
