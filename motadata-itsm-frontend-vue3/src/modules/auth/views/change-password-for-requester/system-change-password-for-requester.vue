<template>
  <AuthPageShell v-if="!loading" class="change-password-requester-page">
    <!-- Header -->
    <div class="auth-header">
      <h1 class="auth-title">{{ t('change_password') }}</h1>
    </div>

    <MAlert
      v-if="changePasswordError"
      :closable="false"
      type="error"
      :show-icon="false"
      banner
      class="!mb-4"
    >
      <div class="mx-3">{{ changePasswordError }}</div>
    </MAlert>

    <MAlert
      v-if="changePasswordSuccess"
      :closable="false"
      type="success"
      :show-icon="false"
      banner
      class="!mb-4"
    >
      <div class="mx-3">{{ changePasswordSuccess }}</div>
    </MAlert>

    <FlotoForm
      id="change_password_form"
      name="change_password_form"
      layout="vertical"
      @submit="handleChangePassword"
    >
      <PasswordInput
        id="current-password-input"
        v-model="data.currentPassword"
        :placeholder="t('current_password')"
        :validation-label="t('current_password')"
        rules="required"
        class="material-input"
      >
        <template v-slot:prefix>
          <MIcon name="lock" />
        </template>
      </PasswordInput>

      <PasswordInput
        id="new-password-input"
        v-model="data.password"
        vid="password"
        :placeholder="t('password')"
        :validation-label="t('password')"
        :use-policy="!usePassword"
        :policy-popover-position="'right'"
        rules="required"
        class="material-input"
      >
        <template v-slot:prefix>
          <MIcon name="lock" />
        </template>
      </PasswordInput>

      <PasswordInput
        id="confirm-password-input"
        v-model="data.confirmPassword"
        :placeholder="t('confirm_password')"
        :validation-label="t('confirm_password')"
        :rules="{ required: true, confirmed: '@password' }"
        class="material-input"
      >
        <template v-slot:prefix>
          <MIcon name="lock" />
        </template>
      </PasswordInput>

      <template #submit>
        <div class="auth-submit-row">
          <MButton
            id="change-password-btn"
            block
            :loading="inProgress"
            type="submit"
            class="rounded auth-submit-btn font-semibold md-text-base"
          >
            {{ __t('submit') }}
          </MButton>
        </div>
      </template>
    </FlotoForm>
  </AuthPageShell>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import AuthPageShell from '@modules/auth/components/auth-page-shell.vue'
import { useBrandingStore } from '@state/branding'
import { useAuthStore } from '@state/auth/authStore'
import { useModulesStore } from '@state/modulesStore'
import { changePasswordForRequesteApi } from '@modules/auth/auth-api'
import { useI18n } from '@/composables/useI18n'
import { useNotifications } from '@/composables/useNotifications'
import PasswordInput from '@components/password-input.vue'
import { getTenantPreferenceApi } from '@state/preference/api'

defineOptions({
  name: 'SystemChangePasswordForRequester',
})

// Reactive data
const data = ref({
  currentPassword: '',
  password: '',
  confirmPassword: '',
})
const changePasswordError = ref(null)
const changePasswordSuccess = ref(null)
const inProgress = ref(false)
const loading = ref(true)
const tenantPrefrences = ref({})

// Router
const router = useRouter()

// Stores
const brandingStore = useBrandingStore()
const authStore = useAuthStore()
const modulesStore = useModulesStore()

const { t, __t } = useI18n() // Use the new composable
const { successNotification } = useNotifications()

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

const usePassword = computed(() => {
  return tenantPrefrences.value.showPassword
})

// Methods
const handleChangePassword = async () => {
  changePasswordError.value = null
  changePasswordSuccess.value = null
  inProgress.value = true

  try {
    // Get the token from auth store
    const encryptedToken = authStore.twoFactorAuthToken
    if (!encryptedToken) {
      throw new Error('Authentication token not found. Please login again.')
    }

    // Decode and parse the token
    const decryptedToken = atob(encryptedToken)
    const tokenJson = JSON.parse(decryptedToken)

    if (data.value.password && data.value.confirmPassword && Object.keys(tokenJson).length) {
      // Call the API with data object and token
      await changePasswordForRequesteApi(data.value, tokenJson.access_token)

      // Clear the two factor auth token
      authStore.setTwoFactorAuthToken(null)

      // Show success notification like Vue 2
      successNotification({
        message: t('success'),
        description: __t('password_reset_success'),
      })

      // Redirect to login with short delay like Vue 2
      setTimeout(() => {
        router.push({ name: 'auth.login' })
      }, 300)
    }
  } catch (error) {
    changePasswordError.value = getErrorMessage(error)
  } finally {
    inProgress.value = false
  }
}

const goToLogin = () => {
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
  getTenantPreferenceApi().then((prefData) => {
    tenantPrefrences.value = prefData || {}
    loading.value = false
  })
})
</script>
