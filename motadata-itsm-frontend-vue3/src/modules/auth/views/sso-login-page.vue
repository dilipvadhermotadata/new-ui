<template>
  <AuthPageShell class="sso-login-rebrand">
    <!-- Header -->
    <div class="auth-header">
      <h1 class="auth-title portal-type">
        {{ branding.name }}
      </h1>
      <p class="auth-subtitle">
        {{ tc('sign_in_to_continue') }}
        {{ branding.customerPortalTitle }}
      </p>
    </div>

    <MAlert v-if="error" :closable="false" type="error" :show-icon="false" banner class="!mb-4">
      <div class="mx-3">{{ error }}</div>
    </MAlert>

    <FlotoForm layout="vertical" @submit="handleFormSubmit">
      <FlotoFormItem
        v-model="email"
        :validation-label="tc('email_or_logon')"
        :placeholder="tc('email_or_logon')"
        rules="required"
        class="material-input input-item"
      >
        <template v-slot:prefix>
          <MIcon name="envelope" />
        </template>
      </FlotoFormItem>
      <template #submit>
        <div class="auth-submit-row">
          <MButton
            :loading="inProgress"
            type="submit"
            block
            class="rounded auth-submit-btn font-semibold md-text-base"
          >
            {{ __t('submit') }}
          </MButton>
          <FlotoLink outline :to="supportPortalRoute" class="auth-secondary-link !self-center">
            <small>{{ t('back_with_icon') }}</small>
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
import { useBrandingStore } from '@state/branding'
import { useModulesStore } from '@state/modulesStore'
import { useI18n } from '@/composables/useI18n'
import { checkIsExcludeSSOUserAPi } from '../auth-api'

defineOptions({
  name: 'SsoLoginPage',
})

// Reactive data
const email = ref('')
const inProgress = ref(false)
const error = ref(null)

// Router
const router = useRouter()

// Stores
const brandingStore = useBrandingStore()
const modulesStore = useModulesStore()
const { t, __t, tc } = useI18n()

// Computed properties
const branding = computed(() => {
  return (
    brandingStore.branding || {
      name: 'ITSM Portal',
      customerPortalTitle: 'Customer Portal',
    }
  )
})

const companyLogo = computed(() => {
  return brandingStore.logo || '/images/default-logo.png'
})

const homeRoute = computed(() => '/')

const supportPortalRoute = computed(() => {
  return modulesStore.getModuleRoute('support-portal')
})

// Methods
const handleFormSubmit = async () => {
  if (email.value) {
    inProgress.value = true
    error.value = null
    try {
      const data = await checkIsExcludeSSOUserAPi(email.value)
      if (data === true) {
        // redirect to login page for do login
        const loginRoute = modulesStore.getModuleRoute('auth', 'login')
        router.replace({
          path: typeof loginRoute === 'string' ? loginRoute : loginRoute.path,
          query: {
            email: email.value,
          },
        })
      } else {
        window.open(
          `/api/public/sso/authenticate?useridentity=${encodeURIComponent(email.value)}`,
          '_self'
        )
      }
    } catch (err) {
      console.error('SSO Check Error:', err)
      error.value = err.message || 'An error occurred'
    } finally {
      inProgress.value = false
    }
  }
}

// Lifecycle
onMounted(() => {
  document.title = __t('sso_login')
})
</script>
