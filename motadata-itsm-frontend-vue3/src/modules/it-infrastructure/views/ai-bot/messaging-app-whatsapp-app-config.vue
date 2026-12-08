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
          <FlotoFormItem
            v-if="formData.enabled"
            id="client-id-input"
            v-model="formData.clientId"
            :placeholder="tc('client_id')"
            rules="required"
            :label="tc('client_id')"
          />
          <PasswordInput
            v-if="formData.enabled"
            id="password-input"
            v-model="formData.password"
            :label="tc('password')"
            rules="required"
            :placeholder="t('password')"
          />
          <FlotoFormItem
            v-if="formData.enabled"
            id="client-number"
            v-model="formData.clientNumber"
            :placeholder="tc('client_number')"
            rules="required"
            :label="tc('client_number')"
          />
          <MDivider />
          <template v-slot:submit>
            <div class="flex justify-end">
              <MButton id="update-btn" class="my-2" type="submit" :loading="processing">
                {{ tc('update') }}
              </MButton>
              <FlotoLink
                id="cancel-btn"
                class="my-2"
                :to="getModuleRoute('admin')"
                as-button
                variant="default"
              >
                {{ tc('cancel') }}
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
import PasswordInput from '@/components/password-input.vue'
import {
  getMessagingAppWatsappConfigApi,
  updateMessagingAppWhatsappConfigApi,
} from '@/modules/it-infrastructure/api/ai-bot-api.js'

defineOptions({ name: 'MessagingAppWhatsAppConfig' })

const switchSize = 'small'
const { t, tc } = useI18n()
const { getModuleRoute } = useModules()

const loading = ref(true)
const processing = ref(false)
const formData = ref({})

getMessagingAppWatsappConfigApi().then((data) => {
  formData.value = data
  loading.value = false
})

function handleSubmit() {
  processing.value = true
  updateMessagingAppWhatsappConfigApi(formData.value)
    .then((data) => {
      formData.value = data
    })
    .finally(() => (processing.value = false))
}
</script>
