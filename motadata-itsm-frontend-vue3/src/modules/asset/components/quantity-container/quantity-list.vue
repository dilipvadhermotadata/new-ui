<template>
  <div class="flex flex-1 min-h-0">
    <FlotoCrudContainer
      ref="listRef"
      as-table
      prepend-new-item
      :disabled="disabled"
      :fetch-fn="getQuntities"
      :delete-fn="deleteQuantity"
      :create-fn="addQuantity"
      :update-fn="updateQuantity"
      :columns="tableColumns"
      :scrollable="false"
      :show-no-data="true"
      :selectable="!disabled"
    >
      <!-- The quantity/allocation tab renders these controls in its own toolbar
           and drives the create form through the exposed `create`. -->
      <template v-slot:add-controls="{ create }">
        <MRow v-if="!hideControls" class="mb-4" :gutter="0">
          <MCol :size="12" class="m-align-button">
            <span class="!mx-1">
              {{ t('available_quantity') }}:
              {{ resource.availableQuantity }}
            </span>
            <AllocationDrawer
              v-if="!disabled"
              :resource="resource"
              :disabled="disabled"
              class="mx-1"
              @refresh="emit('refresh', $event)"
            />
            <MTooltip v-if="!disabled">
              <template v-slot:trigger>
                <MButton
                  variant="primary"
                  shape="circle"
                  :shadow="false"
                  :aria-label="t('add_quantity')"
                  @click="create"
                >
                  <MIcon name="plus" size="md" />
                </MButton>
              </template>
              {{ t('add_quantity') }}
            </MTooltip>
          </MCol>
        </MRow>
      </template>
      <template #no-data>
        <DetailEmptyState
          icon="consumable-asset"
          :title="t('no_quantity_details_yet')"
          :subtitle="t('no_quantity_details_yet_subtitle')"
        />
      </template>
      <template v-slot:form-header="{ item }">
        {{ t(item.id ? 'edit_quantity' : 'add_quantity') }}
      </template>
      <template v-slot:form-items="{ item: productType }">
        <QuantityForm :form-data="productType" />
      </template>
      <template v-slot:form-actions="{ submit, cancel, item, processing }">
        <MButton id="update-add-btn" :loading="processing" @click="submit">
          {{ t(item.id ? 'update' : 'add') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="cancel">
          {{ t('cancel') }}
        </MButton>
      </template>
      <template v-if="!disabled" v-slot:bulk-actions="slotData">
        <BulkActions v-bind="slotData" :bulk-delete-fn="bulkDelete" @refresh="emit('refresh')" />
      </template>
      <template v-slot:quantity="{ item, edit }">
        <td class="resource-link">
          <FlotoAnchorLink @click="edit">
            {{ item.quantity }}
          </FlotoAnchorLink>
        </td>
      </template>
      <template v-slot:purchaseCost="{ item }">
        <td class="text-ellipsis">
          <span v-if="item.purchaseCost">
            {{ formatCurrency(item.purchaseCost, item.currencyId, 'code') }}
          </span>
          <span v-else> --- </span>
        </td>
      </template>
      <template v-slot:purchaseDate="{ item }">
        <td class="text-ellipsis">
          {{ formatDateTime(item.purchaseDate) }}
        </td>
      </template>
      <template v-slot:expiryDate="{ item }">
        <td class="text-ellipsis">
          {{ formatDateTime(item.expiryDate, undefined, false) }}
        </td>
      </template>
      <template v-slot:vendorId="{ item }">
        <td class="text-ellipsis">
          {{ vendorName(item) }}
        </td>
      </template>
      <template v-slot:barCode="{ item }">
        <td class="text-ellipsis">
          {{ item.barCode || '---' }}
        </td>
      </template>
      <template v-slot:createdAt="{ item }">
        <td class="text-ellipsis">
          {{ formatDateTime(item.createdAt) }}
        </td>
      </template>
      <template v-slot:createdBy="{ item }">
        <td class="text-ellipsis">
          <FlotoTechnicianPicker :model-value="item.createdBy" disabled />
        </td>
      </template>
      <template v-slot:actions="{ item, remove, edit }">
        <td class="text-ellipsis">
          <span class="flex items-center">
            <MTooltip>
              <template v-slot:trigger>
                <FlotoAnchorLink v-if="!disabled" :aria-label="t('edit')" @click="edit">
                  <MIcon name="pencil" class="cursor-pointer text-primary" />
                </FlotoAnchorLink>
                <span v-else class="cursor-not-allowed opacity-50">
                  <MIcon name="pencil" class="text-primary" />
                </span>
              </template>
              {{ t('edit') }}
            </MTooltip>

            <FlotoDeleteBtn
              only-icon
              class="mx-2"
              :disabled="disabled"
              :class="{ invisible: !item.canDelete }"
              :message="t('confirm_delete_item', { item: tc('quantity') })"
              @confirm="remove"
            />
          </span>
        </td>
      </template>
    </FlotoCrudContainer>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import DetailEmptyState from '@/components/detail-empty-state/detail-empty-state.vue'
import { getVendorCatalogsApi } from '@/modules/asset-management/api/vendor-catalog-api'
import QuantityForm from './quantity-form.vue'
import BulkActions from './bulk-actions.vue'
import AllocationDrawer from '../allocation-container/allocation-drawer.vue'
import {
  getQuantitiesApi,
  bulkDeleteApi,
  updateQuantityApi,
  createQuantityApi,
} from '../../api/quantity-api'
import { useCurrencyFormatter } from '@/composables/useCurrencyFormatter'
import datetime from '@/filters/datetime'

defineOptions({
  name: 'QuantityList',
})

const props = defineProps({
  resourceId: { type: Number, required: true },
  resource: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  hideControls: { type: Boolean, default: false },
})

const emit = defineEmits(['refresh'])

const listRef = ref(null)

defineExpose({ create: () => listRef.value?.showCreateForm() })

const { t, tc } = useI18n()
const { formatCurrency } = useCurrencyFormatter()

// Reactive data
const searchTerm = ref('')
const vendorList = ref([])

// Format function
const formatDateTime = (value, format, includeTime = true) => datetime(value, format, includeTime)

// Computed
const tableColumns = computed(() => [
  { name: `${t('quantity')}`, key: 'quantity' },
  {
    name: `${t('purchase_cost')}`,
    key: 'purchaseCost',
  },
  {
    name: `${t('purchase_date')}`,
    key: 'purchaseDate',
  },
  {
    name: `${t('expiry_date')}`,
    key: 'expiryDate',
  },
  {
    name: `${tc('vendor')}`,
    key: 'vendorId',
  },
  {
    name: `${tc('barcode')}`,
    key: 'barCode',
  },
  {
    name: `${tc('created_time')}`,
    key: 'createdAt',
  },
  {
    name: `${tc('created_by')}`,
    key: 'createdBy',
  },
  {
    name: `${tc('action', 2)}`,
    key: 'actions',
    width: '120px',
  },
])

// Methods
const getQuntities = (limit, offset) => {
  const id = Number(props.resourceId)
  if (!id) return Promise.resolve({ items: [], total: 0 })
  return getQuantitiesApi(id, limit, offset).then((response) => {
    const vendorIds = response.items.map((i) => i.vendorId)
    if (vendorIds.length) {
      getVendors(vendorIds)
    }
    return response
  })
}

const deleteQuantity = ({ id }) => {
  return bulkDeleteApi(props.resourceId, [id]).then((data) => {
    emit('refresh', ['consumable_property'])
    return data
  })
}

const bulkDelete = (ids) => {
  return bulkDeleteApi(props.resourceId, ids).then((data) => {
    emit('refresh', ['consumable_property'])
    return data
  })
}

const updateQuantity = (data) => {
  return updateQuantityApi(props.resourceId, data).then((data) => {
    emit('refresh', ['consumable_property'])
    return data
  })
}

const addQuantity = (data) => {
  const requestData = { ...data }
  return createQuantityApi(props.resourceId, requestData).then((data) => {
    emit('refresh', ['consumable_property'])
    return data
  })
}

const getVendors = (ids) => {
  getVendorCatalogsApi({ ids }).then((data) => {
    vendorList.value = data.items
  })
}

const vendorName = (item) => {
  if (item.vendorId) {
    const vendor = vendorList.value.find((v) => v.id === item.vendorId)
    return vendor ? `${vendor.name}: ${vendor.displayName}` : '---'
  }
  return '---'
}
</script>
