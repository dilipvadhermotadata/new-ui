<template>
  <div class="p-4 bordered rounded" :class="{ 'bg-gradient': markBgColor }">
    <!-- @TODO remove this ant-form direct dependency make a component to render form item name and value -->
    <div class="ant-form ant-form-vertical">
      <MRow>
        <MCol :size="4">
          <FlotoFormItemReadOnly :label="`${t('purchase_cost')}`">
            <div v-if="purchaseCost.amount" class="flex">
              {{ formatCurrency(purchaseCost.amount, purchaseCost.currencyId, 'code') }}
            </div>
            <div v-else>---</div>
          </FlotoFormItemReadOnly>
        </MCol>
        <MCol :size="4">
          <FlotoFormItemReadOnly :label="`${t('acquisition_date')}`">
            <span v-if="assetDepreciationInfo.acquitionTime">
              {{ formatDateTime(assetDepreciationInfo.acquitionTime) }}
            </span>
            <span v-else>---</span>
          </FlotoFormItemReadOnly>
        </MCol>
        <MCol :size="4">
          <FlotoFormItemReadOnly :label="t('depreciation_method')">
            {{
              assetDepreciationInfo.depreciationMethod
                ? tc(assetDepreciationInfo.depreciationMethod)
                : '---'
            }}
          </FlotoFormItemReadOnly>
        </MCol>
        <MCol :size="4">
          <FlotoFormItemReadOnly :label="`${t('useful_life_or_depreciation_percent_year')}`">
            {{ assetDepreciationInfo.usefulLife || '---' }}
          </FlotoFormItemReadOnly>
        </MCol>

        <MCol :size="4">
          <FlotoFormItemReadOnly :label="`${tc('salvage_value_type')}`">
            <div v-if="assetDepreciationInfo.salvageValueType" class="flex">
              {{ tc(assetDepreciationInfo.salvageValueType) }}
            </div>
            <div v-else>---</div>
          </FlotoFormItemReadOnly>
        </MCol>

        <MCol :size="4">
          <FlotoFormItemReadOnly :label="`${tc('salvage_percentage')}`">
            <div v-if="assetDepreciationInfo.salvagePercentage" class="flex">
              {{ assetDepreciationInfo.salvagePercentage }}%
            </div>
            <div v-else>---</div>
          </FlotoFormItemReadOnly>
        </MCol>

        <MCol :size="4">
          <FlotoFormItemReadOnly :label="`${tc('salvage_value')}`">
            <div v-if="assetDepreciationInfo.salvageAmount" class="flex">
              {{
                formatCurrency(
                  assetDepreciationInfo.salvageAmount,
                  assetDepreciationInfo.currencyId,
                  'code'
                )
              }}
            </div>
            <div v-else>---</div>
          </FlotoFormItemReadOnly>
        </MCol>
      </MRow>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useCurrencyFormatter } from '@/composables/useCurrencyFormatter'
import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'AssetDepreciationDetails' })

const props = defineProps({
  // eslint-disable-next-line
  markBgColor: { type: Boolean, default: true },
  assetDepreciationInfo: { type: Object, default: () => ({}) },
  costInfo: { type: Object, default: () => ({}) },
})

const { t, tc } = useI18n()
const { formatCurrency } = useCurrencyFormatter()
// Live cost aggregate wins once loaded (transformCostInfo always sets the key, even when
// the cost was deleted); the depreciation snapshot is only a pre-load fallback.
const purchaseCost = computed(() => {
  const { costInfo: live, assetDepreciationInfo: snapshot } = props
  return 'purchaseAmount' in live
    ? { amount: live.purchaseAmount, currencyId: live.currencyId }
    : { amount: snapshot.purchaseCost, currencyId: snapshot.currencyId }
})
</script>
