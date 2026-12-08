<template>
  <FieldContainer
    :field="field"
    :section-id="sectionId"
    v-bind="containerAttrs"
    v-on="containerListeners"
  >
    <FlotoFormItem v-if="disabled" v-model="currentValue" :label="label" :rules="validationsRules">
      <CustomAsSystemPicker
        v-if="field.fieldResolutionType === 'system_field'"
        text-only
        :disabled="disabled"
        :as-input="false"
        :model-value="currentValue"
        :module-name="field.moduleName || moduleName"
        placeholder="---"
        :field-reference-type="field.fieldReferenceType"
      />
      <span v-else>
        {{ readOnlyLabel || '---' }}
      </span>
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
        <component
          :is="
            field.fieldResolutionType === 'system_field' && field.fieldReferenceType
              ? CustomAsSystemPicker
              : DropdownBase
          "
          v-model="currentValue"
          :module-name="field.moduleName || moduleName"
          :disabled="
            disabled || mode === 'builder' || field.attributes?.systemManagedField || isDisable
          "
          searchable
          :read-only="readOnly"
          :hidden-options-keys="hiddenOptionsKeys"
          :visible-options-keys="visibleOptionsKeys"
          :filter-data="filterData"
          :mandatory-selection="field.fieldResolutionType === 'system_field'"
          v-bind="componentBindAttrs"
          as-input
          :field-reference-type="field.fieldReferenceType"
          :is-large-data-set="!field.fieldReferenceType"
          v-on="listeners"
        />
      </div>
    </FlotoFormItem>
  </FieldContainer>
</template>

<script setup>
import { computed } from 'vue'
import DropdownBase from '@components/layouts/dropdown/_base-dropdown_picker.vue'
import { useFormField, useFormFieldProps } from '../../composables/useFormField'
import CustomAsSystemPicker from './custom-as-system.vue'
import constants from '@constants'
import { normalizeDropdownOption } from '@utils/normalize-dropdown-option'

defineOptions({
  name: 'Dropdown',
})

const props = defineProps({
  moduleName: { type: String, default: undefined },
  ...useFormFieldProps,
})

const emit = defineEmits([
  'update:modelValue',
  'update-value',
  'field-blur',
  'requesterIdSelected',
  'customAsSystemRequesterIdSelected',
])

// Use form field composable with props and emit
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
  hiddenOptionsKeys,
  visibleOptionsKeys,
  filterData,
  fieldOptions,
  FieldContainer,
} = useFormField(props, emit)

// Computed properties
const currentFieldOptions = computed(() => {
  if ((fieldOptions.value || []).length) {
    return fieldOptions.value
  }
  return field.value.fieldResolutionType === 'user_defined'
    ? field.value.options.map(normalizeDropdownOption)
    : undefined
})

// Show the option's label, not the stored value, so a {value, text} option set by a
// form-rule script (e.g. Arabic label, English value) reads the same when read-only.
const readOnlyLabel = computed(() => {
  const option = (currentFieldOptions.value || []).find((o) => o.value === currentValue.value)
  return option ? option.text : currentValue.value
})

// Avoid passing an undefined options prop to system pickers
// because their template uses v-bind="$attrs" after explicit :options binding,
// which would override internal options and render an empty menu.
const componentBindAttrs = computed(() => {
  const base = {
    ...attrs,
    'overlay-class-name': 'picker-overlay wide-picker-overlay',
  }
  const isSystemPicker =
    props.field?.fieldResolutionType === 'system_field' && props.field?.fieldReferenceType
  if (!isSystemPicker) {
    base.options = currentFieldOptions.value
    base.unassignedValue = ''
  }
  return base
})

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

const label = computed(() => {
  return props.moduleName === constants.USER_SURVEY ||
    props.moduleName === constants.USER_SURVEY_SCHEDULE
    ? field.value.question
    : field.value.title
})
</script>
