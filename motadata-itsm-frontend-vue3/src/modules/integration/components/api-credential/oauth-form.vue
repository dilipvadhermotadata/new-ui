<template>
  <MRow>
    <MCol :size="6">
      <MRow :gutter="0">
        <MCol>
          <FlotoFormItem
            id="client-id-input"
            v-model="formValue.clientId"
            :placeholder="tc('client_id')"
            :label="tc('client_id')"
            rules="required"
          />
        </MCol>
      </MRow>
    </MCol>
    <MCol :size="6">
      <MRow :gutter="0">
        <MCol>
          <FlotoFormItem
            id="client-secret-id-input"
            v-model="formValue.clientSecret"
            :placeholder="tc('client_secret')"
            :label="tc('client_secret')"
            rules="required"
          />
        </MCol>
      </MRow>
    </MCol>
    <MCol :size="6">
      <MRow :gutter="0">
        <MCol>
          <FlotoFormItem
            id="auth-url"
            v-model="formValue.authUrl"
            rules="url|required"
            :label="tc('auth_url')"
            placeholder="https://oauth2.example.com/auth"
          />
        </MCol>
      </MRow>
    </MCol>
    <MCol :size="6">
      <MRow :gutter="0">
        <MCol>
          <FlotoFormItem
            id="token-url"
            v-model="formValue.tokenUrl"
            rules="url|required"
            :label="tc('token_url')"
            placeholder="https://oauth2.example.com/token"
          />
        </MCol>
      </MRow>
    </MCol>
    <MCol :size="6">
      <MRow :gutter="0">
        <MCol>
          <FlotoFormItem
            id="scope-input"
            v-model="formValue.scope"
            :disabled="Boolean(scope)"
            rules="required"
            :label="tc('scope')"
            :placeholder="tc('scope')"
          />
        </MCol>
      </MRow>
    </MCol>
    <MCol :size="6">
      <MRow :gutter="0">
        <MCol>
          <FlotoFormItem read-only :label="tc('redirect_url')">
            <MInput id="redirect-url" :value="oauthUrl" disabled>
              <template v-slot:addonAfter>
                <MTooltip placement="left">
                  <template v-slot:trigger>
                    <div
                      class="cursor-pointer"
                      @mouseleave="copyRedirectURL = false"
                      @click="clickCopyRedirectURL"
                    >
                      <MIcon name="copy" class="action-menu-icon current-color" />
                    </div>
                  </template>
                  {{ copyRedirectURL ? tc('copied') : tc('click_to_copy') }}
                </MTooltip>
              </template>
            </MInput>
          </FlotoFormItem>
        </MCol>
      </MRow>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { copyToClipboard } from '@/utils/copy-to-clipboard'

defineOptions({ name: 'OAuthForm' })

const { tc } = useI18n()

const props = defineProps({
  modelValue: {
    type: Object,
    default() {
      return {}
    },
  },
  oauthUrl: { type: String, required: true },
  scope: { type: String, default: undefined },
})

const emit = defineEmits(['update:modelValue'])

const copyRedirectURL = ref(false)

const formValue = computed({
  get() {
    return props.modelValue
  },
  set(value) {
    emit('update:modelValue', value)
  },
})

function clickCopyRedirectURL() {
  copyToClipboard(props.oauthUrl)
  copyRedirectURL.value = true
}
</script>
