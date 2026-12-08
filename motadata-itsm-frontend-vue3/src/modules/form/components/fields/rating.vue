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
      :rules="field.required ? 'required|nonzero' : undefined"
    >
      <RatingPicker
        :model-value="currentValue"
        :count="field.maxRating"
        :name="field.name"
        :rating-type="field.ratingType"
        :rating-scales="field.ratingScales"
        :allow-half="false"
        v-bind="attrs"
        disabled
        v-on="listeners"
      />
    </FlotoFormItem>
    <FlotoFormItem
      v-else
      v-model="currentValue"
      :label="label"
      :rules="field.required ? 'required|nonzero' : undefined"
    >
      <RatingPicker
        v-model="currentValue"
        :count="field.maxRating"
        :name="field.name"
        :rating-type="field.ratingType"
        :rating-scales="field.ratingScales"
        :allow-half="false"
        v-bind="attrs"
        :disabled="mode === 'builder' || field.attributes?.systemManagedField"
        v-on="listeners"
      />
    </FlotoFormItem>
  </FieldContainer>
</template>

<script setup>
import { computed } from 'vue'
import RatingPicker from '@components/rating-picker.vue'
import { useFormField, useFormFieldProps } from '../../composables/useFormField'
import constants from '@constants'

defineOptions({
  name: 'Rating',
})

const props = defineProps({
  moduleName: { type: String, default: undefined },
  ...useFormFieldProps,
})

const emit = defineEmits(['update:modelValue', 'update-value', 'field-blur', 'requesterIdSelected', 'customAsSystemRequesterIdSelected', 'technicianSelected', 'remove-executed-script', 'custom-sript-set-value-executed'])

// Use form field composable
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
