<template>
  <MRow :gutter="0" class="mx-4">
    <MCol :lg="12" :sm="12" auto-size>
      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            v-model="formData.costFactor"
            id="cost-factor-picker"
            :label="`${t('cost_factor')}`"
            rules="required"
          >
            <FlotoDropdownPicker
              v-model="formData.costFactor"
              as-input
              :options="costFactorOptions"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            v-model="formData.acquireDate"
            id="date-picker"
            :label="tc('date')"
            rules="required|nonzero"
          >
            <FlotoDatePicker
              v-model="formData.acquireDate"
              :show-time="resource.origin !== 'purchase'"
            />
          </FlotoFormItem>
        </MCol>
        <MCol :size="6">
          <FlotoFormItem
            v-model="formData.amount"
            :label="tc('amount')"
            rules="required|nonzero|min_value:1|max_value"
          >
            <MInputGroup compact class="input-group-container mb-2">
              <MInputNumber
                id="amount-input"
                v-model="formData.amount"
                :precision="2"
                type="number"
              />
              <CurrencyPicker v-model="formData.currencyId" :allow-clear="false" />
            </MInputGroup>
          </FlotoFormItem>
        </MCol>
      </MRow>
      <FlotoFormItem
        id="description-input"
        v-model="formData.description"
        :placeholder="t('description')"
        :label="t('description')"
        :rows="5"
        type="textarea"
      />
    </MCol>
  </MRow>
</template>

<script setup>
import CurrencyPicker from '@/components/data-picker/currency-picker.vue'
import { costFactorOptions as getCostFactorOptions } from '@/modules/asset-management/helpers/depreciation'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'CostForm' })

const props = defineProps({
  formData: { type: Object, required: true },
  resource: { type: Object, required: true },
})

const { t, tc } = useI18n()

const costFactorOptions = getCostFactorOptions()
</script>

<style lang="less" scoped>
.input-group-container {
  top: 3px !important;
  display: flex !important;
  .@{ant-prefix}-input-number {
    border-top-right-radius: 0;
    border-bottom-right-radius: 0;
  }
}
</style>

<style lang="less">
.input-group-container {
  .duration-type {
    .@{ant-prefix}-select-selection {
      background-color: var(--neutral-lightest);
      color: var(--neutral-darker);
    }
  }
}
</style>
