<template>
  <FieldContainer
    :field="field"
    :section-id="sectionId"
    v-bind="containerAttrs"
    v-on="containerListeners"
  >
    <FlotoFormItem
      v-if="disabled"
      :key="`${field.id}-${field.title}-${field.guid}-disabled`"
      v-model="currentValue"
      :label="label"
      :type="field.inputType"
      :rules="validationsRules"
      v-bind="fieldAttrs"
      style="width: inherit"
      v-on="listeners"
    >
      <!-- `span` outside a preview context, so the read-only value keeps
           rendering exactly as it did on the full-page form. -->
      <component :is="compactPreview ? 'FlotoReadMore' : 'span'" v-bind="previewProps">
        <span
          v-if="field.type === 'textarea'"
          v-html="sanitizeHtml((currentValue ?? '').toString().replace(/\n/g, '<br />'))"
        />
        <span v-else>{{ currentValue || '---' }}</span>
      </component>
      <!-- Read-only, and scoped to this one field: the section's own expand
           control already covers "edit several at once". -->
      <!-- No footer: MModal's root is a <span>, so `:footer="null"` never reaches
           the inner a-modal (same trap audit.vue documents) — the overlay class
           hides it in CSS instead. -->
      <MModal
        v-if="compactPreview"
        :open="valueDialogOpen"
        :closable="true"
        :width="640"
        overlay-class-name="field-value-modal"
        @cancel="valueDialogOpen = false"
      >
        <template #title>{{ label }}</template>
        <div class="fvm-body">
          <span
            v-if="field.type === 'textarea'"
            v-html="sanitizeHtml((currentValue ?? '').toString().replace(/\n/g, '<br />'))"
          />
          <span v-else>{{ currentValue || '---' }}</span>
        </div>
      </MModal>
    </FlotoFormItem>
    <FlotoFormItem
      v-else
      :key="`${field.id}-${field.title}-${field.guid}-enabled`"
      v-model="currentValue"
      :disabled="mode === 'builder' || field.attributes?.systemManagedField || isDisable"
      :label="label"
      :rules="validationsRules"
      :class="{
        'w-full':
          (field.inputType === 'number' || field.inputType === 'datetime') &&
          field.attributes?.widthClass !== 'w-full',
        'w-1/4':
          (field.inputType === 'number' || field.inputType === 'datetime') &&
          field.attributes?.widthClass === 'w-full',
      }"
      :type="field.inputType"
      v-bind="fieldAttrs"
      v-on="listeners"
    />
  </FieldContainer>
</template>

<script setup>
import { computed, inject, ref } from 'vue'
import { sanitizeHtml } from '@/composables/useSanitize'
import { useFormField, useFormFieldProps, useFormFieldEmits } from '../../composables/useFormField'
import constants from '@constants'

defineOptions({
  name: 'TextField',
})

const props = defineProps({
  moduleName: { type: String, default: undefined },
  ...useFormFieldProps,
})

const emit = defineEmits([...useFormFieldEmits, 'update:modelValue', 'update-value', 'field-blur'])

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

// Computed properties
const fieldAttrs = computed(() => {
  const { widthClass: _widthClass, allowDecimal, allowTime, ...rest } = field.value.attributes || {}
  if (field.value.type === 'number') {
    rest.precision = allowDecimal ? 2 : 0
  }
  if (field.value.type === 'datetime') {
    rest.showTime = allowTime
  }
  return { ...rest, ...attrs }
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
    subject: field.value.inputType === 'text',
  }
  if (field.value.maxLength && field.value.maxLength !== 0) {
    rules.max = field.value.maxLength
  }
  if (field.value.minLength && field.value.minLength !== 0) {
    rules.min = field.value.minLength
  }
  // Admin-configured regex (ACF_002) layers on top of the existing rules; it never replaces them.
  if (field.value.regexValidationEnabled && field.value.regexPattern) {
    rules.custom_regex = [field.value.regexPattern, field.value.regexErrorMessage]
  }
  return rules
})

// Narrow surfaces (the ticket sidebar) provide this to cap a long value at a
// few lines and hand the reader a way to the full one. Absent everywhere else,
// so the full-page form is untouched.
const fieldValuePreview = inject('fieldValuePreview', null)
const compactPreview = computed(() => !!fieldValuePreview?.compact)
const valueDialogOpen = ref(false)
const previewProps = computed(() =>
  compactPreview.value
    ? {
        height: 20 * 3,
        readMoreTitle: 'View More',
        viewOnly: true,
        onView: () => {
          valueDialogOpen.value = true
        },
      }
    : {}
)

const label = computed(() => {
  return props.moduleName === constants.USER_SURVEY ||
    props.moduleName === constants.USER_SURVEY_SCHEDULE
    ? field.value.question
    : field.value.title
})
</script>
