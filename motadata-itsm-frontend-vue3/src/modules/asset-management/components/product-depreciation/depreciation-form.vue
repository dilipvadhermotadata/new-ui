<template>
  <div class="flex flex-1 flex-col p-2">
    <MRow>
      <MCol :size="12">
        <MRow>
          <MCol :size="6">
            <FlotoFormItem
              id="depreciation-method-picker"
              v-model="modelValue.depreciationMethod"
              :label="t('depreciation_method')"
              rules="required|none_value"
            >
              <FlotoDropdownPicker
                v-model="modelValue.depreciationMethod"
                :disabled="
                  disabled ||
                  Boolean(
                    moduleName !== constants.PRODUCT &&
                    modelValue.depreciationDerivation === 'product_level' &&
                    modelValue.id
                  )
                "
                searchable
                as-input
                :options="depreciationMethodOptions"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <template v-if="modelValue.depreciationMethod !== 'none' && modelValue.depreciationMethod">
          <MRow
            v-if="
              ['straight_line', 'declining_balance'].indexOf(modelValue.depreciationMethod) >= 0
            "
          >
            <MCol>
              <FlotoFormItem
                id="depreciation-type-radio"
                v-model="modelValue.depreciationType"
                :label="t('depreciation_type')"
                rules="none_value"
              >
                <MRadioGroup
                  v-model="modelValue.depreciationType"
                  :disabled="disabled"
                  searchable
                  as-input
                  :options="depreciationTypeOptions"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow>
            <MCol :size="6">
              <FlotoFormItem
                id="usefull-life-input"
                v-model="modelValue.usefulLife"
                :label="useFullLifeLabel"
                rules="numeric|min_value:1|max_value:9999"
              >
                <div class="flex w-full">
                  <MInputGroup compact class="input-group-container mb-2">
                    <div class="flex-1">
                      <MInputNumber
                        v-model="modelValue.usefulLife"
                        :precision="0"
                        :disabled="disabled"
                      />
                    </div>
                    <div
                      class="px-2 bg-neutral-lightest flex items-center justify-center text-neutral border-solid border-neutral-lighter border-l-0 border-t border-b border-r rounded rounded-tl-none rounded-bl-none"
                      style="display: inline-flex"
                    >
                      <template v-if="modelValue.depreciationMethod === 'sum_of_the_years_digit'">{{
                        tc('years')
                      }}</template>
                      <template v-else>
                        {{
                          modelValue.depreciationType === 'useful_life' ||
                          modelValue.depreciationMethod === 'double_declining_balance'
                            ? tc('months')
                            : '%'
                        }}
                      </template>
                    </div>
                  </MInputGroup>
                </div>
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow>
            <MCol>
              <FlotoFormItem
                id="salvage-value-type-radio"
                v-model="modelValue.salvageValueType"
                :label="tc('salvage_value_type')"
                rules="none_value"
              >
                <MRadioGroup
                  v-model="modelValue.salvageValueType"
                  :disabled="disabled"
                  searchable
                  as-input
                  :options="salvageValueTypeOptions"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow v-if="modelValue.salvageValueType === 'fixed_amount'">
            <MCol :size="6">
              <FlotoFormItem
                id="salvage-amount-input"
                v-model="modelValue.salvageAmount"
                :label="tc('salvage_value')"
                rules="min_value:1|max_value"
              >
                <MInputGroup compact class="input-group-container mb-2">
                  <MInputNumber
                    v-model="modelValue.salvageAmount"
                    :disabled="disabled"
                    :precision="2"
                  />
                  <CurrencyPicker v-model="modelValue.currencyId" :allow-clear="false" />
                </MInputGroup>
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow v-else>
            <MCol :size="6">
              <FlotoFormItem
                id="salvage-percent-input"
                v-model="modelValue.salvagePercentage"
                :label="tc('salvage_percentage')"
                rules="numeric|min_value:1|max_value:100"
              >
                <div class="flex w-full">
                  <MInputGroup compact class="input-group-container mb-2">
                    <div class="flex-1">
                      <MInputNumber
                        v-model="modelValue.salvagePercentage"
                        :precision="0"
                        :disabled="disabled"
                      />
                    </div>
                    <div
                      class="px-2 bg-neutral-lightest flex items-center justify-center text-neutral border-solid border-neutral-lighter border-l-0 border-t border-b border-r rounded rounded-tl-none rounded-bl-none"
                      style="display: inline-flex"
                    >
                      {{ '%' }}
                    </div>
                  </MInputGroup>
                </div>
              </FlotoFormItem>
            </MCol>
          </MRow>
        </template>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { computed, watch } from 'vue'
import CurrencyPicker from '@/components/data-picker/currency-picker.vue'
import {
  depreciationMethodOptions as getDepreciationMethodOptions,
  depreciationTypeOptions as getDepreciationTypeOptions,
  salvageValueTypeOptions as getSalvageValueTypeOptions,
} from '../../helpers/depreciation'
import constants from '@/constants'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'DepreciationForm',
})

const props = defineProps({
  modelValue: { type: Object, required: true },
  resetForm: { type: Function, default: undefined },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['update:modelValue'])

// Composables
const { t, tc } = useI18n()

const depreciationMethodOptions = computed(() => {
  return props.moduleName !== constants.PRODUCT
    ? getDepreciationMethodOptions().filter((o) => o.key !== 'none')
    : getDepreciationMethodOptions()
})

const depreciationTypeOptions = computed(() => getDepreciationTypeOptions())
const salvageValueTypeOptions = computed(() => getSalvageValueTypeOptions())

const useFullLifeLabel = computed(() => {
  if (
    ['sum_of_the_years_digit', 'double_declining_balance'].indexOf(
      props.modelValue.depreciationMethod
    ) >= 0
  ) {
    return tc('useful_life')
  }
  if (['straight_line', 'declining_balance'].indexOf(props.modelValue.depreciationMethod) >= 0) {
    if (props.modelValue.depreciationType === 'useful_life') {
      return tc('useful_life')
    }
    return t('depreciation_percent_year')
  }
  return tc('useful_life')
})

watch(
  () => props.modelValue.depreciationMethod,
  () => {
    if (!props.modelValue.id && props.resetForm) {
      props.resetForm({
        ...props.modelValue,
        depreciationType: 'useful_life',
        salvageValueType: 'fixed_amount',
      })
    }
  }
)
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
