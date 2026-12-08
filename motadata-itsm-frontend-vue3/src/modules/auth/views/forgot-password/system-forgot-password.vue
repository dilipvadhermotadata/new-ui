<template>
  <AuthPageShell v-if="!loading">
    <!-- Header -->
    <div class="auth-header">
      <h1 class="auth-title">{{ __t('forgot_password') }}</h1>
      <p class="auth-subtitle">
        {{
          t(
            'forgot_password_subtitle',
            { value: emailValidationPlaceholder.toLowerCase() },
            { default: `Enter your {value} and we'll send you a reset link.` }
          )
        }}
      </p>
    </div>

    <MAlert
      v-if="forgotPasswordError"
      :closable="false"
      type="error"
      :show-icon="false"
      banner
      class="!mb-4"
    >
      <div class="!mx-3">{{ forgotPasswordError }}</div>
    </MAlert>

    <MAlert
      v-if="forgotPasswordSuccess"
      :closable="false"
      type="success"
      :show-icon="false"
      banner
      class="!mb-4"
    >
      <div class="!mx-3">{{ forgotPasswordSuccess }}</div>
    </MAlert>

    <FlotoForm
      id="forgot_password_form"
      name="forgot_password_form"
      layout="vertical"
      @submit="handleForgotPassword"
    >
      <FlotoFormItem
        id="email-input"
        v-model="email"
        :label="emailValidationPlaceholder"
        :placeholder="emailValidationPlaceholder"
        :validation-label="emailValidationPlaceholder"
        class="material-input input-item"
        :rules="emailValidationRules"
        auto-focus
      >
        <template v-slot:prefix>
          <MIcon name="envelope" />
        </template>
      </FlotoFormItem>

      <div class="!px-1 !py-1">
        <Captcha :key="captchaRenderCount" v-model="captcha" action="forgotPasswordCaptcha" />
      </div>

      <template #submit>
        <div class="auth-submit-row">
          <MButton
            id="forgot-password-btn"
            block
            :loading="inProgress"
            type="submit"
            class="rounded auth-submit-btn font-semibold md-text-base"
          >
            {{ __t('submit') }}
          </MButton>
          <FlotoLink id="login-link" :to="loginRoute" class="auth-secondary-link !self-center">
            <small>{{ t('back_to_login') }}</small>
          </FlotoLink>
        </div>
      </template>
    </FlotoForm>
  </AuthPageShell>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import AuthPageShell from '@modules/auth/components/auth-page-shell.vue'
import Captcha from '@components/captcha/captcha.vue'
import { useBrandingStore } from '@state/branding'
import { useI18n } from '@/composables/useI18n'
import { useNotifications } from '@/composables/useNotifications'
import { forgotPasswordApi } from '@modules/auth/auth-api'
import { useUserSecurityConfigStore } from '@state/user-security-config'
import { useModulesStore } from '@state/modulesStore'

defineOptions({
  name: 'SystemForgotPassword',
})

const { t, __t } = useI18n() // Use the new composable
const { successNotification } = useNotifications()
const userSecurityConfigStore = useUserSecurityConfigStore()
const modulesStore = useModulesStore()

// Reactive data
const email = ref('')
const forgotPasswordError = ref(null)
const forgotPasswordSuccess = ref(null)
const inProgress = ref(false)
const loading = ref(true)
const emailSent = ref(false)
const captcha = ref({})
const captchaRenderCount = ref(0)

// Router
const router = useRouter()

// Stores
const brandingStore = useBrandingStore()

// Computed properties
const branding = computed(() => {
  return (
    brandingStore.branding || {
      name: 'ITSM Portal',
    }
  )
})

const companyLogo = computed(() => {
  return brandingStore.logo || '/images/default-logo.png'
})

const homeRoute = computed(() => '/')

const loginRoute = computed(() => '/login')

const emailText = computed(() => __t('email'))
const logonNameText = computed(() => __t('logon_name'))
const emailOrLogonText = computed(() => __t('email_or_logon'))

const loginMethod = computed(() => {
  return userSecurityConfigStore.loginMethod || 'email_and_logon_name'
})

const emailValidationRules = computed(() => {
  const rules = {
    required: true,
    subject: true,
  }
  if (loginMethod.value === 'email_only') {
    rules.email = true
  }
  return rules
})

const emailValidationPlaceholder = computed(() => {
  if (loginMethod.value === 'email_only') {
    return emailText.value
  } else if (loginMethod.value === 'logon_name_only') {
    return logonNameText.value
  } else {
    return emailOrLogonText.value
  }
})

// Methods
const handleForgotPassword = async () => {
  forgotPasswordError.value = null
  forgotPasswordSuccess.value = null
  inProgress.value = true

  try {
    // Handle captcha - only include if it has values
    const additionalParams = {}
    if (captcha.value && typeof captcha.value === 'object') {
      if (captcha.value.token) {
        additionalParams.token = captcha.value.token
      }
      if (captcha.value.captcha) {
        additionalParams.captcha = captcha.value.captcha
      }
    }

    // Call the forgot password API
    const response = await forgotPasswordApi(email.value, additionalParams)

    // Show success notification like Vue 2
    successNotification({
      message: t('success'),
      description: __t('check_email'),
    })

    // Redirect to login immediately like Vue 2
    router.push({ name: 'auth.login' })
  } catch (error) {
    forgotPasswordError.value = getErrorMessage(error)
    inProgress.value = false
    // Refresh captcha on error
    captchaRenderCount.value++
  }
}

const backToLogin = () => {
  router.push(modulesStore.getModuleRoute('auth', 'login'))
}

const getErrorMessage = (error) => {
  if (error?.response?.data?.error_description) {
    return error.response.data.error_description
  } else if (error?.response?.data?.userMessage) {
    return error.response.data.userMessage
  } else if (error?.message) {
    return error.message
  }
  return 'An unexpected error occurred. Please try again.'
}

// Lifecycle
onMounted(() => {
  loading.value = false
})
</script>
