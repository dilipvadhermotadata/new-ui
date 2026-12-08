<template>
  <tr class="purchase-item-row">
    <td class="text-ellipsis purchase-item-row__index">{{ itemIndex + 1 }}.</td>
    <td class="text-ellipsis purchase-item-row__product">
      <!-- The detail tab's read-only rows lead with a product glyph, as the
           reference does; the editable form keeps the bare picker. -->
      <span v-if="disabled" class="flex min-w-0 items-center gap-2.5">
        <IconTile icon="package" icon-size="sm" color="var(--primary)" />
        <ProductPicker :disabled="true" :model-value="item.productId" text-only placeholder="---" />
      </span>
      <ProductPicker
        v-else
        :disabled="true"
        :model-value="item.productId"
        text-only
        placeholder="---"
      />
    </td>
    <td v-if="!hiddenColumns?.includes('partNumber')" class="text-ellipsis">
      <FlotoFormItem
        v-if="!disabled"
        :model-value="item.partNumber"
        class="mb-0"
        :validation-label="tc('part_number')"
        :placeholder="tc('part_number')"
        :vid="`partNumber_${item.guid || itemIndex}`"
        @update:model-value="(val) => update({ partNumber: val })"
      />
      <span v-else :title="item.partNumber || '---'">
        {{ item.partNumber || '---' }}
      </span>
    </td>
    <td v-if="!hiddenColumns?.includes('price')" class="text-ellipsis">
      <FlotoFormItem
        v-if="!disabled"
        :model-value="item.price"
        type="number"
        :precision="2"
        class="mb-0"
        :min="0"
        :validation-label="tc('price')"
        :placeholder="tc('price')"
        rules="min_value:1"
        :vid="`price_${item.guid || itemIndex}`"
        @update:model-value="(val) => update({ price: val })"
      />
      <span v-else :title="formatCurrency(item.price, currencyId)">
        {{ formatCurrency(item.price, currencyId) }}
      </span>
    </td>
    <td v-if="!hiddenColumns?.includes('taxRate')" class="text-ellipsis">
      <FlotoFormItem
        v-if="!disabled"
        :model-value="item.taxRate"
        type="number"
        :precision="2"
        :min="0"
        :max="100"
        class="mb-0"
        :validation-label="tc('tax_rate')"
        :placeholder="tc('tax_rate')"
        rules="min_value:0|max_value:100"
        :vid="`taxRate_${item.guid || itemIndex}`"
        @update:model-value="(val) => update({ taxRate: val })"
      />
      <span v-else :title="(item.taxRate || 0).toFixed(2)">
        {{ (item.taxRate || 0).toFixed(2) }}
      </span>
    </td>
    <td class="text-ellipsis">
      <FlotoFormItem
        v-if="!disabled"
        :model-value="item.quantity"
        type="number"
        :precision="0"
        :min="1"
        :max="10000"
        class="mb-0"
        :validation-label="tc('quantity')"
        :placeholder="tc('quantity')"
        rules="min_value:1|max_value:10000|numeric"
        :vid="`quantity_${item.guid || itemIndex}`"
        @update:model-value="(val) => update({ quantity: val })"
      />
      <span v-else :title="item.quantity || 0">{{ item.quantity || 0 }}</span>
    </td>
    <td v-if="!hiddenColumns?.includes('remainingQuantity')" class="text-ellipsis">
      {{ item.remainingQuantity || 0 }}
    </td>
    <td v-if="!hiddenColumns?.includes('receivedQuantity')" class="text-ellipsis">
      <FlotoFormItem
        v-if="canEditeceivedQuantity"
        :model-value="item.receivedQuantity"
        type="number"
        :precision="0"
        :min="item.quantity - item.remainingQuantity"
        :max="item.quantity"
        class="!mb-0"
        :validation-label="`${t('received_quantity')}`"
        :placeholder="`${t('received_quantity')}`"
        :rules="{
          min_value: 1,
          max_value: item.quantity,
          numeric: true,
        }"
        :vid="`receivedQuantity_${item.guid || itemIndex}`"
        @update:model-value="(val) => update({ receivedQuantity: val })"
      />
      <span
        v-else
        :title="item.receivedQuantity || 0"
        :class="{ 'purchase-item-row__qty-pill': disabled }"
      >
        {{ item.receivedQuantity || 0 }}
      </span>
    </td>
    <td v-if="!hiddenColumns?.includes('amount')" class="text-right text-ellipsis">
      <FlotoFormItem
        v-if="!disabled"
        :model-value="item.totalAmount"
        disabled
        type="number"
        :precision="2"
        class="mb-0"
        :validation-label="tc('amount')"
        :placeholder="tc('amount')"
        :vid="`totalAmount_${item.guid || itemIndex}`"
      />
      <div
        v-else
        :title="formatCurrency(item.totalAmount, currencyId)"
        class="text-right text-ellipsis"
      >
        {{ formatCurrency(item.totalAmount, currencyId) }}
      </div>
    </td>
    <td v-if="!hiddenColumns?.includes('assetTypeId')" class="text-ellipsis">
      <FlotoAssetTypePicker
        v-if="item.productType === 'asset'"
        :model-value="item.assetTypeId"
        as-input
        allow-clear
        :disabled="
          item.remainingQuantity !== item.quantity ||
          Boolean(assetType) ||
          item.receivedQuantity <= 0
        "
        :available-asset-type="availableAssetType"
        @update:model-value="(val) => update({ assetTypeId: val })"
      />
      <template v-else>---</template>
    </td>
    <td v-if="!disabled" class="text-left">
      <FlotoDeleteBtn
        :message="t('confirm_delete_item', { item: `${tc('order_item')}` })"
        @confirm="handleRemove"
      />
    </td>
  </tr>
</template>

<script setup>
import { computed, watch, ref, nextTick } from 'vue'
import { getAssetTypeSystemName } from '@modules/asset/helpers/asset-type'
import * as HELPER from '../../helpers/utils'
import ProductPicker from '@/components/data-picker/product-picker.vue'
import { useI18n } from '@/composables/useI18n'
import { useCurrencyFormatter } from '@/composables/useCurrencyFormatter'
import IconTile from '@/components/icon-tile.vue'

const { tc, t } = useI18n()
const { formatCurrency } = useCurrencyFormatter()

const props = defineProps({
  item: {
    type: Object,
    default: () => ({}),
  },
  update: {
    type: Function,
    default: undefined,
  },
  remove: {
    type: Function,
    default: undefined,
  },
  itemIndex: {
    type: Number,
    default: undefined,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  hiddenColumns: {
    type: Array,
    required: true,
  },
  canEditeceivedQuantity: {
    type: Boolean,
    default: false,
  },
  currencyId: {
    type: [String, Number],
    default: undefined,
  },
})

const emit = defineEmits(['update', 'remove'])

const assetType = ref(Object.freeze(props.item.assetTypeId))

const availableAssetType = computed(() => [
  getAssetTypeSystemName.hardware,
  getAssetTypeSystemName.software,
  getAssetTypeSystemName.non_it_asset,
])

const calculateAmount = () => {
  nextTick(() => {
    props.update({
      ...props.item,
      totalAmount: HELPER.getTotalAmount(props.item.price, props.item.quantity, props.item.taxRate),
    })
  })
}

const handleRemove = () => {
  props.remove()
}

const handlePriceUpdate = (data) => {
  const price = HELPER.priceChecker(data)
  props.update({
    totalAmount: HELPER.getTotalAmount(price, props.item.quantity, props.item.taxRate),
  })
}

const handleTaxRateUpdate = (data) => {
  const taxRate = HELPER.priceChecker(data)
  props.update({
    totalAmount: HELPER.getTotalAmount(props.item.price, props.item.quantity, taxRate),
  })
}

const handleQuantityUpdate = (data) => {
  const quantity = HELPER.qtyChecker(data)
  props.update({
    totalAmount: HELPER.getTotalAmount(props.item.price, quantity, props.item.taxRate),
  })
}

const handleReceivedQuantityUpdate = (newValue) => {
  if (newValue <= 0) {
    props.update({
      assetTypeId: assetType.value,
    })
  }
}

// Initialize calculation
calculateAmount()

// Watchers
watch(() => props.item.price, handlePriceUpdate)
watch(() => props.item.taxRate, handleTaxRateUpdate)
watch(() => props.item.quantity, handleQuantityUpdate)
watch(() => props.item.receivedQuantity, handleReceivedQuantityUpdate)
</script>

<style lang="less" scoped>
.ant-form-vertical .ant-form-item {
  padding-bottom: 0;
  margin-bottom: 0;
}
</style>
