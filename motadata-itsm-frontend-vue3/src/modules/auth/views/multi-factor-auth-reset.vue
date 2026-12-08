<template>
  <AuthPageShell>
    <div class="mfa-reset-page">
      <!-- Header -->
      <div class="auth-header">
        <h1
          v-if="branding.loginScreenPreference === 'separate_login_screen'"
          class="auth-title"
        >
          {{
            isCurrentLoginForPortal
              ? branding.customerPortalTitle
              : branding.technicianPortalTitle
          }}
        </h1>
        <h1 v-else class="auth-title">
          {{ branding.name }}
        </h1>
        <p class="auth-subtitle">Reset Two-factor Authentication</p>
        <p class="auth-subtitle mfa-reset-hint">
          We have sent OTP to your email address. Please enter the OTP.
        </p>
      </div>

      <MAlert
        v-if="authError"
        :closable="false"
        type="error"
        :show-icon="false"
        banner
        class="!mb-4"
      >
        <div class="mx-3">{{ __t('invalid_credentials') }}</div>
      </MAlert>
      <MAlert
        v-if="(!enabledResendOtp && route.query.message) || resendMessage"
        :closable="false"
        type="success"
        :show-icon="false"
        banner
        class="!mb-4"
      >
        <div class="mx-3">{{ resendMessage || route.query.message }}</div>
      </MAlert>

      <FlotoForm layout="vertical" @submit="handleVarify">
        <PasswordInput
          v-model="password"
          always-visible
          :placeholder="__t('otp')"
          :validation-label="__t('otp')"
          autofocus
          rules="required"
          class="material-input"
        >
          <template v-slot:prefix>
            <MIcon name="key" />
          </template>
        </PasswordInput>
        <template #submit>
          <div class="auth-submit-row">
            <MButton
              block
              :loading="inProgress"
              type="submit"
              class="rounded auth-submit-btn font-semibold md-text-base"
            >
              {{ __t('verify') }}
            </MButton>
            <div class="mfa-reset-links">
              <a v-if="enabledResendOtp" class="auth-secondary-link" @click="handleResendOtp">
                <small>{{ __t('resend_otp') }}</small>
              </a>
              <FlotoLink :to="{ name: 'auth.login' }" class="auth-secondary-link">
                <small>{{ t('back_to_login') }}</small>
              </FlotoLink>
            </div>
          </div>
        </template>
      </FlotoForm>
    </div>
  </AuthPageShell>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import PasswordInput from '@components/password-input.vue'
import {
  useSupportPortalConfigComputed,
  useSupportPortalConfigMethods,
} from '@state/support-portal-config/helpers'
import { useAuthComputed, useAuthMethods } from '@state/auth/helpers'
import { usePreferenceMethods } from '@state/preference/helpers'
import { useBrandingStore } from '@state/branding'
import { useCurrentModule } from '@composables/useCurrentModule'
import { useModules } from '@composables/useModules'
import { useI18n } from '@/composables/useI18n'
import {
  validateMultiFactorAuthResetApi,
  getEmailTwoFactorAuthApi,
} from '@src/modules/auth/auth-api'
import AuthPageShell from '@modules/auth/components/auth-page-shell.vue'

defineOptions({
  name: 'MultiFactorAuthReset',
})
// Router and route
const router = useRouter()
const route = useRoute()

// Stores and composables
const brandingStore = useBrandingStore()
const currentModule = useCurrentModule()
const modules = useModules()
const { __t, t, tc } = useI18n()

// State from composables
const supportPortalConfig = useSupportPortalConfigComputed()
const { fetchConfigs } = useSupportPortalConfigMethods()
const { twoFactorAuthToken, branding: brandingFromAuth } = useAuthComputed()
const { setToken, changeLoginType, setTwoFactorAuthToken, refreshUser, logout } = useAuthMethods()
const { fetchPreferences } = usePreferenceMethods()

// Reactive data
const isCurrentLoginForPortal = ref(route.query.portal)
const password = ref('')
const authError = ref(null)
const inProgress = ref(false)
const enabledResendOtp = ref(false)
const resendMessage = ref(null)

// Computed properties
const branding = computed(() => {
  return (
    brandingStore.branding || {
      name: 'ITSM Portal',
      loginScreenPreference: 'combined_login_screen',
      customerPortalTitle: 'Customer Portal',
      technicianPortalTitle: 'Technician Portal',
    }
  )
})

const companyLogo = computed(() => {
  return brandingStore.logo || '/images/default-logo.png'
})

const homeRoute = computed(() => '/')

// Initialize on mount
onMounted(() => {
  // Set page title - equivalent to page() function in Vue 2
  document.title = __t('login')
  fetchConfigs()
  setTimeout(() => {
    enabledResendOtp.value = true
  }, 30000)
})
// Methods
const handleVarify = () => {
  inProgress.value = true
  const encryptedToken = twoFactorAuthToken.value
  const decryptedToken = atob(encryptedToken)
  const tokenJson = JSON.parse(decryptedToken)
  if (password.value && Object.keys(tokenJson).length) {
    return validateMultiFactorAuthResetApi(tokenJson.access_token, password.value)
      .then(() => {
        handleLogout()
      })
      .catch((error) => {
        if ((error.response || {}).status === 401) {
          handleLogout()
        }
        // authError.value = error
        inProgress.value = false
      })
  }
}

const handleLogout = () => {
  setTwoFactorAuthToken(null)
  router.push({ name: 'auth.login' })
}

const handleResendOtp = () => {
  const encryptedToken = twoFactorAuthToken.value
  const decryptedToken = atob(encryptedToken)
  const tokenJson = JSON.parse(decryptedToken)
  return getEmailTwoFactorAuthApi(tokenJson.access_token)
    .then((data) => {
      resendMessage.value = data.userMessage
    })
    .catch((error) => {
      if ((error.response || {}).status === 401) {
        return router.push({ name: 'auth.login' })
      }
    })
}
</script>
