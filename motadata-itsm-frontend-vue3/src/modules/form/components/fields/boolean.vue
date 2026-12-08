<template>
  <FieldContainer
    :field="field"
    :section-id="sectionId"
    v-bind="containerAttrs"
    v-on="containerListeners"
  >
    <FlotoFormItem
      v-model="currentValue"
      :label="label"
      :rules="field.required ? 'required' : undefined"
    >
      <BooleanDataPicker
        v-model="currentValue"
        :field="field"
        :disabled="mode === 'builder' || disabled || field.attributes?.systemManagedField"
      />
    </FlotoFormItem>
  </FieldContainer>
</template>

<script setup>
import { computed, defineEmits } from 'vue'
import { useFormField, useFormFieldProps } from '../../composables/useFormField'
import constants from '@constants'
import BooleanDataPicker from '../data-picker/boolean-data-picker.vue'

defineOptions({
  name: 'Boolean',
})

const emit = defineEmits(['update:modelValue', 'update-value', 'field-blur', 'requesterIdSelected', 'customAsSystemRequesterIdSelected', 'technicianSelected', 'remove-executed-script', 'custom-sript-set-value-executed'])

// Define props and emits
const props = defineProps({
  ...useFormFieldProps,
  moduleName: { type: String, default: undefined },
})

const {
  field,
  sectionId,
  currentValue,
  containerAttrs,
  containerListeners,
  listeners,
  attrs,
  FieldContainer,
} = useFormField(props, emit)

// Computed properties
const label = computed(() => {
  return props.moduleName === constants.USER_SURVEY ||
    props.moduleName === constants.USER_SURVEY_SCHEDULE
    ? field.value.question
    : field.value.title
})
</script>
