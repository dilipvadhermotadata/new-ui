<template>
  <FieldContainer
    :field="field"
    :section-id="sectionId"
    v-bind="containerAttrs"
    v-on="containerListeners"
  >
    <FlotoFormItem v-model="currentValue" :label="field.title" :rules="validationsRules">
      <!-- A read-only row in a detail sidebar is a value, not a form control: the
           chips (or '---') replace the greyed-out upload button the picker draws. -->
      <template v-if="readOnlyPreview">
        <AttachmentList v-if="previewFiles.length" :files="previewFiles" />
        <span v-else>---</span>
      </template>
      <FlotoAttachment
        v-else
        v-model="currentValue"
        :button-text="field.attributes.buttonText"
        v-bind="attrs"
        :preview="disabled || isDisable || mode === 'builder'"
        :disabled="disabled || isDisable || mode === 'builder'"
        v-on="listeners"
      />
    </FlotoFormItem>
  </FieldContainer>
</template>

<script setup>
import { computed, inject } from 'vue'
import { transformAttachment } from '@/data/attachment'
import AttachmentList from '@/components/attachments/attachment-list.vue'
import { useFormField, useFormFieldProps } from '../../composables/useFormField'

defineOptions({
  name: 'Attachment',
})

// Define props and emits
const props = defineProps({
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
  FieldContainer,
} = useFormField(props, emit)

// Same sidebar context text.vue and rich-text-area.vue read.
const fieldValuePreview = inject('fieldValuePreview', null)
const readOnlyPreview = computed(
  () => !!fieldValuePreview?.compact && (props.disabled || isDisable.value)
)
const previewFiles = computed(() =>
  (Array.isArray(currentValue.value) ? currentValue.value : []).map((f) =>
    transformAttachment(f, true, isPortalLogin.value)
  )
)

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
  }
  return rules
})
</script>
