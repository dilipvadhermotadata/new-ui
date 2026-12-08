<template>
  <FieldContainer
    :field="field"
    :section-id="sectionId"
    v-bind="containerAttrs"
    v-on="containerListeners"
  >
    <FlotoFormItem
      v-if="disabled"
      :model-value="currentValue"
      :label="field.title"
      :rules="validationsRules"
      mode="lazy"
    >
      {{ formattedValue }}
    </FlotoFormItem>
    <FlotoFormItem
      v-else
      v-model="currentValue"
      :class="{
        'w-full': field.attributes?.widthClass !== 'w-full',
        'w-1/4': field.attributes?.widthClass === 'w-full',
      }"
      :rules="validationsRules"
      mode="lazy"
      :label="field.title"
    >
      <!-- The amount takes the row; the currency addon keeps its natural width. `!flex`
           because ant sets its own display on .ant-input-group-compact and would win. -->
      <MInputGroup compact class="!flex w-full">
        <MInputNumber
          v-model="currentValue"
          class="flex-1"
          :precision="allowDecimal ? 2 : 0"
          :step="allowDecimal ? 0.01 : 1"
          :placeholder="field.attributes?.placeholder"
          :disabled="
            disabled || mode === 'builder' || field.attributes?.systemManagedField || isDisable
          "
          v-bind="attrs"
          v-on="listeners"
        />
        <!-- Display only: the currency is set on the field in the form builder, so on the
             form itself the user enters the amount and never the currency (ACF_001 §2.4).
             Code-only labels — the addon shares the row with the amount input. -->
        <CurrencyPicker
          :model-value="field.currencyId"
          show-all-currency-options
          as-select
          code-only
          disabled
          :allow-clear="false"
        />
      </MInputGroup>
    </FlotoFormItem>
  </FieldContainer>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import CurrencyPicker from '@components/data-picker/currency-picker.vue'
import { useCurrencyFormatter } from '@composables/useCurrencyFormatter'
import { useCurrencyMethods } from '@/state/currency/helpers'
import { useFormField, useFormFieldProps, useFormFieldEmits } from '../../composables/useFormField'

defineOptions({
  name: 'CurrencyField',
})

const emit = defineEmits([
  ...useFormFieldEmits,
  'update:modelValue',
  'update-value',
  'field-blur',
  'requesterIdSelected',
  'customAsSystemRequesterIdSelected',
  'technicianSelected',
  'remove-executed-script',
  'custom-sript-set-value-executed',
])

const props = defineProps({
  ...useFormFieldProps,
})

const {
  field,
  sectionId,
  currentValue,
  isDisable,
  isMandatory,
  isPortalLogin,
  mode,
  containerAttrs,
  containerListeners,
  listeners,
  attrs,
  FieldContainer,
} = useFormField(props, emit)

const { formatCurrency } = useCurrencyFormatter()
const { fetchCurrency, fetchAllCurrency } = useCurrencyMethods()

// The read-only branch renders no picker, so nothing else loads the list formatCurrency needs;
// the full catalogue because the field's currency may be one the account never enabled.
// Rejections are swallowed: an unresolved currency degrades to the bare amount.
onMounted(() => {
  Promise.all([fetchCurrency(), fetchAllCurrency()]).catch(() => {})
})

const allowDecimal = computed(() => Boolean(field.value.attributes?.allowDecimal))

const formattedValue = computed(() => {
  const value = currentValue.value
  if (value === null || value === undefined || value === '') {
    return '---'
  }
  return formatCurrency(value, field.value.currencyId, 'code')
})

const isRequired = computed(() => {
  return (
    (!isPortalLogin.value && field.value.required) ||
    (isPortalLogin.value && field.value.requesterRequired) ||
    isMandatory.value
  )
})

// Currency is a number field with a currency attached, so it validates through the same
// shared rules the number field uses — bounds included.
const validationsRules = computed(() => {
  const rules = {
    required: isRequired.value || false,
    nonzero: isRequired.value || false,
    max_value: 2100000000,
    min_value: -2100000000,
  }
  if (field.value.maxAmount && field.value.maxAmount !== 0) {
    rules.max_value = field.value.maxAmount
  }
  if (field.value.minAmount && field.value.minAmount !== 0) {
    rules.min_value = field.value.minAmount
  }
  return rules
})
</script>
