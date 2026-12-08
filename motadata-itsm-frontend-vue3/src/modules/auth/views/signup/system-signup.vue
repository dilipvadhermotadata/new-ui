<template>
  <AuthPageShell v-if="!loading" :max-width="480">
    <!-- Header -->
    <div class="auth-header">
      <h1 class="auth-title portal-type">{{ t('signup') }}</h1>
      <p class="auth-subtitle">
        {{ __tc('sign_up_to_continue_to_our') }} {{ branding.customerPortalTitle }}
      </p>
    </div>

    <FlotoForm id="signup_form" name="signup_form" layout="vertical" @submit="handleSignup">
      <FlotoFormItem
        id="name"
        v-model="name"
        name="name"
        auto-focus
        :validation-label="t('name')"
        :placeholder="t('name')"
        input-class=""
        class="material-input input-item"
        rules="required"
      >
        <template v-slot:prefix>
          <MIcon name="user" />
        </template>
      </FlotoFormItem>

      <FlotoFormItem
        id="email"
        v-model="email"
        :placeholder="t('email')"
        :validation-label="t('email')"
        rules="required|email"
        input-class=""
        class="material-input input-item"
      >
        <template v-slot:prefix>
          <MIcon name="envelope" />
        </template>
      </FlotoFormItem>

      <PasswordInput
        v-if="usePassword"
        v-model="password"
        vid="password"
        :validation-label="t('password')"
        rules="required"
        :placeholder="t('password')"
        class="material-input"
      >
        <template v-slot:prefix>
          <MIcon name="unlock-alt" />
        </template>
      </PasswordInput>

      <PasswordInput
        v-if="usePassword"
        v-model="confirmPassword"
        :placeholder="t('confirm_password')"
        :validation-label="t('confirm_password')"
        rules="required|confirmed:@password"
        class="material-input"
      >
        <template v-slot:prefix>
          <MIcon name="unlock-alt" />
        </template>
      </PasswordInput>

      <div class="!px-1 !py-1">
        <Captcha :key="captchaRenderCount" v-model="captcha" action="selfSignupFormCaptcha" />
      </div>

      <!-- Consent checkbox -->
      <FlotoFormItem
        v-if="concentDetails.enabled"
        rules="required"
        class="auth-consent-item"
        v-model="aggreed"
      >
        <MCheckbox v-model="aggreed" :checked="aggreed" class="!mr-1" />
        By proceeding, you confirm that you have read and agreed to our
        <a
          :href="
            concentDetails.consentType === 'url'
              ? concentDetails.consentURL
              : `/api/public/download/file/${concentDetails.consentAttachment?.refFileName}?isViewOnly=true${getToken}`
          "
          target="_blank"
        >
          Privacy Policy.
        </a>
        Your personal data will be processed in line with the terms outlined in the policy. Please
        review it carefully before continuing.
      </FlotoFormItem>

      <template #submit>
        <div class="auth-action-row">
          <MButton
            id="signup-btn"
            :disabled="concentDetails.enabled ? !aggreed : false"
            :loading="inProgress"
            type="submit"
            class="rounded auth-submit-btn font-semibold md-text-base"
          >
            {{ t('signup') }}
          </MButton>
          <FlotoLink
            :to="{ name: 'support-portal' }"
            as-button
            variant="default"
            class="rounded font-semibold md-text-base auth-outline-btn"
          >
            {{ t('cancel') }}
          </FlotoLink>
        </div>
      </template>
    </FlotoForm>
  </AuthPageShell>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import moment from 'moment'
import AuthPageShell from '@modules/auth/components/auth-page-shell.vue'
import { useBrandingStore } from '@state/branding'
import { useSupportPortalConfigMethods } from '@state/support-portal-config/helpers'
import { useSupportPortalConfigStore } from '@state/support-portal-config'
import { useAuthMethods } from '@state/auth/helpers'
import { useI18n } from '@/composables/useI18n'
import { useNotifications } from '@/composables/useNotifications'
import { getUserConsentApi } from '@modules/organization/privacy-setting-api'
import { publicToken } from '@utils/auth'
import Captcha from '@components/captcha/captcha.vue'
import PasswordInput from '@components/password-input.vue'
import { usePreferenceStore } from '@state/preference'

defineOptions({
  name: 'SystemSignup',
})

// Reactive data
const email = ref('')
const name = ref('')
const password = ref('')
const confirmPassword = ref('')
const inProgress = ref(false)
const loading = ref(true)
const captcha = ref({})
const captchaRenderCount = ref(0)
const concentDetails = ref({})
const aggreed = ref(false)

// Router
const router = useRouter()

// Stores and composables
const brandingStore = useBrandingStore()
const { fetchConfigs } = useSupportPortalConfigMethods()
const { register } = useAuthMethods()
const { t, __t, __tc } = useI18n()
const { successNotification, errorNotification } = useNotifications()
const preferenceStore = usePreferenceStore()
const supportPortalConfigStore = useSupportPortalConfigStore()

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

const showSignupForm = computed(() => {
  return supportPortalConfigStore.allowRegistration || false
})

const getToken = computed(() => {
  return `&mid=${publicToken()}`
})

const usePassword = computed(() => {
  return preferenceStore.tenantPrefrences?.showPassword
})

// Methods
const getUserConsent = async () => {
  try {
    const data = await getUserConsentApi()
    concentDetails.value = data
    return data
  } catch (error) {
    return {}
  }
}

const fetchTenantPreferences = async () => {
  try {
    await preferenceStore.fetchTenantPreference()
  } catch (error) {}
}

const handleSignup = async () => {
  // Check consent requirement before proceeding
  if (concentDetails.value.enabled && !aggreed.value) {
    return
  }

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

    // Prepare signup data
    const signupData = {
      name: name.value.trim(),
      email: email.value.trim(),
      password: password.value,
      timezone: moment.tz.guess(),
      consentAcceptedTime: moment().valueOf(),
    }

    // Call the register API from auth store
    const result = await register(signupData, additionalParams)

    // Show success notification like Vue 2
    successNotification({
      message: t('success'),
      description: __t('registered_successfully', {
        email: email.value.trim(),
      }),
    })

    // Redirect to login page immediately like Vue 2
    router.push({ name: 'auth.login' })
  } catch (error) {
    // Also show error notification for better visibility
    errorNotification({
      message: t('error'),
      description: error.response.data.userMessage,
    })
  } finally {
    inProgress.value = false
    captchaRenderCount.value++
  }
}

// Lifecycle
onMounted(async () => {
  // Set page title
  document.title = __t('register')

  // Fetch tenant preferences to determine if password should be shown
  await fetchTenantPreferences()

  // Fetch user consent details
  await getUserConsent()

  loading.value = false
  await fetchConfigs()
})
</script>
