<template>
  <div>
    <FieldContainer
      :field="field"
      :section-id="sectionId"
      v-bind="containerAttrs"
      v-on="containerListeners"
    >
      <div>abc</div>
    </FieldContainer>
  </div>
</template>

<script setup>
import { useFormField, useFormFieldProps } from '../../composables/useFormField'

defineOptions({
  name: 'Spacer',
})

const props = defineProps({
  ...useFormFieldProps,
})

const emit = defineEmits()

// Use form field composable
const { field, sectionId, containerAttrs, containerListeners, FieldContainer } = useFormField(
  props,
  emit
)
</script>
