<template>
  <FlotoContentLoader :loading="loading">
    <MRow :gutter="0" class="px-4">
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
  getLineAppConfigApi,
  updateLineAppConfigApi,
} from '@/modules/it-infrastructure/api/ai-bot-api'

defineOptions({ name: 'LineAppConfig' })

const props = defineProps({
  componentKey: { type: String },
})

const { t, __t } = useI18n()
const { getModuleRoute } = useModules()

const switchSize = 'small'
const loading = ref(true)
const processing = ref(false)
const formData = ref({})
const clientId = ref('')

// created logic
getLineAppConfigApi().then((data) => {
  clientId.value = data.clientId
  formData.value = data
  loading.value = false
})

function handleSubmit() {
  processing.value = true
  updateLineAppConfigApi(formData.value)
    .then((data) => {
      clientId.value = data.clientId
      formData.value = data
    })
    .finally(() => (processing.value = false))
}
</script>
