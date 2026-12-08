<template>
  <tr
    :key="item.id"
    :data-index="index"
    :class="{
      'active-item': selectedItemIds.indexOf(item.id) >= 0 || (activeItem || {}).id === item.id,
    }"
    @click="onRowClick(item)"
  >
    <template v-for="(column, columnIndex) in columns" :key="column.key">
      <td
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
            item.archived === false
              ? getModuleRoute('software-license', 'view', { params: { id: item.id } })
              : undefined
          "
        />

        <template v-else-if="column.key === 'displayName'">
          {{ item.displayName }}
        </template>

        <template v-else-if="column.key === 'productId'">
          {{ productName }}
        </template>

        <template v-else-if="column.key === 'licenceTypeId'">
          <SoftwareLicenseTypePicker :model-value="item.licenceTypeId" disabled />
        </template>

        <template v-else-if="column.key === 'locationId'">
          <FlotoLocationPicker
            :model-value="item.locationId"
            placeholder="---"
            :as-input="false"
            disabled
          />
        </template>

        <template v-else-if="column.key === 'departmentId'">
          <FlotoDepartmentPicker
            :model-value="item.departmentId"
            placeholder="---"
            :as-input="false"
            disabled
          />
        </template>

        <template v-else-if="column.key === 'vendorId'">
          <VendorPicker :model-value="item.vendorId" placeholder="---" text-only disabled />
        </template>

        <template v-else-if="column.key === 'companyId'">
          <CompanyPicker
            :model-value="item.companyId"
            placeholder="---"
            :as-input="false"
            disabled
          />
        </template>

        <template v-else-if="column.key === 'expiryDate'">
          <span v-if="item.expiryDate">{{ datetime(item.expiryDate, undefined, false) }}</span>
          <span v-else>---</span>
        </template>

        <template v-else-if="column.key === 'purchaseCount'">
          {{ item.purchaseCount === 0 ? 0 : item.purchaseCount || '---' }}
        </template>
        <template v-else-if="column.key === 'allocationCount'">
          {{ item.allocationCount === 0 ? 0 : item.allocationCount || '---' }}
        </template>
        <template v-else-if="column.key === 'totalInstallation'">
          {{ item.totalInstallation === 0 ? 0 : item.totalInstallation || '---' }}
        </template>

        <template v-else-if="/^\d+$/.test(column.key)">
          <ListTableCustomFieldValue :module-name="moduleName" :column="column" :item="item" />
        </template>

        <template v-else> Column Slot Missing! </template>
      </td>
    </template>
    <!-- Always render actions cell as a trailing column when enabled -->
    <slot v-if="hasActions" name="actions" :item="item" :disabled="disabled" />
  </tr>
</template>

<script setup>
import { computed } from 'vue'
import SoftwareLicenseTypePicker from '@/components/data-picker/software-license-type-picker.vue'
import VendorPicker from '@/components/data-picker/vendor-picker.vue'
import CompanyPicker from '@/components/data-picker/company-picker.vue'
import ResourceListTitle from '@/components/resource/resource-list-title.vue'
import ListTableCustomFieldValue from '@/components/table/list-table-custom-field-value.vue'
import datetime from '@/filters/datetime'
import { useModulesStore } from '@/state/modulesStore'

defineOptions({ name: 'TableListRow', inheritAttrs: false })

const { getModuleRoute } = useModulesStore()

const props = defineProps({
  index: { type: Number, required: true },
  columnWidths: { type: Array, required: true },
  moduleName: { type: String, required: true },
  selectedItemIds: { type: Array, required: true },
  activeItem: { type: Object, default: undefined },
  item: { type: Object, required: true },
  onRowClick: { type: Function, required: true },
  columns: { type: Array, required: true },
  productList: { type: Array, default: () => [] },
  view: { type: String, default: 'list' },
  disabled: { type: Boolean, default: false },
  hasActions: { type: Boolean, default: true },
  update: { type: Function, required: true },
})

const productName = computed(() => {
  if (props.item.productId) {
    const product = (props.productList || []).find((v) => v.id === props.item.productId)
    return product ? `${product.name} ${product.displayName}` : '---'
  }
  return '---'
})
</script>
