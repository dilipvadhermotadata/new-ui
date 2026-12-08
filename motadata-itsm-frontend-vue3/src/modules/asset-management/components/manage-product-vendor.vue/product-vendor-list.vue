<template>
  <FlotoCrudContainer
    as-table
    prepend-new-item
    :fetch-fn="getProductVendor"
    :delete-fn="deleteProductVendor"
    :create-fn="addProductVendor"
    :update-fn="updateProductVendor"
    :columns="tableColumns"
    :default-item="defaultItem"
    form-width="40%"
  >
    <template v-if="!disabled" v-slot:add-controls="{ create }">
      <MRow class="mb-4" :gutter="0">
        <MCol :size="12" class="text-right">
          <MButton variant="primary" @click="create">
            {{ t('link_type', { type: tc(type) }) }}
          </MButton>
        </MCol>
      </MRow>
    </template>
    <template v-slot:form-header="{ item }">
      {{ t(item.id ? 'edit_type' : 'link_type', { type: tc(type) }) }}
    </template>
    <template v-slot:form-items="{ item: vendorCatalog }">
      <ProductVendorForm :form-data="vendorCatalog" :type="type" />
    </template>
    <template v-slot:form-actions="{ submit, cancel, item, processing }">
      <MButton id="update-add-btn" :loading="processing" @click="submit">
        {{ t(item.id ? 'update' : 'add') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="cancel">
        {{ t('cancel') }}
      </MButton>
    </template>
    <template v-slot:productId="{ item, edit }">
      <td class="resource-link">
        <a :disabled="disabled" @click="edit">
          <ProductPicker disabled :model-value="item.productId" text-only placeholder="---" />
        </a>
      </td>
    </template>
    <template v-slot:vendorId="{ item, edit }">
      <td class="resource-link">
        <a :disabled="disabled" @click="edit">
          <VendorPicker disabled :model-value="item.vendorId" text-only placeholder="---" />
        </a>
      </td>
    </template>
    <template v-slot:price="{ item }">
      <td v-if="item.price">
        {{ formatCurrency(item.price, item.currencyId) }}
      </td>
    </template>
    <template v-slot:taxRate="{ item }">
      <td v-if="item.taxRate">
        {{ item.taxRate }}
      </td>
    </template>
    <template v-slot:maintenanceVendorId="{ item, edit }">
      <td class="resource-link">
        <a :disabled="disabled" @click="edit">
          <VendorPicker
            disabled
            :model-value="item.maintenanceVendorId"
            text-only
            placeholder="---"
          />
        </a>
      </td>
    </template>
    <template v-slot:email="{ item, edit }">
      <td class="resource-link">
        <FlotoAnchorLink :disabled="disabled" @click="edit"> {{ item.email }}</FlotoAnchorLink>
      </td>
    </template>
    <template v-slot:description="{ item }">
      <td class="text-ellipsis">
        {{ item.description }}
      </td>
    </template>
    <template v-slot:actions="{ item, remove, edit }">
      <td class="text-ellipsis">
        <MTooltip>
          <template v-slot:trigger>
            <MIcon
              :class="{ invisible: !item.canEdit }"
              name="pencil"
              class="cursor-pointer text-primary"
              @click="edit"
            />
          </template>
          {{ tc('edit') }}
        </MTooltip>
        <FlotoDeleteBtn
          only-icon
          class="mx-2"
          :class="{ invisible: !item.canDelete }"
          :message="t('confirm_delete_item', { item: tc(type) })"
          @confirm="remove"
        />
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { computed } from 'vue'
import VendorPicker from '@/components/data-picker/vendor-picker.vue'
import ProductPicker from '@/components/data-picker/product-picker.vue'
import ProductVendorForm from './product-vendor-form.vue'
import {
  getProductVendorsApi,
  deleteProductVendorApi,
  updateProductVendorApi,
  createProductVendorApi,
} from '../../api/product-vendor-api'
import { useCurrencyFormatter } from '@/composables/useCurrencyFormatter'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'ProductVendorList',
})

// Define props
const props = defineProps({
  type: { type: String, required: true },
  productId: { type: Number, default: undefined },
  vendorId: { type: Number, default: undefined },
  defaultItem: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
})

// Composables
const { formatCurrency } = useCurrencyFormatter()
const { t, tc } = useI18n()

// Computed properties
const tableColumns = computed(() => [
  { name: `${tc(props.type)}`, key: `${props.type}Id` },
  { name: `${t('price')}`, key: 'price' },
  { name: `${t('tax_rate')} (%)`, key: 'taxRate' },
  {
    name: `${tc('maintenance_vendor')}`,
    key: 'maintenanceVendorId',
  },
  {
    name: `${t('description')}`,
    key: 'description',
  },
  ...(props.disabled
    ? []
    : [
        {
          name: `${tc('action', 2)}`,
          key: 'actions',
          width: '120px',
        },
      ]),
])

// Methods
const getProductVendor = (limit, offset) => {
  return getProductVendorsApi(
    { productId: props.productId, vendorId: props.vendorId },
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

const addProductVendor = (data) => {
  const requestData = { ...data, enabled: true }
  return createProductVendorApi(requestData, props.type)
}
</script>
