<template>
  <FieldContainer
    :field="field"
    :section-id="sectionId"
    v-bind="containerAttrs"
    v-on="containerListeners"
  >
    <FlotoFormItem
      v-if="disabled"
      v-model="currentValue"
      :label="field.title"
      :rules="validationsRules"
    >
      <template v-if="currentValue">
        {{ datetime(currentValue, field.attributes.allowTime) }}
      </template>
      <template v-else> --- </template>
    </FlotoFormItem>
    <FlotoFormItem
      v-else
      v-model="currentValue"
      :label="field.title"
      :rules="validationsRules"
      mode="lazy"
    >
      <div
        :class="{
          'w-full': field.attributes?.widthClass !== 'w-full',
          'w-1/4': field.attributes?.widthClass === 'w-full',
        }"
      >
        <FlotoDatePicker
          v-bind="attrs"
          :show-time="field.attributes?.allowTime"
          :name="field.title"
          :disabled="
            disabled || mode === 'builder' || field.attributes?.systemManagedField || isDisable
          "
          :read-only="readOnly"
          v-on="listeners"
          v-model="currentValue"
        />
      </div>
    </FlotoFormItem>
  </FieldContainer>
</template>

<script setup>
import { computed } from 'vue'
import { useFormField, useFormFieldProps } from '../../composables/useFormField'
import datetime from '@/filters/datetime'

defineOptions({
  name: 'DateTime',
})

const emit = defineEmits(['update:modelValue', 'update-value', 'field-blur'])
// Define props
const props = defineProps({
  ...useFormFieldProps,
})

// Use form field composable
const {
  field,
  sectionId,
  currentValue,
  isDisable,
  isMandatory,
  isPortalLogin,
  readOnly,
  containerAttrs,
  containerListeners,
  listeners,
  attrs,
  FieldContainer,
} = useFormField(props, emit)

// Computed properties
const isRequired = computed(() => {
  return (
    (!isPortalLogin.value && field.value.required) ||
    (isPortalLogin.value && field.value.requesterRequired) ||
    isMandatory.value
  )
})

const validationsRules = computed(() => {
  const rules = {
    required: isRequired.value || false,
    nonzero: isRequired.value || false,
  }
  return rules
})
</script>
