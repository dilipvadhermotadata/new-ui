<template>
  <FlotoContentLoader :loading="loading">
    <MRow :gutter="0" class="px-4">
      <MCol :size="6" auto-size>
        <FlotoForm layout="vertical" @submit="handleSubmit">
          <FlotoFormItem :label="tc('enabled')">
            <MSwitch
              id="whatsapp-enabled"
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
            :model-value="formData.phoneId"
            rules="required"
            :label="tc('phone_number_id')"
            class="w-full"
            :placeholder="tc('phone_number_id')"
          >
            <MInputNumber
              id="phone-id-input"
              v-model="formData.phoneId"
              type="number"
              :precision="0"
              :min="0"
            />
          </FlotoFormItem>
          <FlotoFormItem
            v-if="formData.enabled"
            id="access-id-input"
            v-model="formData.accessId"
            :placeholder="tc('access_id')"
            rules="required"
            :label="tc('access_id')"
          />
          <FlotoFormItem v-if="formData.enabled" :label="__t('allow_guest_user')">
            <MSwitch
              id="allow-guest-user-switch"
              :checked="formData.allowGuestUser"
              :size="switchSize"
              @change="
                (v) => {
                  formData.allowGuestUser = v
                }
              "
            />
          </FlotoFormItem>
          <MDivider />
          <template v-slot:submit>
            <div class="flex justify-end">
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
  getWatsappConfigApi,
  updateWhatsappConfigApi,
} from '@/modules/it-infrastructure/api/ai-bot-api'

defineOptions({ name: 'WhatsAppConfig' })

const { t, tc, __t } = useI18n()
const { getModuleRoute } = useModules()

const switchSize = 'small'
const loading = ref(true)
const processing = ref(false)
const formData = ref({})

// created logic
getWatsappConfigApi().then((data) => {
  formData.value = data
  loading.value = false
})

function handleSubmit() {
  processing.value = true
  updateWhatsappConfigApi(formData.value)
    .then((data) => {
      formData.value = data
    })
    .finally(() => (processing.value = false))
}
</script>
