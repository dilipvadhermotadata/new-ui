<template>
  <FlotoDrawerForm width="50%" :open="open" @cancel="handleClose" @submit="handleSubmit">
    <template v-slot:header>
      {{ t('survey_form_notification_template') }}
    </template>
    <UpdateEmailTemplateForm v-model="formData" :module-name="Constants.USER_SURVEY" />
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
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { updateScheduleSurveyApi, updateApi } from '../../user-survey-api'
import UpdateEmailTemplateForm from './update-email-template-form.vue'

defineOptions({ name: 'UpdateEmailTemplateDrawer' })

const props = defineProps({
  userSurvey: { type: Object, required: true },
  moduleName: { type: String, required: true },
  open: { type: Boolean, default: false },
})

const emit = defineEmits(['close'])

const { t } = useI18n()

const processing = ref(false)
const formData = ref(props.userSurvey)

function handleClose() {
  emit('close')
}

function handleSubmit() {
  processing.value = true
  let api = null
  if (props.moduleName === Constants.USER_SURVEY) {
    api = updateApi
  } else {
    api = updateScheduleSurveyApi
  }
  api(
    {
      emailContent: formData.value.emailContent,
      emailSubject: formData.value.emailSubject,
    },
    formData.value.id
  )
    .then(() => handleClose())
    .finally(() => (processing.value = false))
}
</script>
