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
      mode="lazy"
    >
      {{ currentValue || '---' }}
    </FlotoFormItem>
    <FlotoFormItem
      v-else
      v-model="currentValue"
      :class="{
        'w-full': field.attributes?.widthClass !== 'w-full',
        'w-1/4': field.attributes?.widthClass === 'w-full',
      }"
      type="number"
      :read-only="true"
      :step="field.attributes?.allowDecimal ? 0.1 : 1"
      :rules="validationsRules"
      mode="lazy"
      :precision="field.attributes?.allowDecimal ? 2 : 0"
      :label="field.title"
      :placeholder="field.attributes?.placeholder"
      :disabled="
        disabled || mode === 'builder' || field.attributes?.systemManagedField || isDisable
      "
      v-bind="attrs"
      v-on="listeners"
    />
  </FieldContainer>
</template>

<script setup>
import { computed } from 'vue'
import { useFormField, useFormFieldProps } from '../../composables/useFormField'

defineOptions({
  name: 'Number',
})

const emit = defineEmits(['update:modelValue', 'update-value', 'field-blur', 'requesterIdSelected', 'customAsSystemRequesterIdSelected', 'technicianSelected', 'remove-executed-script', 'custom-sript-set-value-executed'])

// Use form field composable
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
  containerAttrs,
  containerListeners,
  listeners,
  attrs,
  FieldContainer,
} = useFormField(props, emit)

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
    max_value: 2100000000,
    min_value: -2100000000,
  }
  if (field.value.maxLength && field.value.maxLength !== 0) {
    rules.max_value = field.value.maxLength
  }
  if (field.value.minLength && field.value.minLength !== 0) {
    rules.min_value = field.value.minLength
  }
  return rules
})
</script>
