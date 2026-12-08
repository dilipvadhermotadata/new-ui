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
        external-link
        internal-link
        :link="
          item.archived === false
            ? getModuleRoute('contract', 'view', {
                params: { id: item.id },
              })
            : undefined
        "
      />
      <template v-else-if="column.key === 'displayName'">
        {{ item.displayName }}
      </template>
      <template v-else-if="column.key === 'contractTypeId'">
        <div class="flex">
          <ContractTypePicker
            :as-input="false"
            size="small"
            v-model="item.contractTypeId"
            :disabled="isContractCancelled"
            @change="update({ id: item.id, contractTypeId: $event })"
          />
        </div>
      </template>
      <template v-else-if="column.key === 'contractStatus'">
        <ContractStatusPicker
          :model-value="item.contractStatus"
          disabled
          @change="
            update({
              id: item.id,
              contractStatus: $event,
            })
          "
        />
      </template>
      <template v-else-if="column.key === 'departmentId'">
        <FlotoDepartmentPicker
          :model-value="item.departmentId"
          :disabled="isContractCancelled"
          class="contract-department-picker"
          as-input
          size="small"
          @change="update({ id: item.id, departmentId: $event })"
        />
      </template>
      <template v-else-if="column.key === 'contractNumber'">
        {{ item.contractNumber || '---' }}
      </template>
      <template v-else-if="column.key === 'activationStartTime'">
        <span v-if="item.activationStartTime">
          {{ datetime(item.activationStartTime, undefined, false) }}
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'activationEndTime'">
        <span v-if="item.activationEndTime">
          {{ datetime(item.activationEndTime, undefined, false) }}
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'renewalDate'">
        <span v-if="item.renewalDate">
          {{ datetime(item.renewalDate, undefined, false) }}
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'technicianId'">
        <FlotoTechnicianPicker
          :active-technicians="activeTechniciansContext.activeTechnicians"
          :model-value="item.technicianId"
          :disabled="isContractCancelled"
          @update:modelValue="update({ id: item.id, technicianId: $event })"
        />
      </template>
      <template v-else-if="column.key === 'maintainceCost'">
        <span v-if="item.maintainceCost" class="flex">
          {{ formatCurrency(item.maintainceCost, item.currencyId, 'code') }}
        </span>
        <span v-else> --- </span>
      </template>
      <template v-else-if="column.key === 'vendorId'">
        {{ vendorName }}
      </template>
      <template v-else-if="column.key === 'tags'">
        <span v-if="(item.tags || []).length" :title="item.tags.join(', ')">
          {{ item.tags.join(', ') }}
        </span>
        <span v-else>---</span>
      </template>

      <template v-else-if="/^\d+$/.test(column.key)">
        <ListTableCustomFieldValue :module-name="moduleName" :column="column" :item="item" />
      </template>
      <template v-else-if="column.key === 'createdById'">
        <FlotoUserDrawer :user-id="item.createdBy" />
      </template>
      <template v-else-if="column.key === 'updatedTime'">
        {{ datetime(item.updatedAt) }}
      </template>
      <template v-else-if="column.key === 'updatedById'">
        <FlotoUserDrawer :user="item.lastUpdatedByData" />
      </template>
      <template v-else-if="column.key === 'digitalSignatureApprovalStatus'">
        <span v-if="item.digitalSignatureApprovalStatus">{{
          tc(item.digitalSignatureApprovalStatus)
        }}</span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'lastDigitalSignatureApprovedDate'">
        <span v-if="item.lastDigitalSignatureApprovedDate">{{
          datetime(item.lastDigitalSignatureApprovedDate)
        }}</span>
        <span v-else>---</span>
      </template>
      <template v-else> Column Slot Missing! </template>
      <!-- custom field slots -->
    </td>
  </tr>
</template>

<script setup>
import { computed, inject } from 'vue'
import ContractTypePicker from '@/components/data-picker/contract-type-picker.vue'
import ContractStatusPicker from '@/components/data-picker/contract-status-picker.vue'
import ResourceListTitle from '@/components/resource/resource-list-title.vue'
import ListTableCustomFieldValue from '@/components/table/list-table-custom-field-value.vue'
import { useCurrencyFormatter } from '@/composables/useCurrencyFormatter'
import datetime from '@/filters/datetime'
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@/state/modulesStore'

const { tc } = useI18n()

defineOptions({
  name: 'TableListRow',
  inheritAttrs: false,
})

const { getModuleRoute } = useModulesStore()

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
  view: { type: String, default: 'list' },
  columns: { type: Array, required: true },
  vendorList: {
    type: Array,
    default() {
      return []
    },
  },
})

const activeTechniciansContext = inject('activeTechniciansContext', {
  activeTechnicians: [],
})

const { formatCurrency } = useCurrencyFormatter()

const isContractCancelled = computed(() => {
  return props.item.archived || props.item.contractStatus === 'cancelled'
})

const vendorName = computed(() => {
  if (props.item.vendorId) {
    const vendor = (props.vendorList || []).find((v) => v.id === props.item.vendorId)
    return vendor ? `${vendor.name}: ${vendor.displayName}` : '---'
  }
  return '---'
})
</script>
