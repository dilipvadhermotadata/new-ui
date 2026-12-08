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
        v-if="column.key === 'subject'"
        :name="item.name"
        :subject="item.subject"
        external-link
        :link="getRequestRoute(item)"
      />
      <template v-else-if="column.key === 'sourceId'">
        <FlotoSourcePicker placeholder="---" :model-value="item.sourceId" disabled />
      </template>
      <template v-else-if="column.key === 'createdBy'">
        <FlotoUserDrawer placeholder="---" :user-id="item.createdBy" disabled />
      </template>
      <template v-else-if="column.key === 'requesterId'">
        <FlotoUserDrawer placeholder="---" :user-id="item.requesterId" disabled />
      </template>
      <template v-else-if="column.key === 'rating'">
        <RequestRatingView v-if="item.rating > 0" class="mx-1" :model-value="item.rating" />
      </template>
      <template v-else-if="column.key === 'lastResolvedTime'">
        {{ item.lastResolvedTime ? datetime(item.lastResolvedTime) : '' }}
      </template>
      <template v-else-if="column.key === 'lastClosedTime'">
        {{ item.lastClosedTime ? datetime(item.lastClosedTime) : '' }}
      </template>
      <template v-else-if="column.key === 'dueBy'">
        <template v-if="item.dueBy < 0">
          {{ datetime(item.oldDueBy) }}
        </template>
        <template v-else-if="item.dueBy">
          {{ datetime(item.dueBy) }}
        </template>
        <template v-else> --- </template>
      </template>
      <template v-else-if="column.key === 'approvalStatus'">
        <span v-if="item.approvalStatus">{{ tc(item.approvalStatus) }}</span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'digitalSignatureApprovalStatus'">
        <span v-if="item.digitalSignatureApprovalStatus">{{
          tc(item.digitalSignatureApprovalStatus)
        }}</span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'statusId'">
        <FlotoStatusPicker
          :module-name="Constants.REQUEST"
          placeholder="---"
          :model-value="item.statusId"
          disabled
        />
      </template>
      <template v-else-if="column.key === 'priorityId'">
        <FlotoPriorityPicker :model-value="item.priorityId" disabled />
      </template>
      <template v-else-if="column.key === 'categoryId'">
        <FlotoCategoryPicker
          :model-value="item.categoryId"
          :module-name="moduleName"
          placeholder="---"
          :as-input="false"
          disabled
        />
      </template>
      <template v-else-if="column.key === 'departmentId'">
        <FlotoDepartmentPicker
          input-classes="material-input-no-border"
          :model-value="item.departmentId"
          :module-name="moduleName"
          disabled
        />
      </template>
      <template v-else-if="column.key === 'locationId'">
        <FlotoLocationPicker
          :model-value="item.locationId"
          :module-name="moduleName"
          placeholder="---"
          :as-input="false"
          disabled
        />
      </template>
      <template v-else-if="column.key === 'groupId'">
        <FlotoTechnicianGroupPicker :model-value="item.groupId" disabled />
      </template>
      <template v-else-if="column.key === 'createdAt'">
        {{ datetime(item.createdAt) }}
      </template>
      <template v-else-if="column.key === 'urgencyId'">
        <FlotoUrgencyPicker :model-value="item.urgencyId" disabled />
      </template>
      <template v-else-if="column.key === 'technicianId'">
        <FlotoTechnicianPicker show-load-indicator :model-value="item.technicianId" disabled />
      </template>
      <template v-else-if="column.key === 'impactId'">
        <FlotoImpactPicker :model-value="item.impactId" disabled />
      </template>
      <template v-else-if="/^\d+$/.test(column.key)">
        <ListTableCustomFieldValue :module-name="moduleName" :column="column" :item="item" />
      </template>
      <template v-else> Column Slot Missing! </template>
      <!-- custom field slots -->
    </td>
  </tr>
</template>

<script setup>
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import ResourceListTitle from '@components/resource/resource-list-title.vue'
import ListTableCustomFieldValue from '@components/table/list-table-custom-field-value.vue'
import RequestRatingView from '@modules/ticket/components/request-rating-view.vue'
import Constants from '@constants'
import { useModulesStore } from '@state/modulesStore'
import datetime from '@/filters/datetime'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'RequestTableListRow',
  inheritAttrs: false,
})

// Composables
const router = useRouter()
const modulesStore = useModulesStore()
const { t, tc } = useI18n()

// Props
const props = defineProps({
  index: { type: Number, required: true },
  columnWidths: { type: Array, required: true },
  moduleName: { type: String, required: true },
  item: { type: Object, required: true },
  selectedItemIds: { type: Array, required: true },
  activeItem: { type: Object, default: undefined },
  onRowClick: { type: Function, required: true },
  update: { type: Function, required: true },
  view: { type: String, default: 'list' },
  columns: { type: Array, required: true },
  toggleSelectItem: { type: Function, required: true },
})

// Methods
const getRequestRoute = (item) => {
  return modulesStore.getModuleRoute('support-portal', 'view-request', {
    params: { id: item.id },
  })
}
</script>
