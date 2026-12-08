<template>
  <FlotoForm ref="formRef" layout="vertical" class="w-full">
    <MRow :gutter="16">
      <MCol :span="12">
        <FlotoFormItem
          :label="t('name')"
          required
          rules="required|short_text"
          v-model="modelValue.name"
        >
          <MInput v-model:value="modelValue.name" size="large" />
        </FlotoFormItem>
      </MCol>
      <MCol :span="12">
        <FlotoFormItem
          :label="t('email')"
          required
          rules="required|email"
          v-model="modelValue.email"
        >
          <MInput v-model:value="modelValue.email" size="large" />
        </FlotoFormItem>
      </MCol>
      <template #submit> </template>
    </MRow>

    <MRow :gutter="16" class="mt-4">
      <MCol :span="12">
        <FlotoFormItem :label="t('email_provider')" required>
          <EmailProviderPicker
            v-model="modelValue.emailProvider"
            v-model:connect-type="modelValue.mapiConnectType"
            :disabled="!isNameAndEmailValid"
            @change="onEmailProviderChange"
          />
        </FlotoFormItem>
      </MCol>
    </MRow>

    <!-- Others Configuration - Only show for "other" provider -->
    <template v-if="modelValue.emailProvider === 'other'">
      <!-- Outgoing and Incoming Email Configuration -->
      <MRow :gutter="16" class="mt-4">
        <MCol :span="24">
          <FlotoFormItem
            :label="t('protocol')"
            v-model="modelValue.outgoing.protocol"
            vid="outgoing-protocol"
          >
            <MInput v-model:value="modelValue.outgoing.protocol" disabled />
          </FlotoFormItem>
          <FlotoFormItem
            :label="t('server')"
            :rules="modelValue.outgoingEnabled ? 'required' : ''"
            v-model="modelValue.outgoing.server"
            vid="outgoing-server"
          >
            <MInput v-model:value="modelValue.outgoing.server" />
          </FlotoFormItem>
          <FlotoFormItem
            :label="t('port')"
            :rules="modelValue.outgoingEnabled ? 'required|nonzero' : ''"
            v-model="modelValue.outgoing.port"
            vid="outgoing-port"
          >
            <MInput v-model:value="modelValue.outgoing.port" type="number" :precision="0" />
          </FlotoFormItem>
        </MCol>
      </MRow>

      <!-- Security Type -->
      <MRow :gutter="16" class="mt-4">
        <MCol :span="24">
          <FlotoFormItem
            :label="t('security_type')"
            :rules="modelValue.outgoingEnabled ? 'required' : ''"
            v-model="modelValue.securityType"
          >
            <FlotoDropdownPicker
              v-model="modelValue.securityType"
              as-input
              :options="securityTypeOptions"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>

      <!-- Authentication Type -->
      <MRow :gutter="16" class="mt-4">
        <MCol :span="24">
          <FlotoFormItem :label="t('authentication_type')" required>
            <MRadioGroup
              v-model="modelValue.emailAuthType"
              as-button
              :options="emailAuthTypeOptions"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>

      <!-- Basic Auth Fields -->
      <template v-if="modelValue.emailAuthType === 'basic_auth'">
        <MRow :gutter="16" class="mt-4">
          <MCol :span="12">
            <FlotoFormItem
              :label="t('username')"
              required
              rules="required"
              v-model="modelValue.userName"
            >
              <MInput v-model:value="modelValue.userName" />
            </FlotoFormItem>
          </MCol>
          <MCol :span="12">
            <PasswordInput
              v-model="modelValue.password"
              :label="t('password')"
              :validation-label="t('password')"
              rules="required"
            />
          </MCol>
        </MRow>
      </template>

      <!-- OAuth Fields -->
      <template v-if="modelValue.emailAuthType === 'oauth'">
        <MRow :gutter="16" class="mt-4">
          <MCol :span="12">
            <FlotoFormItem :label="t('username')" rules="required" v-model="modelValue.userName">
              <MInput v-model:value="modelValue.userName" />
            </FlotoFormItem>
          </MCol>
          <MCol :span="12">
            <PasswordInput
              v-model="modelValue.password"
              :label="t('password')"
              :validation-label="t('password')"
              rules="required"
            />
          </MCol>
          <MCol :span="12">
            <FlotoFormItem :label="t('client_id')" rules="required" v-model="modelValue.clientId">
              <MInput v-model:value="modelValue.clientId" />
            </FlotoFormItem>
          </MCol>
          <MCol :span="12">
            <FlotoFormItem
              :label="t('client_secret')"
              rules="required"
              v-model="modelValue.clientSecret"
            >
              <MInput v-model:value="modelValue.clientSecret" />
            </FlotoFormItem>
          </MCol>
          <MCol :span="12">
            <FlotoFormItem
              :label="t('authorization_url')"
              rules="required|url"
              v-model="modelValue.authUrl"
            >
              <MInput v-model:value="modelValue.authUrl" />
            </FlotoFormItem>
          </MCol>
          <MCol :span="12">
            <FlotoFormItem
              :label="t('token_url')"
              rules="required|url"
              v-model="modelValue.tokenUrl"
            >
              <MInput v-model:value="modelValue.tokenUrl" />
            </FlotoFormItem>
          </MCol>
          <MCol :span="12">
            <FlotoFormItem :label="t('scope')" rules="required" v-model="modelValue.scope">
              <MInput v-model:value="modelValue.scope" />
            </FlotoFormItem>
          </MCol>
          <MCol :span="12">
            <FlotoFormItem :label="t('redirect_url')" read-only>
              <MInput :value="oauthUrl" disabled>
                <template #addonAfter>
                  <MTooltip>
                    <template #trigger>
                      <div
                        class="cursor-pointer"
                        @mouseleave="copyRedirectURL = false"
                        @click="clickCopyRedirectURL"
                      >
                        <MIcon name="copy" class="action-menu-icon current-color" />
                      </div>
                    </template>
                    {{ copyRedirectURL ? t('copied') : t('click_to_copy') }}
                  </MTooltip>
                </template>
              </MInput>
            </FlotoFormItem>
          </MCol>
        </MRow>
      </template>
    </template>

    <template #submit>
      <span></span>
    </template>
  </FlotoForm>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { copyToClipboard } from '@/utils/copy-to-clipboard'
import EmailProviderPicker from './EmailProviderPicker.vue'
import PasswordInput from '@/components/password-input.vue'

defineOptions({
  name: 'EmailConfigForm',
})

const props = defineProps({
  modelValue: {
    type: Object,
    required: true,
    default: () => ({}),
  },
  oauthUrl: {
    type: String,
    required: true,
  },
  securityTypeOptions: {
    type: Array,
    required: true,
    default: () => [],
  },
  emailAuthTypeOptions: {
    type: Array,
    required: true,
    default: () => [],
  },
})

const emit = defineEmits(['update:modelValue', 'provider-change'])

const { t } = useI18n()
const formRef = ref(null)
const copyRedirectURL = ref(false)

// Note: Since parent uses reactive(), mutations to modelValue nested properties
// will automatically be reflected in the parent. Vue 3's reactivity handles this.
// We use modelValue directly in the template.

// Check if name and email are valid
const isNameAndEmailValid = computed(() => {
  return Boolean(
    props.modelValue.name &&
    props.modelValue.name.trim() &&
    props.modelValue.email &&
    props.modelValue.email.trim() &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(props.modelValue.email)
  )
})

// Handler for email provider change
const onEmailProviderChange = (emailProvider, mapiConnectType) => {
  emit('provider-change', emailProvider, mapiConnectType)
}

// Copy redirect URL
const clickCopyRedirectURL = () => {
  copyToClipboard(props.oauthUrl)
  copyRedirectURL.value = true
}

// Expose validate method
defineExpose({
  validate: async () => {
    if (formRef.value && typeof formRef.value.validate === 'function') {
      return await formRef.value.validate()
    }
    return { valid: true }
  },
})
</script>

<style scoped>
/* Styles are handled by Tailwind utility classes */
</style>
