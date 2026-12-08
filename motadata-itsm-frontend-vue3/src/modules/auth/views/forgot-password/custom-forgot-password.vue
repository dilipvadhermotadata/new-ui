<template>
  <div>
    <div v-html="pageContent"></div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/state/auth/authStore'
import { useBrandingComputed } from '@/state/branding/helpers'
import { useUserSecurityConfigStore } from '@/state/user-security-config'
import { usePreferenceStore } from '@/state/preference'
import { useLicenseComputed } from '@/state/license/helpers'
import { useModulesStore } from '@/state/modulesStore'
import { useI18n } from '@/composables/useI18n'
import { forgotPasswordApi } from '@/modules/auth/auth-api'
import { gerateCaptchaApi } from '@/components/captcha/api'
import { isCaptchaEnabled } from '@/components/captcha/utils'
import { load } from 'recaptcha-v3'
import {
  elementIDs,
  onForgotPasswordFormSubmit,
  displayMessage,
  createCaptchaImage,
  onRefreshButtonClick,
  hideFormItems,
} from '@/js/static-page-script'

defineOptions({
  name: 'CustomForgotPassword',
})

// Props
const props = defineProps({
  pageContent: { type: String, default: undefined },
})

// Composables
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const userSecurityConfigStore = useUserSecurityConfigStore()
const preferenceStore = usePreferenceStore()
const modulesStore = useModulesStore()
const { t, __t } = useI18n()

// Reactive data
const email = ref('')
const error = ref(null)
const captchaConfig = ref({})
const action = ref('forgotPasswordCaptcha')
const recaptcha = ref(undefined)
const captcha = ref({
  captcha: '',
  token: null,
})

// Computed properties
const { branding } = useBrandingComputed()
const { license } = useLicenseComputed()

const loginMethod = computed(() => {
  return userSecurityConfigStore.loginMethod || 'email_and_logon_name'
})

const emailText = computed(() => t('email'))
const logonNameText = computed(() => t('logon_name'))
const emailOrLogonText = computed(() => t('email_or_logon'))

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
const fetchCaptchaConfig = async () => {
  try {
    const response = await gerateCaptchaApi(action.value)
    captchaConfig.value = response.data
    captcha.value.token = response.data
  } catch (error) {
    console.error('Failed to fetch captcha config:', error)
  }
}

const initializeCustomPage = async () => {
  try {
    // Wait for DOM to be ready
    await new Promise((resolve) => setTimeout(resolve, 100))

    // Initialize captcha if enabled
    if (isCaptchaEnabled()) {
      await fetchCaptchaConfig()
      createCaptchaImage(captchaConfig.value)
      onRefreshButtonClick(fetchCaptchaConfig)
    }

    // Hide form items based on login method
    hideFormItems(loginMethod.value)

    // Setup form submission
    onForgotPasswordFormSubmit(
      forgotPasswordApi,
      (errorMessage) => {
        displayMessage(errorMessage, 'error')
        if (isCaptchaEnabled()) {
          fetchCaptchaConfig()
        }
      },
      captcha.value
    )
      .then((response) => {
        displayMessage(__t('check_email'), 'success')
        setTimeout(() => {
          router.push({ name: 'auth.login' })
        }, 2000)
      })
      .catch((error) => {
        console.error('Forgot password error:', error)
      })

    // Initialize reCAPTCHA if configured
    if (captchaConfig.value?.recaptchaEnabled && captchaConfig.value?.recaptchaSiteKey) {
      try {
        recaptcha.value = await load(captchaConfig.value.recaptchaSiteKey, {
          autoHideBadge: true,
        })
      } catch (error) {
        console.error('Failed to load reCAPTCHA:', error)
      }
    }
  } catch (error) {
    console.error('Failed to initialize custom forgot password page:', error)
  }
}

// Watchers
watch(
  () => props.pageContent,
  (newContent) => {
    if (newContent) {
      // Re-initialize when page content changes
      setTimeout(() => {
        initializeCustomPage()
      }, 100)
    }
  },
  { immediate: true }
)

// Lifecycle hooks
onMounted(() => {
  if (props.pageContent) {
    initializeCustomPage()
  }
})

onBeforeUnmount(() => {
  // Cleanup any event listeners or timers if needed
})
</script>
