<template>
  <div class="custom-reset-password">
    <div v-html="pageContent"></div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useBrandingComputed } from '@/state/branding/helpers'
import { usePreferenceStore } from '@/state/preference'
import { useModulesStore } from '@/state/modulesStore'
import { useI18n } from '@/composables/useI18n'
import { changePasswordApi, validatePasswordResetTokenApi } from '@/modules/auth/auth-api'
import {
  elementIDs,
  redirectToLogin,
  displayMessage,
  onResetPasswordFormSubmit,
} from '@/js/static-page-script'

defineOptions({
  name: 'CustomResetPassword',
})

// Props
const props = defineProps({
  pageContent: { type: String, default: undefined },
})

// Composables
const route = useRoute()
const router = useRouter()
const preferenceStore = usePreferenceStore()
const modulesStore = useModulesStore()
const { t } = useI18n()

// Reactive data
const error = ref(null)
const linkError = ref(null)

// Computed properties
const { branding } = useBrandingComputed()

// Methods
const initializeCustomPage = async () => {
  try {
    // Wait for DOM to be ready
    await new Promise((resolve) => setTimeout(resolve, 100))

    const rejectFn = (e) => {
      if (e.response?.data) {
        displayMessage(e.response.data.userMessage, elementIDs.API_ERROR_MSG)
      } else {
        displayMessage(t('error'), elementIDs.API_ERROR_MSG)
      }
    }

    const uarToken = route.query.uarToken
    if (!uarToken) {
      router.push({ name: 'auth.login' })
      return
    }

    // Validate password reset token first
    try {
      await validatePasswordResetTokenApi(uarToken)

      // Setup form submission
      onResetPasswordFormSubmit(changePasswordApi, rejectFn, uarToken)
        .then((data) => {
          displayMessage(t('password_reset_successfully'), elementIDs.API_SUCCESS_MSG)
          setTimeout(() => {
            router.push(modulesStore.getModuleRoute('auth', 'login'))
          }, 2000)
        })
        .catch((error) => {
          console.error('Reset password error:', error)
        })
    } catch (error) {
      if (error.response?.status !== 404) {
        linkError.value = error.response?.data?.userMessage || 'Invalid or expired reset link'
        displayMessage(linkError.value, elementIDs.API_ERROR_MSG)
      } else {
        router.replace({ name: '404' })
      }
    }
  } catch (error) {
    console.error('Failed to initialize custom reset password page:', error)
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
