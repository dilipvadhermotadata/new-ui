<template>
  <FlotoDrawerForm width="50%" :open="open" @cancel="handleClose" @submit="handleSubmit">
    <template v-slot:header>
      {{ t('launch_survey') }}
    </template>
    <MRow class="px-2">
      <MCol :size="12">
        <div class="mb-2 text-neutral-light">
          {{ t('survey_audience_total', { total: formData.totalAudience }) }}
        </div>
        <MRow>
          <MCol :size="6">
            <FlotoFormItem :label="t('requester_group')">
              <FlotoRequesterGroupPicker
                :model-value="defaultSurvey.requesterGroup"
                disabled
                :placeholder="disabled ? '---' : undefined"
                multiple
                as-input
              />
            </FlotoFormItem>
          </MCol>
          <MCol :size="6">
            <FlotoFormItem
              v-if="formData.launchOption === 'launch_on'"
              :model-value="formData.surveyStartDate"
              :label="t('launch_start_date')"
              :wrapper-col="{ xs: 5 }"
              :rules="{
                required: true,
                nonzero: true,
                // eslint-disable-next-line
                min_date: Moment().valueOf(),
              }"
            >
              <FlotoDatePicker v-model="formData.surveyStartDate" :min-date="Moment().valueOf()" />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MRow>
          <MCol :size="12">
            <FlotoFormItem :label="tc('email_plural', 2)">
              <FlotoTagsInput
                :model-value="defaultSurvey.externalEmails"
                type="email"
                :max-visible="1"
                compact
                disabled
                show-empty
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MRow>
          <MCol :size="6">
            <FlotoFormItem :label="tc('launch_option', 2)" :wrapper-col="{ xs: 5 }">
              <MRadioGroup
                v-model="formData.launchOption"
                as-button
                :options="launchOptions"
                :default-value="false"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
      </MCol>
    </MRow>
    <template v-slot:actions="{ submit, hide }">
      <MButton :loading="processing" variant="primary" @click="submit">
        {{ t('update') }}
      </MButton>
      <MButton variant="default" class="ml-2" @click="hide">
        {{ t('cancel') }}
      </MButton>
    </template>
  </FlotoDrawerForm>
</template>

<script setup>
import { ref, watch } from 'vue'
import Moment from 'moment'
import { useI18n } from '@/composables/useI18n'
import { getTenantPrefrencesApi } from '@/modules/organization/tenant-prefrences-api'
import { updateLuanchApi } from '../../user-survey-api'

defineOptions({ name: 'LaunchSurveyForm' })

const props = defineProps({
  defaultSurvey: { type: Object, required: true },
  open: { type: Boolean, default: false },
})

const emit = defineEmits(['close', 'refresh'])

const { t, tc } = useI18n()

const launchOptions = [
  { text: t('launch_on'), value: 'launch_on' },
  { text: t('launch_now'), value: 'launch_now' },
]

const processing = ref(false)
const tenantData = ref({})
const buildFormData = () => ({
  ...props.defaultSurvey,
  launchOption: 'launch_on',
})
const formData = ref(buildFormData())

// The drawer stays mounted under the action menu, so re-seed on every open to
// pick up survey edits (e.g. a changed launch time) made since it was created.
watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      formData.value = buildFormData()
    }
  }
)

function getTenantPreferenceData() {
  getTenantPrefrencesApi().then((data) => {
    tenantData.value = data
  })
}

function handleClose() {
  emit('close')
}

function handleSubmit() {
  processing.value = true
  updateLuanchApi({
    surveyId: formData.value.id,
    launchOption: formData.value.launchOption,
    ...(formData.value.launchOption === 'launch_on'
      ? { surveyStartDate: formData.value.surveyStartDate }
      : {}),
  })
    .then(() => {
      handleClose()
      emit('refresh')
    })
    .finally(() => (processing.value = false))
}

// created
getTenantPreferenceData()
</script>
