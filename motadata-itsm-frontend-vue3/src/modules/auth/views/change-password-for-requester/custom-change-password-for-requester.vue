<template>
  <div class="custom-reset-password">
    <div v-html="pageContent"></div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/state/auth/authStore'
import { useBrandingComputed } from '@/state/branding/helpers'
import { useI18n } from '@/composables/useI18n'
import { useNotifications } from '@/composables/useNotifications'
import { changePasswordForRequesteApi } from '@/modules/auth/auth-api'
import {
  elementIDs,
  displayMessage,
  onChangePasswordForRequesterFormSubmit,
} from '@/js/static-page-script'

defineOptions({
  name: 'CustomChangePasswordForRequester',
})

// Props
const props = defineProps({
  pageContent: { type: String, default: undefined },
})

// Composables
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const { t, __t, tc } = useI18n()
const { successNotification } = useNotifications()

// Reactive data
const error = ref(null)
const linkError = ref(null)

// Computed properties
const { branding } = useBrandingComputed()

const twoFactorAuthToken = computed(() => {
  return authStore.twoFactorAuthToken || ''
})

// Methods
const initializeCustomPage = () => {
  setTimeout(() => {
    const rejectFn = (e) => {
      if (e.response?.data) {
        displayMessage(e.response.data.userMessage, elementIDs.API_ERROR_MSG)
      } else {
        displayMessage(t('error'), elementIDs.API_ERROR_MSG)
      }
    }

    const encryptedToken = twoFactorAuthToken.value
    if (encryptedToken) {
      try {
        const decryptedToken = atob(encryptedToken)
        const tokenJson = JSON.parse(decryptedToken)

        if (Object.keys(tokenJson).length) {
          onChangePasswordForRequesterFormSubmit(
            changePasswordForRequesteApi,
            rejectFn,
            tokenJson.access_token
          )
            .then((data) => {
              authStore.setTwoFactorAuthToken(null)
              successNotification({
                message: tc('success'),
                description: __t('password_reset_success'),
              })
              setTimeout(() => {
                router.push({ name: 'auth.login' })
              }, 300)
            })
            .catch((e) => e)
        }
      } catch (error) {
        console.error('Token parsing error:', error)
      }
    }

    if (linkError.value) {
      displayMessage(linkError.value, elementIDs.API_ERROR_MSG)
    }
  }, 2000)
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
</script>
