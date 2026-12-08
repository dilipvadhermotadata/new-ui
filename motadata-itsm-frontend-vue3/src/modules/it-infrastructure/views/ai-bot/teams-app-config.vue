<template>
  <FlotoContentLoader :loading="loading">
    <MRow :gutter="0">
      <MCol :size="6" auto-size>
        <FlotoForm layout="vertical" @submit="handleSubmit">
          <FlotoFormItem :label="__t('enabled')">
            <MSwitch
              id="slack-app-enabled"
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
            id="client-id-input"
            v-model="formData.clientId"
            :placeholder="__t('client_id')"
            rules="required"
            :label="__t('client_id')"
          />
          <FlotoFormItem
            v-if="formData.enabled"
            id="tenant-id-input"
            v-model="formData.tenantId"
            :placeholder="__t('tenant_id')"
            :label="__t('tenant_id')"
          />
          <PasswordInput
            v-if="formData.enabled"
            id="password-input"
            v-model="formData.password"
            :label="t('password')"
            rules="required"
            :placeholder="t('password')"
          />
          <FlotoFormItem v-if="formData.enabled" :label="tc('attachment', 2)">
            <FlotoAttachment
              v-model="formData.fileAttachments"
              :max-files="1"
              ignore-preference-validation
            />
          </FlotoFormItem>
          <MDivider />
          <template v-slot:submit>
            <div class="flex justify-end">
              <FlotoDownloadLink
                v-if="formData.fileAttachments && formData.fileAttachments.length"
                :file-name="formData.fileAttachments[0].realName"
                :url="`/download/file/${formData.fileAttachments[0].refFileName}`"
              >
                <template v-slot:trigger="{ downloading }">
                  <MButton class="my-2 mx-2" variant="default" :loading="downloading">
                    <MIcon v-if="!downloading" name="download" class="mb-1" />
                    {{ tc('download_app') }}
                  </MButton>
                </template>
              </FlotoDownloadLink>
              <MButton id="update-btn" class="my-2" type="submit" :loading="processing">
                {{ t('update') }}
              </MButton>
              <FlotoLink
                id="cancel-btn"
                class="my-2"
                :to="getModuleRoute('admin')"
                as-button
                variant="default"
              >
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
  getTeamsAppConfigApi,
  updateTeamsAppConfigApi,
} from '@/modules/it-infrastructure/api/ai-bot-api'
import PasswordInput from '@/components/password-input.vue'

defineOptions({ name: 'TeamsAppConfig' })

const { t, tc, __t } = useI18n()
const { getModuleRoute } = useModules()

const switchSize = 'small'
const loading = ref(true)
const processing = ref(false)
const formData = ref({})

// created logic
getTeamsAppConfigApi().then((data) => {
  formData.value = data
  loading.value = false
})

function handleSubmit() {
  processing.value = true
  updateTeamsAppConfigApi(formData.value)
    .then((data) => {
      formData.value = data
    })
    .finally(() => (processing.value = false))
}
</script>
