<template>
  <FieldContainer
    :field="field"
    :section-id="sectionId"
    v-bind="containerAttrs"
    v-on="containerListeners"
  >
    <FlotoFormItem
      v-model="currentValue"
      :rules="{
        required: field.required ? true : false,
        nonzero: field.required ? true : false,
        max_value: field.maxValue ? field.maxValue : false,
        min_value: field.minValue ? field.minValue : false,
      }"
      :label="label"
    >
      <SliderPicker
        v-model="currentValue"
        :disabled="disabled || mode === 'builder' || field.attributes?.systemManagedField"
        :min="field.minValue"
        :max="field.maxValue"
        dots
      />
    </FlotoFormItem>
  </FieldContainer>
</template>

<script setup>
import { computed } from 'vue'
import SliderPicker from '@components/numeric-slider/slider-picker.vue'
import { useFormField, useFormFieldProps } from '../../composables/useFormField'
import constants from '@constants'

defineOptions({
  name: 'Slider',
})

const props = defineProps({
  moduleName: { type: String, default: undefined },
  ...useFormFieldProps,
})

const emit = defineEmits(['update:modelValue', 'change', 'blur'])

// Use form field composable
const { field, sectionId, currentValue, containerAttrs, containerListeners, FieldContainer } =
  useFormField(props, emit)

// Computed properties
const label = computed(() => {
  return props.moduleName === constants.USER_SURVEY ||
    props.moduleName === constants.USER_SURVEY_SCHEDULE
    ? field.value.question
    : field.value.title
})
</script>
