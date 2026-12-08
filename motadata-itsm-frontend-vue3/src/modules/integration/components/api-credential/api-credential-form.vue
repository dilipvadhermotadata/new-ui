<template>
  <MRow :gutter="0">
    <MCol :lg="12" :sm="12" auto-size>
      <MRow :gutter="0">
        <MCol :size="6" class="pr-2">
          <FlotoFormItem
            id="name-input"
            v-model="formData.name"
            :disabled="disabled"
            :placeholder="t('name')"
            rules="required|short_text"
            :label="t('name')"
          />
        </MCol>
      </MRow>
      <MRow>
        <MCol :size="12">
          <FlotoFormItem id="credential-type-input" :label="tc('credential_type')">
            <MRadioGroup
              v-model="formData.apiAuthType"
              :options="apiAuthTypeOptionsList"
              :disabled="Boolean(formData.id)"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <BasicAuthForm v-if="formData.apiAuthType === 'basic_auth'" :model-value="formData" />
      <OAuthForm
        v-if="formData.apiAuthType === 'oauth'"
        :model-value="formData"
        :oauth-url="oauthUrl"
      />
      <ApiKeyForm
        v-if="formData.apiAuthType === 'api_key'"
        :model-value="formData.apiKeyValueMap"
      />
      <MRow>
        <MCol :size="6" class="pr-2">
          <FlotoFormItem id="proxy-server-picker" :label="tc('proxy_server')">
            <ProxyServerPicker
              v-model="formData.proxyConfigId"
              as-input
              searchable
              :placeholder="tc('proxy_server')"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <FlotoFormItem
        id="description-input"
        v-model="formData.description"
        :placeholder="t('description_instruction')"
        :label="t('description')"
        :rows="2"
        type="textarea"
      />
    </MCol>
  </MRow>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { apiAuthTypeOptions } from './option-map'
import BasicAuthForm from './basic-auth-form.vue'
import ApiKeyForm from './api-key-form.vue'
import OAuthForm from './oauth-form.vue'
import ProxyServerPicker from '@components/data-picker/proxy-server-picker.vue'

defineOptions({ name: 'ApiCredentialForm' })

const { t, tc } = useI18n()

const props = defineProps({
  formData: { type: Object, required: true },
  resetForm: { type: Function, required: true },
  oauthUrl: { type: String, required: true },
})

const apiAuthTypeOptionsList = apiAuthTypeOptions()

const disabled = computed(() => {
  if (props.formData.id && !props.formData.canEdit) {
    return true
  }
  return false
})
</script>
