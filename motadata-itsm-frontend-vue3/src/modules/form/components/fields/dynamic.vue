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
      :label="label"
      :type="field.inputType"
      v-bind="attrs"
      v-on="listeners"
    >
      {{ currentValue || '---' }}
    </FlotoFormItem>
    <FlotoFormItem v-else v-model="currentValue" :label="label" :rules="validationsRules">
      <div
        :class="{
          block: true,
          'w-full': field.attributes?.widthClass !== 'w-full',
          'w-1/2': field.attributes?.widthClass === 'w-full',
          'pe-3': field.attributes?.widthClass === 'w-full',
        }"
      >
        <ExtendedDropdown
          v-model="currentValue"
          searchable
          :disabled="
            disabled ||
            mode === 'builder' ||
            field.attributes?.systemManagedField ||
            isDisable ||
            !dynamicFieldOptions
          "
          :read-only="readOnly"
          v-bind="attrs"
          :options="options"
          :unassigned-value="''"
          as-input
          v-on="listeners"
        />
      </div>
    </FlotoFormItem>
  </FieldContainer>
</template>

<script setup>
import { computed } from 'vue'
import _baseDropdownPicker from '@components/layouts/dropdown/_base-dropdown_picker.vue'
import { useFormField, useFormFieldProps } from '../../composables/useFormField'
import constants from '@constants'

defineOptions({
  name: 'Dynamic',
})

const props = defineProps({
  moduleName: { type: String, default: undefined },
  dynamicFieldOptions: { type: Array, default: undefined },
  ...useFormFieldProps,
})

const emit = defineEmits([
  'update:modelValue',
  'update-value',
  'field-blur',
  'requesterIdSelected',
  'customAsSystemRequesterIdSelected',
  'technicianSelected',
  'remove-executed-script',
  'custom-sript-set-value-executed',
])

// Use form field composable
const {
  field,
  sectionId,
  currentValue,
  isDisable,
  containerAttrs,
  containerListeners,
  listeners,
  attrs,
  FieldContainer,
} = useFormField(props, emit)

// Extended dropdown component
const ExtendedDropdown = _baseDropdownPicker

// Computed properties
const options = computed(() => {
  return props.dynamicFieldOptions
    ? props.dynamicFieldOptions.map((o) => ({ key: o, value: o, text: o }))
    : currentValue.value
      ? [
          {
            key: currentValue.value,
            value: currentValue.value,
            text: currentValue.value,
          },
        ]
      : []
})

const validationsRules = computed(() => {
  const rules = {
    required: false,
  }
  return rules
})

const label = computed(() => {
  return field.value.title
})
</script>
