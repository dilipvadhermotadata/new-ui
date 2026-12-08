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
        external-link
        internal-link
        :link="
          item.archived === false
            ? getModuleRoute('purchase', 'view', { params: { id: item.id } })
            : undefined
        "
      />
      <template v-else-if="column.key === 'displayName'">
        {{ item.displayName }}
      </template>
      <template v-else-if="column.key === 'statusId'">
        <FlotoStatusPicker
          :model-value="item.statusId"
          :module-name="moduleName"
          disabled
          @update:model-value="update({ id: item.id, statusId: $event })"
        />
      </template>
      <template v-else-if="column.key === 'orderNumber'">
        {{ item.orderNumber || '---' }}
      </template>
      <template v-else-if="column.key === 'technicianId'">
        <FlotoTechnicianPicker
          :active-technicians="activeTechniciansContext.activeTechnicians"
          :model-value="item.technicianId"
          :disabled="isPurchaseDisabled"
          @update:model-value="update({ id: item.id, technicianId: $event })"
        />
      </template>
      <template v-else-if="column.key === 'vendorId'">
        {{ vendorName }}
      </template>
      <template v-else-if="column.key === 'totalCost'">
        <span v-if="item.totalCost" class="flex">
          {{ formatCurrency(item.totalCost, item.currencyId, 'code') }}
        </span>
        <span v-else> --- </span>
      </template>
      <template v-else-if="column.key === 'createdAt'">
        {{ datetime(item.createdAt) }}
      </template>
      <template v-else-if="column.key === 'requiredByTime'">
        <span v-if="item.requiredByTime">{{
          datetime(item.requiredByTime, undefined, false)
        }}</span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'orderedDate'">
        <span v-if="item.orderedDate">{{ datetime(item.orderedDate, undefined, false) }}</span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'receivedDate'">
        <span v-if="item.receivedDate">{{ datetime(item.receivedDate) }}</span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'updatedAt'">
        {{ datetime(item.updatedAt) }}
      </template>
      <template v-else-if="column.key === 'purchaseCloseDate'">
        <span v-if="item.purchaseCloseDate">{{ datetime(item.purchaseCloseDate) }}</span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'requesterId'">
        <FlotoUserDrawer :user-id="item.requesterId" />
      </template>
      <template v-else-if="column.key === 'approvalStatus'">
        <FlotoApprovalStatusPicker
          class="w-full"
          placeholder="---"
          size="small"
          :model-value="item.approvalStatus"
          disabled
          @update:model-value="update({ id: item.id, approvalStatus: $event })"
        />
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
      <template v-else-if="column.key === 'costCenter'">
        <CostCenterPicker
          class="w-full"
          placeholder="---"
          size="small"
          :model-value="item.costCenter"
          :disabled="isPurchaseDisabled"
          @update:model-value="update({ id: item.id, costCenter: $event })"
        />
      </template>
      <template v-else-if="column.key === 'glCode'">
        <GlCodePicker
          class="w-full"
          placeholder="---"
          size="small"
          :model-value="item.glCode"
          :disabled="isPurchaseDisabled"
          @update:model-value="update({ id: item.id, glCode: $event })"
        />
      </template>
      <template v-else-if="column.key === 'shippingCost'">
        <span v-if="item.shippingCost" class="flex">
          {{ formatCurrency(item.shippingCost, item.currencyId, 'code') }}
        </span>
        <span v-else> --- </span>
      </template>
      <template v-else-if="column.key === 'totalInvoiceAmount'">
        <span v-if="item.totalInvoiceAmount" class="flex">
          {{ formatCurrency(item.totalInvoiceAmount, item.currencyId, 'code') }}
        </span>
        <span v-else> --- </span>
      </template>
      <template v-else-if="column.key === 'totalPaymentAmount'">
        <span v-if="item.totalPaymentAmount" class="flex">
          {{ formatCurrency(item.totalPaymentAmount, item.currencyId, 'code') }}
        </span>
        <span v-else> --- </span>
      </template>
      <template v-else-if="column.key === 'tags'">
        <span v-if="(item.tags || []).length" :title="(item.tags || []).join(', ')">
          {{ (item.tags || []).join(', ') }}
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'invoiceReceived'">
        {{ tc(item.invoiceReceived) }}
      </template>
      <template v-else-if="column.key === 'paymentStatus'">
        {{ tc(item.paymentStatus) }}
      </template>
      <template v-else-if="/^\d+$/.test(column.key)">
        <ListTableCustomFieldValue :module-name="moduleName" :column="column" :item="item" />
      </template>
      <template v-else-if="column.key === 'createdById'">
        <FlotoUserDrawer :user-id="item.createdBy" />
      </template>
      <template v-else-if="column.key === 'updatedById'">
        <FlotoUserDrawer :user="item.lastUpdatedByData" />
      </template>
      <template v-else> Column Slot Missing! </template>
    </td>
  </tr>
</template>

<script setup>
import { computed, inject } from 'vue'
import ResourceListTitle from '@/components/resource/resource-list-title.vue'
import ListTableCustomFieldValue from '@/components/table/list-table-custom-field-value.vue'
import CostCenterPicker from '@/components/data-picker/cost-center-picker.vue'
import GlCodePicker from '@/components/data-picker/gl-code-picker.vue'
import { useCurrencyFormatter } from '@/composables/useCurrencyFormatter'
import datetime from '@/filters/datetime'
import { getPurchaseStatusSystemName } from '../helpers/status'
import { useModulesStore } from '@/state/modulesStore'
import { useStatusMethods } from '@/state/status/helpers'
import { useI18n } from '@/composables/useI18n'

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

const { tc } = useI18n()
const { formatCurrency } = useCurrencyFormatter()
const { findStatusFromId } = useStatusMethods()

const statusName = getPurchaseStatusSystemName

const isPurchaseDisabled = computed(() => {
  return (
    props.item.archived ||
    purchaseStatus.value === statusName['closed'] ||
    purchaseStatus.value === statusName['cancelled']
  )
})

const vendorName = computed(() => {
  if (props.item.vendorId) {
    const vendor = (props.vendorList || []).find((v) => v.id === props.item.vendorId)
    return vendor ? `${vendor.name}: ${vendor.displayName}` : '---'
  }
  return '---'
})

const purchaseStatus = computed(() => {
  const status = findStatusFromId(props.moduleName, props.item.statusId) || {}
  return status.systemName || ''
})
</script>
