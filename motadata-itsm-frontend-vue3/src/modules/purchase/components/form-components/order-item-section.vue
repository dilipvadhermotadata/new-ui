<template>
  <MRow :gutter="0">
    <MCol :size="12">
      <MRow v-if="!disabled" :gutter="0">
        <MCol class="mx-2 flex">
          <h5 class="text-neutral-light">
            {{ tc('order_item', 2) }}
          </h5>
          <PurchaseItemDrawer
            v-if="(value.itemList || []).length < allowedMaxItem"
            class="flex-1 mx-3"
            :vendor-id="vendorId"
            :currency-id="value.currencyId"
            :default-selected="value.itemList"
            :allowed-max-item="allowedMaxItem"
            @selection-change="handleSectionChange"
          />
        </MCol>
      </MRow>
      <!-- <MDivider class="mt-0 mb-2" /> -->
      <table
        v-if="purchaseItems.length > 0"
        :style="{ borderCollapse: 'separate' }"
        class="item-list-table w-full order-item-table"
      >
        <thead>
          <tr>
            <td
              v-for="column in tableColumns"
              :key="column.name"
              :width="column.width ? column.width : undefined"
              :style="column.style ? column.style : undefined"
            >
              <span v-if="column.name === 'Price'" class="flex">
                {{ column.name }}
                (<CurrencyPicker
                  v-model="value.currencyId"
                  text-only
                  disabled
                  style="white-space: nowrap"
                />)
              </span>
              <span v-else>{{ column.name }}</span>
            </td>
          </tr>
        </thead>
        <MultipleFormItem v-model="purchaseItems" as-table :can-add="false">
          <template #default="{ item, remove, add, isLastItem, isFirstItem, update, index }">
            <PurchaseItemRow
              :key="item.guid"
              :item="item"
              :item-index="index"
              :remove="remove"
              :update="update"
              :disabled="disabled"
              :hidden-columns="hiddenColumns"
              :can-editeceived-quantity="canEditeceivedQuantity"
              :currency-id="value.currencyId"
            />
          </template>
          <template v-if="!hideTotal && purchaseItems.length > 0" #additional-rows>
            <tr>
              <td :colspan="totalAmountColspan" class="border-none">
                <div class="flex justify-end items-center">
                  <div class="flex mr-2 title">
                    {{ `${tc('sub_total')}` }}
                    (<CurrencyPicker
                      v-model="value.currencyId"
                      text-only
                      disabled
                      :mandatory="false"
                      style="white-space: nowrap"
                    />)
                  </div>
                  <FlotoFormItem
                    v-if="!disabled"
                    v-model="value.subTotal"
                    style="width: 350px"
                    disabled
                    type="number"
                    :precision="2"
                    class="mb-0"
                    :validation-label="tc('sub_total')"
                    :placeholder="tc('sub_total')"
                  />
                  <div
                    v-else
                    :title="formatCurrency(value.subTotal, value.currencyId)"
                    class="disabled-amount font-semibold"
                  >
                    {{ formatCurrency(value.subTotal, value.currencyId) }}
                  </div>
                </div>
              </td>
              <td v-if="!disabled" class="border-none"></td>
            </tr>
            <tr>
              <td :colspan="totalAmountColspan" class="border-none">
                <div class="flex justify-end items-center">
                  <small class="mr-2"> - {{ tc('discount') }} (%) </small>
                  <template v-if="!disabled">
                    <FlotoFormItem
                      v-model:value="discount"
                      style="width: 100px"
                      type="number"
                      :min="0"
                      :max="100"
                      :precision="2"
                      class="mb-0"
                      :validation-label="tc('discount')"
                      :placeholder="tc('discount')"
                    />
                    <FlotoFormItem
                      v-model="value.discountAmount"
                      style="width: 250px"
                      disabled
                      type="number"
                      :min="0"
                      :precision="2"
                      class="mb-0"
                      :validation-label="tc('discount')"
                      :placeholder="tc('discount')"
                    />
                  </template>
                  <div
                    v-else
                    :title="`(${(value.discount || 0).toFixed(2)}%) ${formatCurrency(
                      value.discountAmount || 0,
                      value.currencyId
                    )}`"
                    class="disabled-amount"
                  >
                    ({{ (value.discount || 0).toFixed(2) }}%)
                    {{ formatCurrency(value.discountAmount || 0, value.currencyId) }}
                  </div>
                </div>
              </td>
              <td v-if="!disabled" class="border-none"></td>
            </tr>
            <tr>
              <td :colspan="totalAmountColspan" class="border-none">
                <div class="flex justify-end items-center">
                  <div class="mr-2 title flex">
                    {{ tc('total_net') }} (
                    <CurrencyPicker
                      v-model="value.currencyId"
                      text-only
                      disabled
                      :mandatory="false"
                      style="white-space: nowrap"
                    />
                    )
                  </div>
                  <FlotoFormItem
                    v-if="!disabled"
                    v-model="value.totalNet"
                    style="width: 350px"
                    disabled
                    type="number"
                    :min="0"
                    :precision="2"
                    class="mb-0"
                    :validation-label="tc('total_net')"
                    :placeholder="tc('total_net')"
                  />
                  <div
                    v-else
                    :title="formatCurrency(value.totalNet, value.currencyId)"
                    class="disabled-amount font-semibold"
                  >
                    {{ formatCurrency(value.totalNet, value.currencyId) }}
                  </div>
                </div>
              </td>
              <td v-if="!disabled" class="border-none"></td>
            </tr>
            <tr>
              <td :colspan="totalAmountColspan" class="border-none">
                <div class="flex justify-end items-center">
                  <small class="mr-2 flex">
                    + {{ t('shipping_charges') }} (
                    <CurrencyPicker
                      v-model="value.currencyId"
                      text-only
                      disabled
                      :mandatory="false"
                      style="white-space: nowrap"
                    />
                    )
                  </small>
                  <FlotoFormItem
                    v-if="!disabled"
                    v-model="shippingCost"
                    style="width: 350px"
                    type="number"
                    :min="0"
                    :max="100000"
                    :precision="2"
                    class="mb-0"
                    :validation-label="`${t('shipping_charges')}`"
                    :placeholder="`${t('shipping_charges')}`"
                  />
                  <div
                    v-else
                    :title="formatCurrency(value.shippingCost, value.currencyId)"
                    class="disabled-amount"
                  >
                    {{ formatCurrency(value.shippingCost, value.currencyId) }}
                  </div>
                </div>
              </td>
              <td v-if="!disabled" class="border-none"></td>
            </tr>
            <tr v-for="field in customFormFields" :key="field.id">
              <td :colspan="totalAmountColspan" class="border-none">
                <div class="flex justify-end items-center">
                  <small class="mr-2">
                    {{ field.attributes.operation === 'subtract' ? '-' : '+' }}
                    {{ field.title }} {{ field.percentageField ? '(%)' : '' }}
                  </small>
                  <template v-if="!disabled">
                    <FlotoFormItem
                      v-if="field.percentageField"
                      :value="customFieldValue[field.isSystemField ? field.paramName : field.id]"
                      :disabled="field.hidden"
                      style="width: 100px"
                      type="number"
                      :min="0"
                      :max="100"
                      :precision="2"
                      class="mb-0"
                      :validation-label="field.title"
                      :placeholder="field.title"
                      @update="
                        handleCustomFieldUpdate({
                          [field.isSystemField ? field.paramName : field.id]: $event,
                        })
                      "
                    />
                    <FlotoFormItem
                      :style="{
                        width: field.percentageField ? '250px' : '350px',
                      }"
                      :value="value[`${field.id}Amount`]"
                      :disabled="field.percentageField || field.hidden"
                      type="number"
                      :min="0"
                      :precision="2"
                      class="mb-0"
                      :validation-label="field.title"
                      :placeholder="field.title"
                      @update="
                        field.percentageField
                          ? undefined
                          : handleCustomFieldUpdate({
                              [field.isSystemField ? field.paramName : field.id]: $event,
                            })
                      "
                    />
                  </template>
                  <div
                    v-else
                    :title="
                      field.percentageField
                        ? `(${(
                            customFieldValue[field.isSystemField ? field.paramName : field.id] || 0
                          ).toFixed(2)}%) ${formatCurrency(
                            value[`${field.id}Amount`] || 0,
                            value.currencyId
                          )}`
                        : formatCurrency(value[`${field.id}Amount`] || 0, value.currencyId)
                    "
                    class="disabled-amount"
                  >
                    <template v-if="field.percentageField">
                      ({{
                        (
                          customFieldValue[field.isSystemField ? field.paramName : field.id] || 0
                        ).toFixed(2)
                      }}%)
                    </template>
                    {{ formatCurrency(value[`${field.id}Amount`] || 0, value.currencyId) }}
                  </div>
                </div>
              </td>
              <td v-if="!disabled" class="border-none"></td>
            </tr>
            <tr>
              <td :colspan="totalAmountColspan" class="border-none">
                <div class="flex justify-end items-center">
                  <div class="mr-2 title flex">
                    {{ t('total_cost') }} (
                    <CurrencyPicker
                      v-model="value.currencyId"
                      text-only
                      disabled
                      :mandatory="false"
                      style="white-space: nowrap"
                    />
                    )
                  </div>
                  <FlotoFormItem
                    v-if="!disabled"
                    v-model="value.totalCost"
                    style="width: 350px"
                    disabled
                    type="number"
                    :min="0"
                    :precision="2"
                    class="mb-0"
                    :validation-label="`${t('total_cost')}`"
                    :placeholder="`${t('total_cost')}`"
                  />
                  <div
                    v-else
                    :title="formatCurrency(value.totalCost, value.currencyId)"
                    class="disabled-amount font-semibold"
                  >
                    {{ formatCurrency(value.totalCost, value.currencyId) }}
                  </div>
                </div>
              </td>
              <td v-if="!disabled" class="border-none"></td>
            </tr>
          </template>
        </MultipleFormItem>
      </table>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import { storeToRefs } from 'pinia'
import { useI18n } from '@/composables/useI18n'
import { useOrganizationComputed } from '@/state/organization/helpers'
import CurrencyPicker from '@/components/data-picker/currency-picker.vue'
import MultipleFormItem from '@/components/multiple-form-item.vue'
import { generateId } from '@/utils/id'
import { flattenFields } from '@/data/form'
import PurchaseItemDrawer from './purchase-item-drawer.vue'
import PurchaseItemRow from './purchase-item-row.vue'
import * as HELPER from '../../helpers/utils'
import { useCurrencyFormatter } from '@/composables/useCurrencyFormatter'

defineOptions({
  name: 'OrderItemSection',
  inheritAttrs: false,
})

// Composables
const { t, tc } = useI18n()
const { enabledCurrency } = useOrganizationComputed()
const { formatCurrency } = useCurrencyFormatter()

// Props
const props = defineProps({
  modelValue: {
    type: Object,
    default: () => ({}),
  },
  vendorId: { type: Number, default: undefined },
  hideTotal: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  customFormFields: {
    type: Array,
    default: () => [],
  },
  hiddenColumns: {
    type: Array,
    default: () => ['receivedQuantity'],
  },
  canEditeceivedQuantity: { type: Boolean, default: false },
  allowedMaxItem: { type: Number, default: 20 },
})

// Emits
const emit = defineEmits(['update:modelValue', 'change'])

// Computed properties
const value = computed({
  get: () => props.modelValue,
  set: (val) => {
    emit('update:modelValue', val)
    emit('change', val)
  },
})

const tableColumns = computed(() => {
  return [
    {
      name: `${tc('sr_no')}`,
      width: '60px',
    },
    {
      name: `${t('product_name')}`,
    },
    ...(props.hiddenColumns.indexOf('partNumber') < 0
      ? [
          {
            name: `${tc('part_number')}`,
          },
        ]
      : []),
    ...(props.hiddenColumns.indexOf('price') < 0
      ? [
          {
            name: `${tc('price')}`,
          },
        ]
      : []),
    ...(props.hiddenColumns.indexOf('taxRate') < 0
      ? [
          {
            name: `${tc('tax_rate')} (%)`,
          },
        ]
      : []),
    {
      name: props.disabled ? `${t('ordered_quantity')}` : `${tc('quantity')}`,
    },
    ...(props.hiddenColumns.indexOf('remainingQuantity') < 0
      ? [{ name: `${t('remaining_quantity')}` }]
      : []),
    ...(props.hiddenColumns.indexOf('receivedQuantity') < 0
      ? [{ name: `${t('received_quantity')}` }]
      : []),
    ...(props.hiddenColumns.indexOf('assetTypeId') < 0 ? [{ name: `${t('asset_type')}` }] : []),
    ...(props.hiddenColumns.indexOf('amount') < 0
      ? [{ name: tc('amount'), style: 'text-align: right' }]
      : []),
    ...(!props.disabled ? [{ name: tc('action'), width: '60px' }] : []),
  ]
})

const totalAmountColspan = computed(() => {
  const columnsLength = tableColumns.value.length
  if (!props.disabled) {
    return columnsLength - 1
  }
  return columnsLength
})

const purchaseItems = computed({
  get: () => (value.value || {}).itemList || [],
  set: (itemList) => {
    const normalized = (itemList || []).map((i) => (i && i.guid ? i : { ...i, guid: generateId() }))
    value.value = { ...(value.value || {}), itemList: normalized }
  },
})

const purchase = computed({
  get: () => value.value || {},
  set: (val) => {
    value.value = val
  },
})
const discount = computed({
  get: () => (value.value || {}).discount,
  set: (discount) => {
    value.value = {
      ...(value.value || {}),
      discount,
    }
  },
})

const shippingCost = computed({
  get: () => (value.value || {}).shippingCost,
  set: (shippingCost) => {
    value.value = {
      ...(value.value || {}),
      shippingCost,
    }
  },
})

const customFieldValue = computed({
  get: () => (value.value || {}).fieldValueDetails,
  set: (fieldValueDetails) => {
    value.value = {
      ...(value.value || {}),
      fieldValueDetails,
    }
  },
})

// Methods
const handleSectionChange = (selected) => {
  const itemList = [...(purchaseItems.value || [])]
  selected.forEach((i) => {
    setTimeout(() => {
      itemList.push({
        guid: generateId(),
        productId: i.productId,
        itemName: i.productDisplayName,
        partNumber: i.partNumber,
        price: i.price || 0,
        taxRate: i.taxRate || 0,
        quantity: i.quantity || 1,
        totalAmount: HELPER.getTotalAmount(i.price || 0, i.quantity || 1, i.taxRate || 0),
      })
    })
  })
  setTimeout(() => {
    value.value = { ...(value.value || {}), itemList }
  })
}

const buildDefaultData = () => {
  const defaultData = {}
  flattenFields(props.customFormFields).forEach((f) => {
    if (f.defaultValue !== undefined) {
      defaultData[f.isSystemField ? f.paramName : f.id] = f.defaultValue
    }
  })
  nextTick(() => {
    value.value = {
      ...(value.value || {}),
      fieldValueDetails: {
        ...defaultData,
        ...(purchase.value.fieldValueDetails || {}),
      },
    }
  })
}

const handleCustomFieldUpdate = (val) => {
  customFieldValue.value = {
    ...customFieldValue.value,
    ...val,
  }
}

// Lifecycle
onMounted(() => {
  buildDefaultData()
  // Normalize existing list to ensure unique guid per row
  const existing = (value.value || {}).itemList || []
  if (existing.length) {
    const normalized = existing.map((i) => (i && i.guid ? i : { ...i, guid: generateId() }))
    value.value = { ...(value.value || {}), itemList: normalized }
  }
})
</script>

<style lang="less" scoped>
.order-item-table {
  & .disabled-amount {
    width: 250px;
    text-align: right;
  }

  thead {
    // font-size: 95%;
    tr {
      border-left-width: 1px;
      border-bottom-width: 0;
      border-right-width: 0;
      border-top-width: 0;
      border-style: solid;
      border-color: var(--neutral-lighter);

      td {
        padding-top: 0.5rem;
        padding-bottom: 0.5rem;
        padding-left: 0.5rem;
        padding-right: 0.5rem;
        border-bottom-width: 1px;
        border-left-width: 0;
        border-right-width: 0;
        border-top-width: 0;
        border-style: solid;
        border-color: var(--neutral-lighter);
        color: var(--neutral-dark);

        &::before {
          position: absolute;
          right: 0;
          bottom: 0;
          left: 0;
          display: block;
          width: 100%;
          height: 1px;
          content: unset;
          background-color: @neutral-lighter;
        }
      }
    }
  }

  tbody {
    // font-size: 90%;
    tr {
      td {
        padding-left: 0.5rem;
        padding-right: 0.5rem;
        padding-top: 0.25rem;
        padding-bottom: 0.25rem;
      }
    }
  }
}

td.header-column {
  font-weight: bold;
  background: @neutral-lightest !important;
}
.@{ant-prefix}-form-vertical .@{ant-prefix}-form-item {
  padding-bottom: 0;
  margin-bottom: 0;
}

.title {
  font-size: 95%;
  font-weight: bold;
  color: var(--neutral-dark);
}

.border-none {
  border: none !important;
}
</style>

<style lang="less">
.order-item-table {
  input.@{ant-prefix}-input-number-input {
    text-align: right;
  }
  .@{ant-prefix}-input-number-handler-wrap {
    display: none;
  }
}
</style>
