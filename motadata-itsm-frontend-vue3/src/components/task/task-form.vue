<template>
  <FlotoContentLoader :loading="taskFormLoading" :height="600">
    <component :is="useFormHelpterProvider ? FormHelperProvider : 'div'">
      <FormConsumer
        ref="formRef"
        :form-fields="allCustomFormFields"
        :module-name="Constants.TASK"
        :model-value="modelValue"
        :with-submit="withSubmit"
        :avoid-default-value="avoidDefaultValue"
        :apply-form-rules="formRulesSupportedModules.indexOf(Constants.TASK) >= 0 && applyFormRules"
        :defalut-task-type-system-name="getParam('taskType')"
        @change="emit('update:modelValue', $event)"
        @reset-form="emit('reset-form', $event)"
        @submit="handleFormSubmitted"
      >
        <template v-slot:submit>
          <span />
        </template>
        <template v-slot:reset>
          <span />
        </template>
      </FormConsumer>
    </component>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import SortBy from 'lodash/sortBy'
import Pick from 'lodash/pick'
import FormConsumer from '@components/form-consumer.vue'
import FormHelperProvider from '@components/form-helper/form-helper-provider.vue'
import { formRulesSupportedModules } from '@data/form-rules'
import { getFieldByRequesterAccess } from '@modules/support-portal/helpers/field-access'
import { useFormComputed } from '@/state/form'
import { useInitFormStores } from '@/composables/useInitFormStores'
import { usePreferenceComputed } from '@/state/preference'
import { useAuthComputed } from '@/state/auth/helpers'
import { useLicenseComputed } from '@/state/license'
import Constants from '@constants'
const route = useRoute()

// Get state from history.state (passed via router.push with state option)
const historyState = window.history.state || {}

// Helper to get value from state first, then fallback to query
const getParam = (key) => {
  return historyState[key] ?? route.query[key]
}

const props = defineProps({
  useEstimatedTime: { type: Boolean, default: false },
  useTaskDuration: { type: Boolean, default: false },
  useTaskCompletion: { type: Boolean, default: false },
  useStatus: { type: Boolean, default: true },
  useStartTime: { type: Boolean, default: true },
  useEndTime: { type: Boolean, default: true },
  useFormHelpterProvider: { type: Boolean, default: true },
  moduleName: {
    type: String,
    default: undefined,
  },
  withSubmit: { type: Boolean, required: true },
  avoidDefaultValue: { type: Boolean, default: false },
  modelValue: {
    type: Object,
    default() {
      return {}
    },
  },
  exclude: {
    type: Array,
    default() {
      return []
    },
  },
  additionalCustomFormFields: {
    type: Array,
    default() {
      return []
    },
  },
  resetForm: { type: Function, required: true },
  applyFormRules: { type: Boolean, default: true },
})

const emit = defineEmits(['update:modelValue', 'reset-form', 'submit'])

// Refs
const formRef = ref(null)
const { taskFields, taskPortalEditableFields, taskLoading } = useFormComputed()
const initFormStores = useInitFormStores()
const { isPortalLogin, user } = useAuthComputed()
const { hasProjectRequesterLicense } = useLicenseComputed()

const taskFormLoading = computed(() => taskLoading.value)

watch(
  taskFormLoading,
  (newValue, prevValue) => {
    emit('data-fetching', newValue)
  },
  { immediate: true }
)

// Computed properties
const customFormFields = computed(() => {
  let allFields = taskFields({
    exclude: [
      ...(props.useEstimatedTime ? [] : ['estimated_time']),
      ...(props.useTaskDuration ? [] : ['task_duration']),
      ...(props.useTaskCompletion ? [] : ['task_completion']),
      ...(props.useStatus ? [] : ['status']),
      ...(props.useStartTime ? [] : ['start_time']),
      ...(props.useEndTime ? [] : ['end_time']),
    ],
  })

  if (isPortalLogin.value) {
    allFields = getFieldByRequesterAccess(
      taskPortalEditableFields({
        exclude: [
          ...(props.useEstimatedTime ? [] : ['estimated_time']),
          ...(props.useTaskDuration ? [] : ['task_duration']),
          ...(props.useTaskCompletion ? [] : ['task_completion']),
          ...(props.useStatus ? [] : ['status']),
          ...(props.useStartTime ? [] : ['start_time']),
          ...(props.useEndTime ? [] : ['end_time']),
        ],
      }),
      user.value
    )
  }

  const moduleName = getParam('moduleName') || getParam('refModel')
  if (moduleName === Constants.PROJECT && hasProjectRequesterLicense.value) {
    allFields = allFields.map((field) => {
      if (field.inputType === 'technician_group') {
        field.inputType = 'group'
      }
      if (field.inputType === 'technician' && field.paramName === 'technicianId') {
        field.inputType = 'requesterid'
      }
      return field
    })
  }

  return allFields
})

const allCustomFormFields = computed(() => {
  if (props.additionalCustomFormFields.length) {
    return SortBy([...customFormFields.value, ...props.additionalCustomFormFields], 'order')
  }
  return customFormFields.value
})

// Methods
const handleFormSubmitted = (data) => {
  emit('submit', {
    ...data,
  })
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
    // Fetch form data for the current module if not already loaded
    await initFormStores(Constants.TASK)
  } catch (error) {
    return
  }
})
</script>
