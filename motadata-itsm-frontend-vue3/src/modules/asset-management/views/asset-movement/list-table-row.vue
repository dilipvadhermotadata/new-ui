<template>
  <tr
    :key="item.id"
    :data-index="index"
    :class="{
      'active-cursor': index === currentCursorPosition,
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
        external-link
        internal-link
        :link="
          modulesStore.getModuleRoute('asset-management', 'movement-view', {
            params: { id: item.id },
          })
        "
      />
      <template v-else-if="column.key === 'status'">
        <FlotoStatusPicker
          :model-value="item.statusId"
          :module-name="Constants.ASSET_MOVEMENT"
          disabled
          placeholder="---"
          @update:model-value="update({ id: item.id, statusId: $event || null })"
        />
      </template>
      <template v-else-if="column.key === 'approvalStatus'">
        <FlotoApprovalStatusPicker
          :model-value="item.approvalStatus"
          disabled
          placeholder="---"
          @update:model-value="update({ id: item.id, approvalStatus: $event || null })"
        />
      </template>
      <template v-else-if="column.key === 'movementType'">
        <AssetMovementTypePicker
          :model-value="item.movementType"
          disabled
          placeholder="---"
          @update:model-value="update({ id: item.id, movementType: $event || null })"
        />
      </template>
      <template v-else-if="column.key === 'requesterId'">
        <MTooltip>
          <template #trigger>
            {{ getRequesterName(item.requesterId) }}
          </template>
          {{ getRequesterName(item.requesterId) }}
        </MTooltip>
      </template>
      <template v-else-if="column.key === 'fromLocation'">
        <span v-if="item.fromLocation">
          {{ getLocationName(item.fromLocation) }}
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'toLocation'">
        <span v-if="item.toLocation">
          {{ getLocationName(item.toLocation) }}
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'movementDate'">
        {{ item.movementDate === 0 ? '---' : datetime(item.movementDate) }}
      </template>
      <template v-else-if="column.key === 'expectedDate'">
        {{ item.expectedDate === 0 ? '---' : datetime(item.expectedDate) }}
      </template>
      <template v-else-if="column.key === 'vendorId'">
        <VendorPicker
          disabled
          :model-value="item.vendorId"
          placeholder="---"
          :as-input="false"
          @update:model-value="update({ id: item.id, vendorId: $event || null })"
        />
      </template>
      <template v-else-if="column.key === 'assetType'">
        {{
          item.assetType
            ? (assetTypeOptions.find((o) => o.key === item.assetType) || {}).text
            : '---'
        }}
      </template>
      <template v-else-if="column.key === 'createdTime'">
        <div class="page-secondary-text-color text-ellipsis">
          {{ item.createdTime === 0 ? '---' : datetime(item.createdTime) }}
        </div>
      </template>
      <template v-else-if="column.key === 'updatedTime'">
        {{ item.updatedTime === 0 ? '---' : datetime(item.updatedTime) }}
      </template>
      <template v-else-if="column.key === 'closedDate'">
        {{ item.closedDate === 0 ? '---' : datetime(item.closedDate) }}
      </template>
      <template v-else-if="column.key === 'createdById'">
        <FlotoUserDrawer :user-id="item.createdById" />
      </template>
      <!-- Custom field display -->
      <template v-else-if="/^\d+$/.test(column.key)">
        <ListTableCustomFieldValue
          :module-name="Constants.ASSET_MOVEMENT"
          :column="column"
          :item="item.fieldValueDetails || {}"
        />
      </template>
      <template v-else> Column Slot Missing! </template>
    </td>
  </tr>
</template>

<script setup>
import ResourceListTitle from '@/components/resource/resource-list-title.vue'
import * as OPTIONS from '@/modules/asset-management/helpers/option-map'
import AssetMovementTypePicker from '@/components/data-picker/asset-movement-type-picker.vue'
import VendorPicker from '@/components/data-picker/vendor-picker.vue'
import ListTableCustomFieldValue from '@/components/table/list-table-custom-field-value.vue'
import datetime from '@/filters/datetime'
import Constants from '@/constants'
import { useModulesStore } from '@/state/modulesStore'

defineOptions({
  name: 'TableListRow',
  inheritAttrs: false,
})

const props = defineProps({
  index: { type: Number, required: true },
  columnWidths: { type: Array, required: true },
  moduleName: { type: String, required: true },
  item: { type: Object, required: true },
  currentCursorPosition: { type: Number, required: true },
  selectedItemIds: { type: Array, required: true },
  activeItem: { type: Object, default: undefined },
  onRowClick: { type: Function, required: true },
  toggleSelectItem: { type: Function, required: true },
  update: { type: Function, required: true },
  view: { type: String, default: 'list' },
  columns: { type: Array, required: true },
  locationMap: { type: Object, default: () => ({}) },
  requesterMap: { type: Object, default: () => ({}) },
  selectable: { type: Boolean, default: true },
})

// Store
const modulesStore = useModulesStore()

// Static data
const assetTypeOptions = OPTIONS.assetTypeOptions()

// Methods
const getLocationName = (locationId) => {
  return props.locationMap[locationId] || '---'
}

const getRequesterName = (requesterId) => {
  if (!requesterId) return '---'

  const requester = props.requesterMap[requesterId]
  if (!requester) return '---'

  // Handle backward compatibility - if requester is a string
  if (typeof requester === 'string') {
    return requester
  }

  // Handle object format
  const name = requester.name || ''
  const contact = requester.email || requester.userLogOnName

  if (name && contact) {
    return `${name} (${contact})`
  }

  return name || contact || '---'
}
</script>
