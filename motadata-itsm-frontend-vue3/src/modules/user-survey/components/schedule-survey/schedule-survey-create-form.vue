<template>
  <FlotoForm ref="formRef" class="flex flex-col flex-1" @submit="handleSubmit">
    <MDivider class="mt-0" />
    <ScheduleForm :is-schedule-survey="true" :model-value="formData.flotoSchedule" />
    <h5>{{ t('survey_details') }}</h5>
    <div class="-mx-2">
      <UserSurveyForm
        :form-data="formData"
        :allowed-fields="[
          'displayName',
          'description',
          'serviceCatalogId',
          'owner',
          'departmentId',
          'locationId',
          'tags',
          'validityDays',
          'audienceCount',
        ]"
      />
    </div>
    <template v-slot:submit>
      <span />
    </template>
  </FlotoForm>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { errorToast } from '@motadata/ui'
import ScheduleForm from '@/modules/auto-ticket-create/components/schedule-form.vue'
import UserSurveyForm from '@/modules/user-survey/components/user-survey-form.vue'

defineOptions({ name: 'ScheduleSurveyCreateForm' })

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

const { t } = useI18n()
const { tenantPrefrences } = usePreferenceComputed()

const formRef = ref(null)
const formData = ref({
  externalEmails: [],
  ...props.defaultValue,
  totalAudience: 0,
})

function submit() {
  formRef.value.submit()
}

function handleSubmit() {
  if (
    formData.value.id &&
    formData.value.totalAudience < tenantPrefrences.value.minAudienceSize.value
  ) {
    errorToast(
      t('validate_audience_count', {
        count: formData.value.totalAudience,
        minSize: tenantPrefrences.value.minAudienceSize.value,
      })
    )
    return
  }
  emit('submit', formData.value)
}

defineExpose({ submit })
</script>
