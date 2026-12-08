<template>
  <FlotoContentLoader :loading="loading">
    <MRow :gutter="0" class="px-4">
      <MCol :size="6" auto-size>
        <FlotoForm layout="vertical" @submit="handleSubmit">
          <FlotoFormItem :label="tc('enabled')">
            <MSwitch
              id="viber-app-enabled"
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
            id="name-input"
            v-model="formData.name"
            :placeholder="tc('name')"
            rules="required"
            :label="tc('name')"
          />
          <FlotoFormItem
            v-if="formData.enabled"
            id="client-id-input"
            v-model="formData.clientId"
            :placeholder="tc('client_id')"
            rules="required"
            :label="tc('client_id')"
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
              <a v-if="formData.enabled && clientId" class="mx-1">
                <MButton
                  class="mt-2 !inline-flex !items-center !whitespace-nowrap"
                  variant="default"
                  @click="getViberAppInstallLink"
                >
                  <img loading="lazy" src="/images/viber.png" width="20px" height="20px" />
                  <span class="mx-2">{{ tc('viber') }}</span>
                </MButton>
              </a>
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
import { useAuthComputed } from '@/state/auth/helpers'
import {
  getViberAppConfigApi,
  updateViberAppConfigApi,
} from '@/modules/it-infrastructure/api/ai-bot-api'

defineOptions({ name: 'ViberAppConfig' })

const { t, tc, __t } = useI18n()
const { getModuleRoute } = useModules()
const { accessToken } = useAuthComputed()

const switchSize = 'small'
const loading = ref(true)
const processing = ref(false)
const formData = ref({})
const clientId = ref('')

// created logic
getViberAppConfigApi().then((data) => {
  clientId.value = data.clientId
  formData.value = data
  loading.value = false
})

function handleSubmit() {
  processing.value = true
  updateViberAppConfigApi(formData.value)
    .then((data) => {
      formData.value = data
      clientId.value = data.clientId
    })
    .finally(() => (processing.value = false))
}

function getViberAppInstallLink() {
  if (accessToken.value) {
    window.open(`/api/viber?mid=${accessToken.value}`, '__blank')
  }
}
</script>
