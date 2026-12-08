<template>
  <AuthPageShell v-if="!loading" class="reset-password-rebrand">
    <!-- Header -->
    <div class="auth-header">
      <h1 class="auth-title">{{ t('reset_password') }}</h1>
    </div>

    <MAlert
      v-if="error || linkError"
      :closable="false"
      type="error"
      :show-icon="true"
      banner
      class="!mb-4"
    >
      <div class="!mx-3">{{ error || linkError }}</div>
    </MAlert>

    <FlotoForm
      v-if="!linkError"
      id="reset_password_form"
      name="reset_password_form"
      layout="vertical"
      @submit="handleResetPassword"
    >
      <PasswordInput
        id="password"
        v-model="password"
        vid="password"
        :placeholder="t('password')"
        :validation-label="t('password')"
        :use-policy="true"
        :policy-popover-position="'right'"
        rules="required"
        class="material-input"
      >
        <template v-slot:prefix>
          <MIcon name="lock" />
        </template>
      </PasswordInput>

      <PasswordInput
        id="confirm-password"
        v-model="confirmPassword"
        :placeholder="t('confirm_password')"
        :validation-label="t('confirm_password')"
        rules="required|confirmed:@password"
        class="material-input"
      >
        <template v-slot:prefix>
          <MIcon name="lock" />
        </template>
      </PasswordInput>

      <template #submit>
        <div class="auth-submit-row">
          <MButton
            id="reset-password-btn"
            block
            :loading="inProgress"
            type="submit"
            class="rounded auth-submit-btn font-semibold md-text-base"
          >
            {{ __t('submit') }}
          </MButton>
          <!-- <FlotoLink id="login-link" :to="loginRoute" class="auth-secondary-link">
            <small>{{ __t('login') }}</small>
          </FlotoLink> -->
        </div>
      </template>
    </FlotoForm>
  </AuthPageShell>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import AuthPageShell from '@modules/auth/components/auth-page-shell.vue'
import { useBrandingStore } from '@state/branding'
import { useI18n } from '@/composables/useI18n'
import { usePreferenceMethods } from '@state/preference/helpers'
import { validatePasswordResetTokenApi, changePasswordApi } from '@modules/auth/auth-api'
import PasswordInput from '@components/password-input.vue'

defineOptions({
  name: 'SystemResetPassword',
})

// Reactive data
const password = ref('')
const confirmPassword = ref('')
const inProgress = ref(false)
const loading = ref(true)
const linkError = ref(null)
const error = ref(null)

// Router
const router = useRouter()
const route = useRoute()

// Stores
const brandingStore = useBrandingStore()
const { t, __t } = useI18n()
const { fetchTenantPreferences } = usePreferenceMethods()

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

// Methods
const handleResetPassword = async () => {
  inProgress.value = true
  const uarToken = route.query.uarToken

  try {
    await changePasswordApi({ password: password.value }, uarToken)
    router.push({ name: 'auth.login' })
  } catch (e) {
    if (e.response?.data) {
      error.value = e.response.data.userMessage
    } else {
      error.value = t('error')
    }
  } finally {
    inProgress.value = false
  }
}

// Lifecycle
onMounted(async () => {
  const uarToken = route.query.uarToken
  if (!uarToken) {
    router.push({ name: 'auth.login' })
    return
  }

  // Fetch tenant preferences
  try {
    await fetchTenantPreferences()
  } catch (error) {}

  // Validate password reset token
  try {
    await validatePasswordResetTokenApi(uarToken)
    loading.value = false
  } catch (error) {
    if (error.response?.status !== 404) {
      loading.value = false
      linkError.value = error.response?.data?.userMessage || 'Invalid or expired reset link'
    } else {
      router.replace({ name: '404' })
    }
  }
})
</script>
