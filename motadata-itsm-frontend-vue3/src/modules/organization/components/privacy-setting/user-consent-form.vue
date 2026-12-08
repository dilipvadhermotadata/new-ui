<template>
  <FlotoContentLoader :loading="loading" skeleton="form">
    <MRow>
      <MCol :size="6">
        <FlotoForm layout="vertical" @submit="handleSubmit">
          <MRow>
            <MCol>
              <FlotoFormItem id="enabled" :label="tc('enable_user_consent')">
                <MSwitch
                  :checked="formData.enabled"
                  size="small"
                  class="mr-2"
                  @change="(val) => (formData.enabled = val)"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <template v-if="formData.enabled">
            <MRow>
              <MCol>
                <FlotoFormItem
                  id="consentType"
                  v-model="formData.consentType"
                  rules="required"
                  :validation-label="tc('type')"
                >
                  <MRadioGroup
                    v-model="formData.consentType"
                    as-button
                    :options="consentTypeOptions"
                  />
                </FlotoFormItem>
              </MCol>
            </MRow>
            <MRow v-if="formData.consentType === 'url'">
              <MCol :size="6">
                <FlotoFormItem
                  id="consentURL-input"
                  v-model="formData.consentURL"
                  :label="tc('url')"
                  rules="required|custom_url|url|max:255"
                  as-input
                />
              </MCol>
            </MRow>
            <MRow v-if="formData.consentType === 'attachment'">
              <MCol :size="6">
                <FlotoFormItem
                  id="consentAttachment-input"
                  v-model="formData.consentAttachment"
                  :label="tc('attachment')"
                  rules="required"
                >
                  <FlotoAttachment
                    v-model="formData.consentAttachment"
                    :max-files="1"
                    :show-upload-list="true"
                    use-public-api
                    ignore-preference-validation
                    :allowed-extensions="['pdf', 'doc', 'docx']"
                  />
                </FlotoFormItem>
              </MCol>
            </MRow>
            <MRow>
              <MCol>
                <FlotoFormItem
                  id="enforceConsentOnUpdate"
                  :label="tc('enforce_user_consent_on_privacy_policy_update')"
                >
                  <MSwitch
                    :checked="formData.enforceConsentOnUpdate"
                    size="small"
                    class="mr-2"
                    @change="(val) => (formData.enforceConsentOnUpdate = val)"
                  />
                </FlotoFormItem>
              </MCol>
            </MRow>
          </template>
          <MDivider />
          <template v-slot:submit>
            <div class="flex justify-end mb-2">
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
import { ref, reactive } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import { getUserConsentApi, updateUserConsentApi } from '../../privacy-setting-api'

defineOptions({ name: 'UserConsentForm' })

const { t, tc } = useI18n()
const { getModuleRoute } = useModules()

const loading = ref(false)
const processing = ref(false)
const formData = reactive({})

const consentTypeOptions = [
  {
    text: tc('url'),
    value: 'url',
  },
  {
    text: tc('attachment'),
    value: 'attachment',
  },
]

function getUserConsent() {
  return getUserConsentApi().then((data) => {
    Object.assign(formData, data)
    formData.consentType = formData.consentType || 'url'
    loading.value = false
  })
}

function handleSubmit() {
  processing.value = true
  updateUserConsentApi(formData)
    .then((data) => {
      Object.assign(formData, data)
      getUserConsent()
    })
    .finally(() => (processing.value = false))
    .catch(() => {
      getUserConsent()
    })
}

getUserConsent()
</script>
