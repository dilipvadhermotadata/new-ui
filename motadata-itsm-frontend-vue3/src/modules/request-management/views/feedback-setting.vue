<template>
  <AdminPage>
    <MRow :gutter="0" class="flex-1">
      <MCol :size="8">
        <FlotoContentLoader :loading="loading">
          <MRow class="px-4">
            <MCol :size="12">
              <h4 class="text-primary">
                {{ __t('send_feedback_on_request_status') }}
              </h4>
              <div class="flex items-center mb-3">
                <MSwitch
                  id="allow-only-one-feedback"
                  :checked="data.allowOnlyOneFeedback"
                  :size="switchSize"
                  @change="updateFeedbackSetting({ allowOnlyOneFeedback: $event })"
                />
                <div class="ml-2">
                  {{ t('allow_only_one_feedback') }}
                </div>
              </div>
              <div class="flex items-center mb-3">
                <MSwitch
                  id="resolved"
                  :checked="data.sendOnResolved"
                  :size="switchSize"
                  @change="updateFeedbackSetting({ sendOnResolved: $event })"
                />
                <div class="ml-2">
                  {{ t('resolved') }}
                </div>
              </div>
              <div class="flex items-center">
                <MSwitch
                  id="send-on-closed"
                  :checked="data.sendOnClosed"
                  :size="switchSize"
                  @change="updateFeedbackSetting({ sendOnClosed: $event })"
                />
                <div class="ml-2">
                  {{ t('closed') }}
                </div>
              </div>
            </MCol>
            <MCol :size="12">
              <MDivider />
            </MCol>
            <MCol>
              <h4 class="text-primary">
                {{ __t('send_feedback_manually') }}
              </h4>
              <div class="flex items-center">
                <MSwitch
                  id="send-feedback-manually"
                  :checked="data.sendManually"
                  :size="switchSize"
                  @change="updateFeedbackSetting({ sendManually: $event })"
                />
              </div>
            </MCol>
          </MRow>
        </FlotoContentLoader>
      </MCol>
    </MRow>
  </AdminPage>
</template>

<script setup>
import { ref } from 'vue'
import api from '@api'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'FeedbackSetting' })

const { t, tc, __t } = useI18n()

const switchSize = 'small'

const transformFeedbackSetting = (f) => {
  return {
    id: f.id,
    sendOnResolved: f.sendOnResolved,
    sendOnClosed: f.sendOnClosed,
    sendManually: f.sendManually,
    allowOnlyOneFeedback: f.allowOnlyOneFeedback,
  }
}

const transformFeedbackSettingForServer = (f) => {
  return {
    sendOnResolved: f.sendOnResolved,
    sendOnClosed: f.sendOnClosed,
    sendManually: f.sendManually,
    allowOnlyOneFeedback: f.allowOnlyOneFeedback,
  }
}

const loading = ref(true)
const data = ref({})

api.get('/feedbacksetting').then((response) => {
  data.value = transformFeedbackSetting(response)
  loading.value = false
})

function updateFeedbackSetting(feedback) {
  api
    .patch('/feedbacksetting', transformFeedbackSettingForServer({ ...feedback }), {
      message: t('saved_successfully', {
        resource: tc('feedback_setting', 2),
      }),
    })
    .then((response) => {
      data.value = transformFeedbackSetting(response)
    })
}
</script>
