<template>
  <FlotoContentLoader :loading="loading">
    <MRow class="px-4 mb-4">
      <MCol :size="6" auto-size>
        <FlotoForm layout="vertical" @submit="handleSubmit">
          <FlotoFormItem :label="__t('enabled')">
            <MSwitch
              id="google-chat-app-enabled"
              :checked="formData.enabled"
              :size="switchSize"
              @change="
                (v) => {
                  formData.enabled = v
                }
              "
            />
          </FlotoFormItem>
          <FlotoFormItem v-if="formData.enabled" :label="__t('allow_notification')">
            <MSwitch
              id="allow-notification-enabled"
              :checked="formData.allowNotification"
              :size="switchSize"
              @change="
                (v) => {
                  formData.allowNotification = v
                }
              "
            />
          </FlotoFormItem>
          <FlotoFormItem
            v-if="formData.enabled"
            id="service-account-detail"
            v-model="formData.serviceAccountDetails"
            :placeholder="__t('service_account_details')"
            :label="__t('service_account_details')"
            rules="required"
          />
          <MDivider />
          <template v-slot:submit>
            <div class="flex justify-end">
              <MButton id="update-btn" type="submit" :loading="processing">
                {{ t('update') }}
              </MButton>
              <FlotoLink id="cancel-btn" :to="getModuleRoute('admin')" as-button variant="default">
                {{ t('cancel') }}
              </FlotoLink>
            </div>
          </template>
        </FlotoForm>
      </MCol>
    </MRow>
  </FlotoContentLoader>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import {
  getGoogleChatAppConfigApi,
  updateGoogleChatAppConfigApi,
} from '@/modules/it-infrastructure/api/ai-bot-api'

defineOptions({ name: 'GoogleChatAppConfig' })

const { t, __t } = useI18n()
const { getModuleRoute } = useModules()

const switchSize = 'small'
const loading = ref(true)
const processing = ref(false)
const formData = ref({
  disabled: false,
  serviceAccountDetails: '',
  allowNotification: false,
})

// created logic
getGoogleChatAppConfigApi().then((data) => {
  formData.value = data
  loading.value = false
})

function handleSubmit() {
  processing.value = true
  updateGoogleChatAppConfigApi(formData.value)
    .then((data) => {
      formData.value = data
    })
    .finally(() => (processing.value = false))
}
</script>
