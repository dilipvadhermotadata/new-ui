<template>
  <FlotoContentLoader :loading="loading">
    <MRow :gutter="0">
      <MCol :size="6" auto-size>
        <FlotoForm layout="vertical" @submit="handleSubmit">
          <FlotoFormItem :label="__t('enabled')">
            <MSwitch
              id="telegram-app-enabled"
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
            :placeholder="__t('client_id')"
            :label="__t('client_id')"
            rules="required"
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
              <MButton
                v-if="clientId && formData.enabled"
                class="my-2 mx-1 inline-flex items-center whitespace-nowrap"
                variant="default"
                @click="getTelegramAppInstallLink"
              >
                <img
                  loading="lazy"
                  src="/images/telegram-icon.png"
                  width="20"
                  height="20"
                  class="rounded-full"
                  style="display: inline-block"
                />
                <span class="mx-2">{{ tc('telegram') }}</span>
              </MButton>
              <MButton id="update-btn" class="my-2 mx-1" type="submit" :loading="processing">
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
import { useAuthComputed } from '@/state/auth/helpers'
import {
  getTelegramAppConfigApi,
  updateTelegramAppConfigApi,
} from '@/modules/it-infrastructure/api/ai-bot-api'
import {
  getTelegramFromTicketApi,
  updateTelegramFromTicketApi,
} from '@/modules/it-infrastructure/api/telegram-from-ticket-api.js'

defineOptions({ name: 'TelegramAppConfig' })

const props = defineProps({
  componentKey: { type: String, required: true },
})

const { t, tc, __t } = useI18n()
const { getModuleRoute } = useModules()
const { accessToken } = useAuthComputed()

const switchSize = 'small'
const loading = ref(true)
const processing = ref(false)
const formData = ref({})
const clientId = ref('')

// created logic
const apiGet =
  props.componentKey === 'aiBot' ? getTelegramAppConfigApi() : getTelegramFromTicketApi()
apiGet.then((data) => {
  clientId.value = data.clientId
  formData.value = data
  loading.value = false
})

function handleSubmit() {
  processing.value = true
  const apiUpdate =
    props.componentKey === 'aiBot'
      ? updateTelegramAppConfigApi(formData.value)
      : updateTelegramFromTicketApi(formData.value)
  apiUpdate.then((data) => {
    clientId.value = data.clientId
    formData.value = data
  })
  processing.value = false
}

function getTelegramAppInstallLink() {
  if (accessToken.value) {
    if (props.componentKey === 'aiBot') {
      window.open(`/api/telegram/install?mid=${accessToken.value}`, '__blank')
    } else if (props.componentKey === 'messagingApp') {
      window.open(`/api/telegram/request/install?mid=${accessToken.value}`, '__blank')
    }
  }
}
</script>
