<template>
  <FieldContainer
    :field="field"
    :section-id="sectionId"
    v-bind="containerAttrs"
    v-on="containerListeners"
  >
    <FlotoFormItem
      :label="field?.title"
      :rules="field.required && !disabled ? 'required' : undefined"
    >
      <MButton
        variant="neutral"
        :disabled="disabled || mode === 'builder'"
        :loading="processing"
        v-bind="attrs"
        v-on="listeners"
        @click="handleClick"
      >
        {{ field?.attributes?.buttonText }}
      </MButton>
    </FlotoFormItem>
  </FieldContainer>
</template>

<script setup>
import { ref } from 'vue'
import { useFormField, useFormFieldProps } from '../../composables/useFormField'

defineOptions({
  name: 'Api',
})

const props = defineProps({
  ...useFormFieldProps,
  apiFieldUpdateFn: { type: Function, default: undefined },
})

const emit = defineEmits(['update:modelValue', 'update-value', 'field-blur', 'requesterIdSelected', 'customAsSystemRequesterIdSelected', 'technicianSelected', 'remove-executed-script', 'custom-sript-set-value-executed'])

// Use form field composable
const { field, sectionId, containerAttrs, containerListeners, listeners, attrs, FieldContainer } =
  useFormField(props, emit)

// Reactive state
const processing = ref(false)

// Methods
const handleClick = async () => {
  if (props.disabled || props.mode === 'builder') {
    return
  }
  processing.value = true
  props
    .apiFieldUpdateFn(field.value)
    .then(() => {
      processing.value = false
    })
    .catch(() => {
      processing.value = false
    })
}
</script>
