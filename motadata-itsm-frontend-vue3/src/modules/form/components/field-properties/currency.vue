<template>
  <GenericForm
    :model-value="modelValue"
    :in-progress="inProgress"
    :module-name="moduleName"
    show-system-managed-field
    @submit="handleSubmit"
    @cancel="$emit('cancel')"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <MRow align="middle">
      <MCol :size="6">
        <FlotoFormItem
          id="currency-picker"
          v-model="modelValue.currencyId"
          :label="t('currency')"
          rules="required"
        >
          <!-- `as-input` because the picker's default pill trigger caps at 180px and would
               truncate a `USD - US Dollar` label. -->
          <CurrencyPicker
            v-model="modelValue.currencyId"
            show-all-currency-options
            as-input
            searchable
            :allow-clear="false"
          />
        </FlotoFormItem>
      </MCol>
      <MCol
        v-if="
          !modelValue.attributes.systemManagedField ||
          modelValue.attributes.systemManagedField === 'false'
        "
        :size="6"
      >
        <FlotoFormItem
          v-model="modelValue.defaultValue"
          type="number"
          :precision="allowDecimal ? 2 : 0"
          :label="t('default_value')"
          :placeholder="t('default_value')"
          :rules="defaultValueValidationRules"
        />
      </MCol>
    </MRow>
    <MRow>
      <MCol :size="6">
        <FlotoFormItem
          v-model="modelValue.minAmount"
          :label="t('min_value_required')"
          :placeholder="t('min_value_required')"
          :rules="minAmountValidationRules"
        />
      </MCol>
      <MCol :size="6">
        <FlotoFormItem
          v-model="modelValue.maxAmount"
          :label="t('max_value_required')"
          :placeholder="t('max_value_required')"
          :rules="maxAmountValidationRules"
        />
      </MCol>
    </MRow>
    <MRow>
      <MCol :size="12" class="flex items-center">
        <MCheckbox v-model:checked="modelValue.attributes.allowDecimal" :disabled="isUpdateMode">
          {{ t('allow_decimal') }}
        </MCheckbox>
      </MCol>
    </MRow>
  </GenericForm>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import CurrencyPicker from '@components/data-picker/currency-picker.vue'
import { useBaseFieldProperties } from '../../composables/useBaseFieldProperties'

defineOptions({
  name: 'CurrencyFieldProperties',
})

const props = defineProps({
  modelValue: { type: Object, required: true },
  inProgress: { type: Boolean, required: false, default: false },
  moduleName: { type: String, required: true },
})

const emit = defineEmits(['update:modelValue', 'submit', 'cancel'])

const { t } = useI18n()
const { GenericForm, handleSubmit } = useBaseFieldProperties(props, emit)

const isUpdateMode = computed(() => Boolean(props.modelValue.id))

const allowDecimal = computed(
  () =>
    props.modelValue.attributes.allowDecimal === true ||
    props.modelValue.attributes.allowDecimal === 'true'
)

// Same rule set the number field's panel uses — currency only adds the currency itself.
const minAmountValidationRules = { number_negative_value: true }

const maxAmountValidationRules = computed(() => {
  const rules = { number_negative_value: true }
  if (+props.modelValue.maxAmount <= +props.modelValue.minAmount) {
    rules.min_value = props.modelValue.minAmount
  }
  return rules
})

const defaultValueValidationRules = computed(() => ({
  max_value:
    +props.modelValue.maxAmount && props.modelValue.defaultValue !== 0
      ? props.modelValue.maxAmount
      : true,
  min_value:
    +props.modelValue.minAmount && props.modelValue.defaultValue !== 0
      ? props.modelValue.minAmount
      : true,
  nonzero: +props.modelValue.minAmount > 0 && props.modelValue.defaultValue !== 0,
}))
</script>
