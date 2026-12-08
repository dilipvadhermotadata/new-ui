<template>
  <FlotoContentLoader :loading="currentLoading" skeleton="form">
    <FlotoForm ref="formRef" @submit="handleSubmit">
      <FlotoFormItem
        id="schedule-name-input"
        v-model="formData.name"
        auto-focus
        :label="t('schedule_name')"
        :placeholder="t('schedule_name')"
        rules="required|short_text"
      />
      <ScheduleForm v-model="formData.flotoSchedule">
        <template #additional-form-item>
          <MCol :size="6">
            <FlotoFormItem
              id="notify-before-picker"
              :label="tc('notify_before')"
              :model-value="formData.notifyBefore"
              :rules="notifyBeforeHoursValidations"
              :validation-label="
                t('notify_before_value', { value: tc(formData.notifyBeforeHoursTimeUnit, 2) })
              "
            >
              <FlotoEstimatedTimePicker
                v-model="formData.notifyBefore"
                :allowed-units="['hours', 'minutes']"
                v-model:timeUnit="formData.notifyBeforeHoursTimeUnit"
                as-input
              />
            </FlotoFormItem>
          </MCol>
        </template>
      </ScheduleForm>
      <h5 class="ml-1">{{ __tc('incident_detail', 2) }}</h5>
      <div class="-mx-2">
        <FormConsumer
          v-if="customFields.length"
          :show-load-indicator="false"
          :model-value="formData"
          :module-name="moduleName"
          :form-fields="customFields"
          :avoid-default-value="avoidDefaultValue"
          :with-submit="false"
          @requesterIdSelected="handleRequesterIdSelected"
          @change="handleChange"
        />
      </div>
      <template #submit>
        <span />
      </template>
    </FlotoForm>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useFormComputed } from '@/state/form/helpers'
import { useInitFormStores } from '@/composables/useInitFormStores'
import FormConsumer from '@components/form-consumer.vue'
import ScheduleForm from './schedule-form.vue'
import { getValidationRulesForEstimatedTime } from '@components/task/utils.js'

defineOptions({ name: 'AutoTicketCreateForm' })

const { t, tc, __t, __tc } = useI18n()
const formComputed = useFormComputed()
const initFormStores = useInitFormStores()

const props = defineProps({
  moduleName: { type: String, required: true },
  processing: { type: Boolean, required: true },
  avoidDefaultValue: { type: Boolean, required: true },
  defaultValue: {
    type: Object,
    default() {
      return {}
    },
  },
})

const emit = defineEmits(['submit'])

const formRef = ref(null)

// Initialize form stores (fetches form fields, priorities, etc.)
initFormStores(props.moduleName)

const formData = ref({
  ...props.defaultValue,
  flotoSchedule: {
    monthlyScheduleType: 'date',
    ...(props.defaultValue.flotoSchedule || {}),
  },
  notifyBeforeHoursTimeUnit: props.defaultValue.notifyBeforeHoursTimeUnit
    ? props.defaultValue.notifyBeforeHoursTimeUnit
    : 'hours',
})

const notifyBeforeHoursValidations = computed(() => {
  const validations = {
    ...getValidationRulesForEstimatedTime(formData.value.notifyBeforeHoursTimeUnit),
  }
  return validations
})

const currentLoading = computed(() => {
  return formComputed[`${props.moduleName}Loading`]?.value
})

const customFields = computed(() => {
  const fieldsFn = formComputed[`${props.moduleName}Fields`]
  if (!fieldsFn) {
    throw new Error(`Fields Not found for module ${props.moduleName}`)
  }
  return fieldsFn({
    exclude: [
      'template',
      'attachment',
      'due_by',
      'start_date',
      'end_date',
      'technicianid',
      'ccemail',
      'api',
    ],
    excludeEmptySection: false,
  }).map((f) => ({
    ...f,
    fields: f.fields.map((sf) => ({ ...sf, required: false })),
    required: ['requester', 'subject'].indexOf(f.inputType) >= 0 ? f.required : false,
    inputType: ['requester'].indexOf(f.inputType) >= 0 ? 'requesterid' : f.inputType,
    paramName: ['requester'].indexOf(f.inputType) >= 0 ? 'requesterId' : f.paramName,
  }))
})

function handleSubmit() {
  emit('submit', formData.value)
}

function handleChange(c) {
  formData.value = {
    ...formData.value,
    ...c,
  }
}

function handleRequesterIdSelected(requester) {
  setTimeout(() => {
    handleChange({
      requester: requester.name,
      requesterId: requester.id,
    })
  }, 200)
}

function submit() {
  formRef.value.submit()
}

defineExpose({ submit, currentLoading })
</script>
