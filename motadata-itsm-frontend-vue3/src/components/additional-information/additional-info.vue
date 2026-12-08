<template>
  <component
    :is="useFormHelpterProvider || runsReadOnlyScripts ? FormHelperProvider : 'div'"
    :read-only="runsReadOnlyScripts || undefined"
  >
    <FormConsumer
      v-if="formFields.length"
      ref="formConsumerRef"
      :model-value="resource"
      :form-fields="visibleFormFields"
      :disabled="disabled"
      :avoid-default-value="true"
      :apply-form-rules="isFormRulesAvailable"
      :focus-event-brodcast="false"
      v-bind="$attrs"
      class="w-full"
      @submit="handleFormSubmitted"
    >
      <!-- No actions of our own: hosts render Update where it belongs for them
           (inline, or in a modal footer) and drive it through submit() below.
           Both slots need real content — FormConsumer falls back to its own
           Create/Cancel pair otherwise. -->
      <template #submit>
        <span />
      </template>
      <template #reset>
        <span />
      </template>
    </FormConsumer>
  </component>
</template>

<script setup>
import { ref, computed } from 'vue'
import { pick } from 'lodash-es'
import FormConsumer from '@components/form-consumer.vue'
import {
  getFieldIds,
  filterFieldsByTitle,
  filterFieldsByValueFilter,
  countLeafFields,
  applyCustomFieldPin,
  hasChangedValues,
} from '@data/form'
import { selectCustomFields } from './select-custom-fields'
import FormHelperProvider from '@components/form-helper/form-helper-provider.vue'
import constants from '@/constants'
import { useAuthComputed } from '@/state/auth/helpers'
import { useFormComputed } from '@/state/form/helpers'
import { useCustomFieldPin } from '@/composables/useCustomFieldPin'

defineOptions({ name: 'AdditionalInfo' })

// Define props
const props = defineProps({
  disabled: { type: Boolean, default: false },
  isApproval: { type: Boolean, default: false },
  moduleName: { type: String, required: true },
  stage: { type: String, default: undefined },
  resource: { type: Object, required: true },
  updateFn: { type: Function, required: true },
  isFormRulesAvailable: { type: Boolean, default: false },
  useFormHelpterProvider: { type: Boolean, default: false },
  // Free-text filter over field titles. Purely a RENDER filter — `formFields`
  // below stays whole so submit still picks every editable field, not just the
  // ones a search happened to leave on screen.
  searchQuery: { type: String, default: '' },
  // Sidebar field filter (useFieldFilter): 'all' | 'empty' | 'filled' | 'required'.
  fieldFilter: { type: String, default: 'all' },
  // Overrides the "is this field required" test, e.g. to fold in form rules.
  isFieldRequiredFn: { type: Function, default: undefined },
})

// Define reactive state
const updating = ref(false)
const formConsumerRef = ref(null)
const customFieldPin = useCustomFieldPin()

const { isPortalLogin, user } = useAuthComputed()
const formComputed = useFormComputed()

// Computed properties
const formFields = computed(() => {
  const fieldsGetter = formComputed[`${props.moduleName}Fields`]
  if (!fieldsGetter) {
    throw new Error(`given module ${props.moduleName} is not found in store`)
  }
  return selectCustomFields({
    moduleName: props.moduleName,
    fieldsGetter,
    isPortal: isPortalLogin.value,
    user: user.value,
    isApproval: props.isApproval,
    stage: props.stage,
    resource: props.resource,
  })
})

// Safe to filter for display only: FormConsumer seeds its formData from the
// whole resource, not from the rendered field list, so a hidden field keeps its
// value and submits unchanged.
const visibleFormFields = computed(() =>
  applyCustomFieldPin(
    filterFieldsByValueFilter(
      filterFieldsByTitle(formFields.value, props.searchQuery),
      props.fieldFilter,
      props.resource,
      props.isFieldRequiredFn
    ),
    customFieldPin
  )
)

// A disabled form never binds the script helper, so on-load scripts (e.g. localized
// option labels) would not run here; a read-only helper lets them relabel options only.
const runsReadOnlyScripts = computed(() => props.disabled && props.isFormRulesAvailable)

// Methods
const handleFormSubmitted = async (data) => {
  updating.value = true
  try {
    const fieldIds = getFieldIds(formFields.value)
    const updateData = pick(data, fieldIds)
    await props.updateFn(updateData)
  } finally {
    updating.value = false
  }
}

// The only way to submit: hosts own the Update trigger. Still the form's own
// submit, so validation and form rules run exactly as before.
const submit = () => formConsumerRef.value?.submit?.()

// Marks errors without submitting, so a host can check several forms before
// collecting any; resolves a boolean because FlotoForm's validate() rejects on invalid.
const validate = () =>
  Promise.resolve(formConsumerRef.value?.formRef?.validate?.() ?? true).then(
    () => true,
    () => false
  )

// Nothing renders without fields — hosts use this to hide their Update too.
const hasFields = computed(() => formFields.value.length > 0)

// Lets a host saving this with other fields leave an untouched form out of the payload.
const dirty = computed(() =>
  hasChangedValues(formConsumerRef.value?.formValue, props.resource, getFieldIds(formFields.value))
)

// For a host that wants to report "showing N of M" while searching.
const visibleFieldCount = computed(() => countLeafFields(visibleFormFields.value))
const totalFieldCount = computed(() => countLeafFields(formFields.value))

defineExpose({
  submit,
  validate,
  updating,
  hasFields,
  dirty,
  visibleFieldCount,
  totalFieldCount,
})
</script>
