<template>
  <GenericForm
    :model-value="modelValue"
    :in-progress="inProgress"
    :module-name="moduleName"
    :hide-required="
      route.params.moduleName === Constants.PURCHASE && route.query.fieldType === 'price'
    "
    show-system-managed-field
    @submit="handleSubmit"
    @cancel="$emit('cancel')"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <MRow align="middle">
      <MCol
        v-if="
          !modelValue.attributes.systemManagedField ||
          modelValue.attributes.systemManagedField === 'false'
        "
        :sm="6"
        :size="12"
      >
        <FlotoFormItem
          v-model="modelValue.defaultValue"
          :rules="{
            // eslint-disable-next-line
            max_value: maxValueValidation,
            // eslint-disable-next-line
            min_value: minValueValidation,
            nonzero: modelValue.minLength > 0 && modelValue.defaultValue !== 0,
          }"
          type="number"
          :precision="
            modelValue.attributes.allowDecimal === true ||
            modelValue.attributes.allowDecimal === 'true'
              ? 2
              : 0
          "
          :label="t('default_value')"
          :placeholder="t('default_value')"
        />
      </MCol>
      <MCol
        v-if="
          !(route.params.moduleName === Constants.PURCHASE && route.query.fieldType === 'price')
        "
        :size="6"
        class="flex items-center"
      >
        <MCheckbox v-model:checked="modelValue.attributes.allowDecimal" :disabled="isUpdateMode">
          {{ t('allow_decimal') }}
        </MCheckbox>
      </MCol>
    </MRow>
    <MRow>
      <MCol :size="6">
        <FlotoFormItem
          v-model="modelValue.minLength"
          :label="t('min_value_required')"
          :placeholder="t('min_value_required')"
          :rules="minLengthValidationRules"
        />
      </MCol>
      <MCol :size="6">
        <FlotoFormItem
          v-model="modelValue.maxLength"
          :label="t('max_value_required')"
          :placeholder="t('max_value_required')"
          :rules="maxLengthValidationRules"
        />
      </MCol>
    </MRow>
    <MRow
      v-if="route.params.moduleName === Constants.PURCHASE && route.query.fieldType === 'price'"
    >
      <MCol :size="6">
        <FlotoFormItem
          :model-value="modelValue.attributes.operation"
          :label="t('polarity')"
          rules="required"
        >
          <MRadioGroup
            v-model="modelValue.attributes.operation"
            as-button
            :options="polarityOptions"
            :disabled="isUpdateMode"
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="6">
        <FlotoFormItem
          :model-value="modelValue.percentageField"
          :label="t('calculation_type')"
          rules="required"
        >
          <MRadioGroup
            v-model="modelValue.percentageField"
            as-button
            :options="percentageOptions"
            :disabled="isUpdateMode"
          />
        </FlotoFormItem>
      </MCol>
    </MRow>
    <MRow
      v-if="route.params.moduleName === Constants.PURCHASE && route.query.fieldType === 'price'"
    >
      <MCol :size="12" class="flex items-center mt-1">
        <MCheckbox
          v-model:checked="modelValue.attributes.countOnNetValueWithShipping"
          :disabled="isUpdateMode"
        >
          {{ t('applicable_on_shipment_charges') }}
        </MCheckbox>
      </MCol>
    </MRow>
    <MRow
      v-if="
        route.params.moduleName === Constants.PURCHASE &&
        route.query.fieldType === 'price' &&
        modelValue.id
      "
    >
      <MCol :size="12" class="mt-3">
        <div class="flex items-center">
          <MSwitch v-model="modelValue.hidden" size="small"> </MSwitch>
          <div class="ml-2">
            {{ t('hide_from_purchase_fom') }}
          </div>
        </div>
      </MCol>
    </MRow>
  </GenericForm>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useRoute } from 'vue-router'
import Constants from '@constants'
import { useBaseFieldProperties } from '../../composables/useBaseFieldProperties'

defineOptions({
  name: 'NumberFieldProperties',
})

// Props
const props = defineProps({
  modelValue: { type: Object, required: true },
  inProgress: { type: Boolean, required: false, default: false },
  moduleName: { type: String, required: true },
})

// Emits
const emit = defineEmits(['update:modelValue', 'submit', 'cancel'])

// Composables
const { t } = useI18n()
const route = useRoute()
const { GenericForm, handleSubmit } = useBaseFieldProperties(props, emit)

// Reactive data
const percentageOptions = ref([
  { text: t('absolute'), value: false },
  { text: t('percentage'), value: true },
])

const polarityOptions = ref([
  { text: t('subtract'), value: 'subtract' },
  { text: t('add'), value: 'add' },
])

// Computed properties
const isUpdateMode = computed(() => Boolean(props.modelValue.id))

const minValueValidation = computed(() => {
  if (
    route.params.moduleName === Constants.PURCHASE &&
    route.query.fieldType === 'price' &&
    props.modelValue.percentageField
  ) {
    return 0
  } else if (+props.modelValue.minLength && props.modelValue.defaultValue !== 0) {
    return props.modelValue.minLength
  }
  return true
})

const maxValueValidation = computed(() => {
  if (
    route.params.moduleName === Constants.PURCHASE &&
    route.query.fieldType === 'price' &&
    props.modelValue.percentageField
  ) {
    return 100
  } else if (+props.modelValue.maxLength && props.modelValue.defaultValue !== 0) {
    return props.modelValue.maxLength
  }
  return true
})

const maxLengthValidationRules = computed(() => {
  let rules = {
    number_negative_value: true,
  }
  if (+props.modelValue.maxLength <= +props.modelValue.minLength) {
    rules.min_value = props.modelValue.minLength
  }
  return rules
})

const minLengthValidationRules = computed(() => {
  let rules = {
    number_negative_value: true,
  }
  return rules
})
</script>
