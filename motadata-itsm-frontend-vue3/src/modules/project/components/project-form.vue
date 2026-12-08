<template>
  <FlotoContentLoader :loading="projectLoading" skeleton="form">
    <FormConsumer
      ref="formRef"
      :form-fields="customFormFields"
      :module-name="moduleName"
      :model-value="processedValue"
      :with-submit="withSubmit"
      validate-archived-value
      allow-field-mapping
      :avoid-default-value="avoidDefaultValue"
      @change="$emit('change', $event)"
      @submit="handleFormSubmitted"
    >
      <template #submit>
        <span />
      </template>
      <template #reset>
        <span />
      </template>
    </FormConsumer>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useFormComputed } from '@/state/form/helpers'
import { useAuthComputed } from '@/state/auth/helpers'
import { useInitFormStores } from '@/composables/useInitFormStores'
import { flattenFields } from '@/data/form'
import FormConsumer from '@/components/form-consumer.vue'
import { getFieldByRequesterAccess } from '@/modules/support-portal/helpers/field-access'

defineOptions({
  name: 'ProjectForm',
})

// Props
const props = defineProps({
  useTemplate: { type: Boolean, default: false },
  useEndDate: { type: Boolean, default: true },
  moduleName: { type: String, required: true },
  withSubmit: { type: Boolean, required: true },
  avoidDefaultValue: { type: Boolean, default: false },
  isCloning: { type: Boolean, default: false },
  value: {
    type: Object,
    default: () => ({}),
  },
})

// Emits
const emit = defineEmits(['change', 'submit'])

// Composables
const { t, tc } = useI18n()
const formComputed = useFormComputed()
const initFormStores = useInitFormStores()
const { isPortalLogin, user } = useAuthComputed()

// Template refs
const formRef = ref(null)

// Process value to clear attachment fields when cloning
const processedValue = computed(() => {
  if (!props.isCloning || !props.value) {
    return props.value
  }

  // Get all attachment fields
  const formFields = formComputed[`${props.moduleName}Fields`]({})
  const allFields = flattenFields(formFields)
  const attachmentFields = allFields.filter((field) => field.inputType === 'upload')

  // Create processed value with cleared attachments
  const processed = {
    ...props.value,
    fieldValueDetails: { ...(props.value.fieldValueDetails || {}) },
  }

  // Clear attachment fields
  attachmentFields.forEach((field) => {
    if (field.id) {
      // Clear from fieldValueDetails
      processed.fieldValueDetails[field.id] = []
      // Clear from root level if exists
      if (Array.isArray(processed[field.id])) {
        processed[field.id] = []
      }
    }
  })

  return processed
})

// Computed properties - combine store loading with local loading
const projectLoading = computed(() => formComputed[`${props.moduleName}Loading`].value)
const customFormFields = computed(() => {
  let fields = formComputed[`${props.moduleName}Fields`]({
    exclude: [
      ...(props.useTemplate ? [] : ['template']),
      ...(props.useEndDate ? [] : ['end_date']),
      // ...(props.useAttachment ? [] : ['attachment']),
    ],
  })

  if (isPortalLogin.value) {
    fields = getFieldByRequesterAccess(
      formComputed[`${props.moduleName}PortalEditableFields`]({
        exclude: [
          ...(props.useTemplate ? [] : ['template']),
          ...(props.useEndDate ? [] : ['end_date']),
          // ...(props.useAttachment ? [] : ['attachment']),
        ],
      }),
      user.value
    )
  }
  return fields
})

// Methods
const handleFormSubmitted = (data, fieldRulesState) => {
  emit('submit', data)
}

const submit = () => {
  formRef.value?.submit()
}

// Expose methods for parent component
defineExpose({
  submit,
})

// Ensure form data is loaded when component mounts
onMounted(async () => {
  try {
    projectLoading.value = true
    // Fetch form data for the project module if not already loaded
    await initFormStores(props.moduleName)
  } catch (error) {
    // Handle error in future if needed
  } finally {
    projectLoading.value = false
  }
})
</script>
