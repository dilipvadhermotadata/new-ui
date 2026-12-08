<template>
  <div class="custom-multi-factor-auth-login">
    <div v-html="pageContent"></div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/state/auth/authStore'
import { useBrandingComputed } from '@/state/branding/helpers'
import { usePreferenceStore } from '@/state/preference'
import { useI18n } from '@/composables/useI18n'
import { validateMultiFactorAuthApi, getEmailTwoFactorAuthApi } from '@/modules/auth/auth-api'
import {
  elementIDs,
  displayMessage,
  onMfaFormSubmit,
  redirectToLogin,
  onElementClick,
  onReserMfaByEmailClick,
} from '@/js/static-page-script'
import { isUserConsentRequired } from '@/modules/auth/user-consent-guard'

defineOptions({
  name: 'CustomMultiFactorAuthLogin',
})

// Props
const props = defineProps({
  pageContent: { type: String, default: undefined },
})

// Composables
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const preferenceStore = usePreferenceStore()
const { t } = useI18n()

// Reactive data
const isCurrentLoginForPortal = ref(route.query.portal)
const resendMessage = ref(null)
const authError = ref(null)

// Computed properties
const { branding } = useBrandingComputed()

const twoFactorAuthToken = computed(() => {
  return authStore.twoFactorAuthToken || ''
})

// Methods
const initializeCustomPage = async () => {
  try {
    // Wait for DOM to be ready
    await new Promise((resolve) => setTimeout(resolve, 100))

    const rejectFn = (e) => {
      displayMessage(e, elementIDs.API_ERROR_MSG)
    }

    const encryptedToken = twoFactorAuthToken.value
    if (encryptedToken) {
      try {
        const decryptedToken = atob(encryptedToken)
        const tokenJson = JSON.parse(decryptedToken)

        if (Object.keys(tokenJson).length) {
          // Setup MFA form submission
          onMfaFormSubmit(validateMultiFactorAuthApi, rejectFn, tokenJson.access_token)
            .then(async (response) => {
              // The real token bundle comes back from /validate/mfa. tokenJson
              // only holds the short-lived challenge, dead once redeemed.
              authStore.setToken(response)
              // Load the user so the consent gate can run before the dashboard
              // redirect, otherwise the consent screen is bypassed via MFA.
              const user = await authStore.refreshUser()
              if (user && (await isUserConsentRequired(user))) {
                router.push({ name: 'auth.user-consent' })
                return
              }
              router.push({ name: 'dashboard' })
            })
            .catch((error) => {
              console.error('MFA validation error:', error)
            })

          // Setup reset MFA by email functionality
          onReserMfaByEmailClick(() => {
            return getEmailTwoFactorAuthApi(tokenJson.access_token)
              .then((response) => {
                displayMessage(t('mfa_reset_email_sent'), elementIDs.API_SUCCESS_MSG)
              })
              .catch((error) => {
                displayMessage(
                  error.response?.data?.userMessage || t('error'),
                  elementIDs.API_ERROR_MSG
                )
              })
          })

          // Setup other element click handlers
          onElementClick('back-to-login', () => {
            redirectToLogin()
          })

          onElementClick('use-recovery-code', () => {
            // Navigate to recovery code page
            router.push({ name: 'auth.multi-factor-auth-recovery' })
          })
        }
      } catch (error) {
        console.error('Token parsing error:', error)
        displayMessage(t('invalid_token'), elementIDs.API_ERROR_MSG)
        redirectToLogin()
      }
    } else {
      redirectToLogin()
    }
  } catch (error) {
    console.error('Failed to initialize custom multi-factor auth page:', error)
    displayMessage(t('initialization_failed'), elementIDs.API_ERROR_MSG)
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

<style scoped>
/* Custom multi-factor auth login page styles */
.custom-multi-factor-auth-login {
  height: 100%;
  width: 100%;
}

/* Ensure custom content fills the container */
:deep(.custom-content) {
  height: 100vh;
  width: 100vw;
}

/* Style for custom form elements */
:deep(.custom-form) {
  max-width: 500px;
  margin: 0 auto;
  padding: 2rem;
}

:deep(.form-group) {
  margin-bottom: 1rem;
}

:deep(.form-control) {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 0.375rem;
  font-size: 1rem;
}

:deep(.btn) {
  padding: 0.75rem 1.5rem;
  border: none;
  border-radius: 0.375rem;
  font-size: 1rem;
  cursor: pointer;
  transition: all 0.2s;
}

:deep(.btn-primary) {
  background-color: #3b82f6; /* nosemgrep: no-hardcoded-colors */
  color: white;
}

:deep(.btn-primary:hover) {
  background-color: #2563eb; /* nosemgrep: no-hardcoded-colors */
}

:deep(.btn-secondary) {
  background-color: #6b7280; /* nosemgrep: no-hardcoded-colors */
  color: white;
}

:deep(.btn-secondary:hover) {
  background-color: #4b5563; /* nosemgrep: no-hardcoded-colors */
}

:deep(.alert) {
  padding: 0.75rem;
  margin-bottom: 1rem;
  border-radius: 0.375rem;
}

:deep(.alert-success) {
  background-color: #d1fae5; /* nosemgrep: no-hardcoded-colors */
  color: #065f46; /* nosemgrep: no-hardcoded-colors */
  border: 1px solid #a7f3d0;
}

:deep(.alert-error) {
  background-color: #fee2e2; /* nosemgrep: no-hardcoded-colors */
  color: #991b1b; /* nosemgrep: no-hardcoded-colors */
  border: 1px solid #fca5a5;
}

/* Link styles */
:deep(.link) {
  color: #3b82f6; /* nosemgrep: no-hardcoded-colors */
  text-decoration: underline;
  cursor: pointer;
}

:deep(.link:hover) {
  color: #2563eb; /* nosemgrep: no-hardcoded-colors */
}

/* Recovery code section */
:deep(.recovery-section) {
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px solid #e5e7eb;
}
</style>
