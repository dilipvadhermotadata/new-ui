<template>
  <FlotoCrudContainer
    as-table
    prepend-new-item
    :fetch-fn="getPurchaseItem"
    :delete-fn="deleteProductVendor"
    :update-fn="updateProductVendor"
    :columns="tableColumns"
    :selectable="selectable"
    form-width="50%"
    @selection-change="emit('selection-change', $event)"
  >
    <template v-if="searchable" v-slot:add-controls="{ refreshList }">
      <MRow class="mb-4" :gutter="0">
        <MCol :size="6">
          <MInput
            v-model="searchTerm"
            class="search-box"
            :placeholder="t('search')"
            @update:modelValue="refreshList"
          >
            <template v-slot:prefix>
              <MIcon name="search" />
            </template>
          </MInput>
        </MCol>
        <MCol :size="6" class="m-align-button">
          <slot name="list-actions" />
        </MCol>
      </MRow>
    </template>
    <template v-slot:form> </template>
    <template v-slot:productTypeName="{ item }">
      <td class="text-ellipsis">
        {{ item.productTypeName }}
      </td>
    </template>
    <template v-slot:price="{ item }">
      <td v-if="item.price">
        {{ formatCurrency(item.price, item.currencyId) }}
      </td>
    </template>
    <template v-slot:manufacturerDisplayName="{ item }">
      <td class="text-ellipsis">
        {{ item.manufacturerDisplayName || '---' }}
      </td>
    </template>
    <template v-slot:warranty_period="{ item }">
      <td class="text-ellipsis">
        {{ t('count_years_count1_months', { count: item.year, count1: item.month }) }}
      </td>
    </template>
    <template v-if="hasActions" v-slot:actions="{ item, remove }">
      <td class="text-ellipsis">
        <FlotoDeleteBtn
          only-icon
          :class="{ invisible: !item.canDelete }"
          :message="t('confirm_delete_item', { item: tc(type) })"
          @confirm="remove"
        />
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed } from 'vue'
import {
  getLinkedProductsFromVendorIdApi,
  deleteProductVendorApi,
  updateProductVendorApi,
} from '@/modules/asset-management/api/product-vendor-api'
import { useCurrencyFormatter } from '@/composables/useCurrencyFormatter'
import { useI18n } from '@/composables/useI18n'

const { formatCurrency } = useCurrencyFormatter()
const { tc, t } = useI18n()

// Define props
const props = defineProps({
  vendorId: { type: Number, required: true },
  currencyId: { type: Number, required: true },
  searchable: { type: Boolean, default: false },
  selectable: { type: Boolean, default: false },
  hasActions: { type: Boolean, default: false },
  excludeItemsById: {
    type: Array,
    default: () => [],
  },
  type: { type: String, default: '' },
})

// Define emits
const emit = defineEmits(['selection-change'])

// Reactive state
const searchTerm = ref('')

// Table columns
const tableColumns = computed(() => [
  { name: `${t('id')}`, key: 'productName' },
  { name: `${t('name')}`, key: 'productDisplayName' },
  { name: `${t('product_type')}`, key: 'productTypeName' },
  { name: `${t('manufacturer')}`, key: 'manufacturerDisplayName' },
  { name: `${t('price')}`, key: 'price' },
  { name: `${t('tax_rate')} (%)`, key: 'taxRate' },
  { name: `${t('warranty_period')}`, key: 'warranty_period' },
  ...(props.hasActions ? [{ name: `${t('action', 2)}`, key: 'actions', width: '120px' }] : []),
])

// Methods
const getPurchaseItem = (limit, offset) => {
  return getLinkedProductsFromVendorIdApi(
    props.vendorId,
    props.currencyId,
    {
      displayName: searchTerm.value,
      excludeItemsByProductId: props.excludeItemsById,
    },
    limit,
    offset
  )
}

const deleteProductVendor = ({ id }) => {
  return deleteProductVendorApi(id, props.type)
}

const updateProductVendor = (data) => {
  return updateProductVendorApi(data, props.type)
}
</script>
