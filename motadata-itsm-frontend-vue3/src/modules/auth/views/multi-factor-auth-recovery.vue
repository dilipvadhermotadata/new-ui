<template>
  <AuthPageShell class="mfa-recovery-page">
    <!-- Header -->
    <div class="auth-header">
      <h1 v-if="branding.loginScreenPreference === 'separate_login_screen'" class="auth-title">
        {{
          isCurrentLoginForPortal ? branding.customerPortalTitle : branding.technicianPortalTitle
        }}
      </h1>
      <h1 v-else class="auth-title">
        {{ branding.name }}
      </h1>
      <p class="auth-subtitle mfa-recovery-heading">Recovery Code</p>
      <p class="auth-subtitle">
        Enter one of the recovery codes that you received when you first setup two-factor
        authentication.
      </p>
    </div>

    <MAlert v-if="authError" :closable="false" type="error" banner class="!mb-4">
      <div class="mx-3">{{ __t('invalid_credentials') }}</div>
    </MAlert>

    <FlotoForm layout="vertical" @submit="handleVarify">
      <PasswordInput
        v-model="password"
        :placeholder="`${t('recovery_code')}`"
        always-visible
        :validation-label="`${t('recovery_code')}`"
        autofocus
        rules="required"
        class="material-input"
      >
        <template v-slot:prefix>
          <MIcon name="key" />
        </template>
      </PasswordInput>

      <template #submit>
        <div class="auth-submit-row">
          <MButton
            block
            :loading="inProgress"
            type="submit"
            class="rounded auth-submit-btn font-semibold md-text-base"
          >
            {{ __t('verify') }}
          </MButton>
          <FlotoLink :to="{ name: 'auth.login' }" class="auth-secondary-link !self-center">
            <small>{{ t('back_to_login') }}</small>
          </FlotoLink>
        </div>
      </template>
    </FlotoForm>
  </AuthPageShell>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import PasswordInput from '@components/password-input.vue'
import {
  useSupportPortalConfigComputed,
  useSupportPortalConfigMethods,
} from '@state/support-portal-config/helpers'
import { useAuthComputed, useAuthMethods } from '@state/auth/helpers'
import { usePreferenceMethods } from '@state/preference/helpers'
import { useBrandingStore } from '@state/branding'
import { useCurrentModule } from '@composables/useCurrentModule'
import { useModules } from '@composables/useModules'
import { useI18n } from '@/composables/useI18n'
import { validateMultiFactorAuthRecoveryApi } from '@src/modules/auth/auth-api'
import AuthPageShell from '@modules/auth/components/auth-page-shell.vue'

defineOptions({
  name: 'MultiFactorAuthRecovery',
})
// Router and route
const router = useRouter()
const route = useRoute()

// Stores and composables
const brandingStore = useBrandingStore()
const currentModule = useCurrentModule()
const modules = useModules()
const { __t, t, tc } = useI18n()

// State from composables
const supportPortalConfig = useSupportPortalConfigComputed()
const { fetchConfigs } = useSupportPortalConfigMethods()
const { twoFactorAuthToken, branding: brandingFromAuth } = useAuthComputed()
const { setToken, changeLoginType, setTwoFactorAuthToken, refreshUser, logout } = useAuthMethods()
const { fetchPreferences } = usePreferenceMethods()

// Reactive data
const isCurrentLoginForPortal = ref(route.query.portal)
const authError = ref(null)
const password = ref('')
const inProgress = ref(false)

// Computed properties
const branding = computed(() => {
  return (
    brandingStore.branding || {
      name: 'ITSM Portal',
      loginScreenPreference: 'combined_login_screen',
      customerPortalTitle: 'Customer Portal',
      technicianPortalTitle: 'Technician Portal',
    }
  )
})

const companyLogo = computed(() => {
  return brandingStore.logo || '/images/default-logo.png'
})

const homeRoute = computed(() => '/')

// Initialize on mount
onMounted(() => {
  // Set page title - equivalent to page() function in Vue 2
  document.title = __t('login')
  fetchConfigs()
})
// Methods
const handleVarify = () => {
  inProgress.value = true
  const encryptedToken = twoFactorAuthToken.value
  const decryptedToken = atob(encryptedToken)
  const tokenJson = JSON.parse(decryptedToken)
  if (password.value && Object.keys(tokenJson).length) {
    return validateMultiFactorAuthRecoveryApi(tokenJson.access_token, password.value)
      .then((data) => {
        // The real token bundle comes back from /validate/mfa/recoverycode.
        // tokenJson only holds the short-lived challenge, dead once redeemed.
        setToken(data)
        // set user login type
        const loginType = route.query.portal ? 'support-portal' : 'technician'
        changeLoginType(loginType)
        // set two factor authentivation token null after succesfully login
        setTwoFactorAuthToken(null)
        // get user
        refreshUser({ pageReload: true }).then((user) => {
          inProgress.value = false
          if (user) {
            if (user.userType === 'requester' && !isCurrentLoginForPortal.value) {
              logout()
              authError.value = true
              inProgress.value = false
              return
            }
            fetchPreferences().then((preference) => {
              const isProductSetupRedirection = !preference.isSetupCompleted && user.superAdminRole
              // Redirect to the originally requested page, or to the home page
              if (route.query.redirectFrom) {
                if (isProductSetupRedirection) {
                  router.replace(modules.getModuleRoute('product-setup'))
                  return
                }
                router.replace(route.query.redirectFrom)
              } else if (branding.value.loginScreenPreference === 'single_login_screen') {
                if (user.userType === 'requester') {
                  router.replace(modules.getModuleRoute('support-portal'))
                } else {
                  if (isProductSetupRedirection) {
                    router.replace(modules.getModuleRoute('product-setup'))
                    return
                  }
                  router.replace(modules.getModuleRoute('dashboard'))
                }
              } else {
                if (isCurrentLoginForPortal.value) {
                  router.replace(modules.getModuleRoute('support-portal'))
                } else {
                  if (isProductSetupRedirection) {
                    router.replace(modules.getModuleRoute('product-setup'))
                    return
                  }
                  router.replace(modules.getModuleRoute('dashboard'))
                }
              }
            })
          } else {
            authError.value = true
          }
        })
      })
      .catch((error) => {
        if ((error.response || {}).status === 401) {
          return router.push({ name: 'auth.login' })
        }
        inProgress.value = false
      })
  }
}
</script>
