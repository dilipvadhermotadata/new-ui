<template>
  <div class="two-factor-verification">
    <FlotoForm
      ref="formRef"
      :model="formData"
      :rules="rules"
      layout="vertical"
      @submit="handleSubmit"
    >
      <!-- Message Display -->
      <MAlert
        v-if="!canResend && message"
        type="success"
        :message="message"
        banner
        :closable="false"
        class="mb-4"
      />

      <!-- Warning Message -->
      <MAlert
        v-if="warningMessage"
        type="warning"
        :message="warningMessage"
        banner
        :closable="false"
        class="mb-4"
      />

      <!-- Verification Code Input -->
      <PasswordInput
        v-model="formData.verificationCode"
        :placeholder="t('auth-module.otp')"
        :validation-label="t('auth-module.otp')"
        rules="required"
        autofocus
        class="mb-0 material-input"
        maxlength="6"
        @keyup.enter="handleSubmit"
      >
        <template v-slot:prefix>
          <MIcon name="unlock-alt" />
        </template>
      </PasswordInput>

      <!-- Submit and Resend Section -->
      <MCol :size="24" class="flex justify-between items-center pt-2">
        <div>
          <MButton :loading="inProgress" type="submit" class="!px-8">
            {{ t('verify') }}
          </MButton>
          <a v-if="canResend" class="!ml-2" @click="handleResend">
            <small>{{ t('auth-module.resend_otp') }}</small>
          </a>
        </div>
        <a @click="handleBackToLogin">
          <small>{{ t('back_to_login') }}</small>
        </a>
      </MCol>

      <template #submit><span /></template>
    </FlotoForm>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@state/auth/authStore'
import { validateTwoFactorAuthApi, getEmailTwoFactorAuthApi } from '@modules/auth/auth-api'
import { isUserConsentRequired } from '@modules/auth/user-consent-guard'
import PasswordInput from '@components/password-input.vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'TwoFactorVerification' })

const props = defineProps({
  mfaContext: {
    type: Object,
    default: () => ({}),
  },
  mfaMethod: {
    type: String,
    default: 'email',
  },
  inProgress: {
    type: Boolean,
    default: false,
  },
  hasSSOConfigured: {
    type: Boolean,
    default: false,
  },
})

const { t } = useI18n()
const emit = defineEmits(['submit', 'restart-two-factor-verification'])

// Router and stores
const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

// Form data
const formRef = ref(null)
const formData = reactive({
  verificationCode: '',
})

// Rules (PasswordInput handles validation through rules prop)
const rules = {
  verificationCode: [
    { required: true, message: 'Please enter verification code' },
    { pattern: /^\d{6}$/, message: 'Code must be 6 digits' },
  ],
}

// State
// Fallbacks stay channel-neutral: the real text comes from the server and names
// the channel (email or contact number) the code actually went to.
const message = ref(route.query.message || 'A verification code has been sent to you')
const warningMessage = ref(route.query.w_message || '')
const resendTimer = ref(30) // Start with 30 seconds like Vue 2
const resendInterval = ref(null)

// Computed
const canResend = computed(() => resendTimer.value === 0)

// Methods
const handleSubmit = async () => {
  if (!formData.verificationCode) {
    return
  }

  try {
    const twoFactorToken = authStore.twoFactorAuthToken
    if (!twoFactorToken) {
      router.push({ name: 'auth.login' })
      return
    }

    const tokenData = JSON.parse(atob(twoFactorToken))
    const response = await validateTwoFactorAuthApi(
      tokenData.access_token,
      formData.verificationCode
    )

    if (response) {
      // The real token bundle comes back from /validate/2fa. tokenData only
      // holds the short-lived challenge, which is dead once redeemed.
      authStore.setToken(response)
      authStore.setTwoFactorAuthToken(null)

      // Set user login type
      const loginType = route.query.portal ? 'support-portal' : 'technician'
      authStore.setLoginType(loginType)

      // Get user and redirect
      const user = await authStore.refreshUser({ pageReload: true })
      if (user) {
        // Consent gate must run before the dashboard redirect, otherwise the
        // consent screen is bypassed when login completes via 2FA.
        if (await isUserConsentRequired(user)) {
          router.replace({ name: 'auth.user-consent' })
          return
        }
        const redirectPath = route.query.redirectFrom || '/dashboard'
        router.replace(redirectPath)
      }
    }
  } catch (error) {
    if (error.response?.status === 401) {
      router.push({ name: 'auth.login' })
    }
  }
}

const handleResend = async () => {
  if (!canResend.value) return

  try {
    const twoFactorToken = authStore.twoFactorAuthToken
    if (!twoFactorToken) {
      return
    }

    const tokenData = JSON.parse(atob(twoFactorToken))
    const response = await getEmailTwoFactorAuthApi(tokenData.access_token, true)

    message.value = response.userMessage || 'A new verification code has been sent to you'
    startResendTimer()
  } catch (error) {
    if (error.response?.status === 401) {
      router.push({ name: 'auth.login' })
    }
  }
}

const handleBackToLogin = () => {
  authStore.setTwoFactorAuthToken(null)
  router.push({ name: 'auth.login' })
}

const startResendTimer = () => {
  resendTimer.value = 30 // Reset to 30 seconds
  if (resendInterval.value) {
    clearInterval(resendInterval.value)
  }

  resendInterval.value = setInterval(() => {
    resendTimer.value--
    if (resendTimer.value <= 0) {
      clearInterval(resendInterval.value)
      resendInterval.value = null
    }
  }, 1000)
}

// Lifecycle
onMounted(() => {
  // Start resend timer immediately
  startResendTimer()
})

onUnmounted(() => {
  if (resendInterval.value) {
    clearInterval(resendInterval.value)
  }
})
</script>
