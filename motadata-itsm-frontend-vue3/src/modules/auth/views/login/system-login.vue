<template>
  <AuthPageShell v-if="!loading">
    <!-- Portal switcher (segmented control) -->
    <div
      v-if="branding.loginScreenPreference === 'separate_login_screen'"
      class="auth-portal-switcher"
    >
      <button
        id="toggle-login-type-customer-btn"
        type="button"
        class="auth-portal-tab"
        :class="{ active: isCurrentLoginForPortal }"
        @click="() => handleLoginChange(true)"
      >
        {{ branding.customerPortalTitle }}
      </button>
      <button
        id="toggle-login-type-technician-btn"
        type="button"
        class="auth-portal-tab"
        :class="{ active: !isCurrentLoginForPortal }"
        @click="() => handleLoginChange(false)"
      >
        {{ branding.technicianPortalTitle }}
      </button>
    </div>

    <!-- Header -->
    <div class="auth-header">
      <h1
        v-if="branding.loginScreenPreference === 'separate_login_screen'"
        class="auth-title portal-type"
      >
        {{
          isCurrentLoginForPortal ? branding.customerPortalTitle : branding.technicianPortalTitle
        }}
      </h1>
      <h1 v-else class="auth-title portal-type">
        {{ branding.name }}
      </h1>
      <p class="auth-subtitle">{{ signInToContinue }}</p>
    </div>

    <MAlert v-if="authError" :closable="false" type="error" :show-icon="false" banner class="!mb-4">
      <div class="mx-3">{{ authFailedMessage }}</div>
    </MAlert>

    <FlotoForm
      v-if="showLoginForm"
      id="login_form"
      name="login_form"
      layout="vertical"
      @submit="handleLogin"
    >
      <FlotoFormItem
        id="username"
        v-model="username"
        name="username"
        auto-focus
        :validation-label="emailValidationPlaceholder"
        :placeholder="emailValidationPlaceholder"
        input-class=""
        class="material-input input-item"
        :rules="emailValidationRules"
      >
        <template v-slot:prefix>
          <MIcon name="user" />
        </template>
      </FlotoFormItem>
      <PasswordInput
        id="password"
        v-model="password"
        name="password"
        :placeholder="passwordText"
        :validation-label="passwordText"
        :enabled-encryption="false"
        rules="required"
        class="material-input"
      >
        <template v-slot:prefix>
          <MIcon name="lock" />
        </template>
      </PasswordInput>
      <div class="!px-1 !py-1">
        <Captcha :key="captchaRenderCount" v-model="captcha" action="loginFormCaptcha" />
      </div>

      <FlotoLink
        v-if="enabledForgotPassword"
        id="forgot-passoword-link"
        :to="forgotPasswordRoute"
        class="auth-secondary-link"
      >
        <small class="flex justify-end">{{ __t('forgot_password') }}?</small>
      </FlotoLink>

      <template #submit>
        <div class="auth-submit-row">
          <MButton
            id="login-btn"
            block
            :loading="inProgress"
            type="submit"
            class="rounded auth-submit-btn font-semibold md-text-base"
          >
            {{ __t('sign_in') }}
          </MButton>
        </div>
      </template>
    </FlotoForm>

    <MDivider v-if="enabledGoogleLogin || ssoConfig.ssoEnabled" class="auth-divider"
      >{{ loginWith }}
    </MDivider>
    <div class="auth-social-row">
      <a v-if="enabledGoogleLogin" class="auth-social-item">
        <GoogleSSOButton v-if="enabledGoogleLogin" :google-web-client-id="googleWebClientId" />
      </a>
      <template v-if="ssoConfig.ssoEnabled && (ssoConfig.ssoConfigs || []).length > 0">
        <a
          v-for="provider in ssoConfig.ssoConfigs"
          :key="provider.id"
          :href="`/api/public/sso/${provider.id}/authenticate`"
          class="auth-social-item"
        >
          <div
            :id="provider.name"
            type="button"
            block
            class="p-0 rounded auth-sso-btn font-semibold md-text-lg flex min-w-0"
          >
            <div class="flex flex-1 items-center justify-center px-4 min-w-0 gap-3">
              <div class="flex shrink-0 auth-provider-img">
                <img
                  v-if="provider.ssoProvider === 'azure_ad'"
                  src="/images/ms-symbollockup_mssymbol.png"
                  height="22px"
                  width="22px"
                />
                <img
                  v-else-if="provider.ssoIconUrl"
                  :src="provider.ssoIconUrl"
                  height="22px"
                  width="22px"
                />
              </div>
              <div
                class="min-w-0 text-ellipsis"
                :title="
                  provider.ssoProvider === 'azure_ad'
                    ? 'Sign in with Microsoft'
                    : provider.loginButtonText || provider.name
                "
              >
                {{
                  provider.ssoProvider === 'azure_ad'
                    ? 'Sign in with Microsoft'
                    : provider.loginButtonText || provider.name
                }}
              </div>
            </div>
          </div>
        </a>
      </template>
    </div>
  </AuthPageShell>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import Moment from 'moment'
import Captcha from '@components/captcha/captcha.vue'
import PasswordInput from '@components/password-input.vue'
import GoogleSSOButton from '@components/google-sso-button.vue'
import AuthPageShell from '@modules/auth/components/auth-page-shell.vue'

import { useAuthStore } from '@state/auth/authStore'
import { useBrandingStore } from '@state/branding'
import { useUserSecurityConfigStore } from '@state/user-security-config'
import { useSsoConfigStore } from '@state/sso-config'
import { usePreferenceStore } from '@state/preference'
import { useLicenseStore } from '@state/license'
import { useSupportPortalConfigStore } from '@state/support-portal-config'
import { useModulesStore } from '@state/modulesStore'
import { useNotifications } from '@/composables/useNotifications'
import { loginApi, logoutApi } from '@state/auth/api'
import { getEmailTwoFactorAuthApi, getSsoHandshakeApi } from '@modules/auth/auth-api'
import { isUserConsentRequired } from '@modules/auth/user-consent-guard'
import { useOrganizationComputed } from '@state/organization/helpers'

defineOptions({
  name: 'SystemLogin',
})

// Router and i18n
const route = useRoute()
const router = useRouter()

// Use global i18n scope for translations
const { t, tc, __t } = useI18n()

// Translation computed properties
const signInToContinue = computed(() => tc('sign_in_to_continue'))
const signIn = computed(() => __t('sign_in'))
const forgotPassword = computed(() => __t('forgot_password'))
const loginWith = computed(() => tc('login_with'))
const passwordText = computed(() => t('password'))
const emailText = computed(() => __t('email'))
const logonNameText = computed(() => __t('logon_name'))
const emailOrLogonText = computed(() => __t('email_or_logon'))
const invalidCredentialsText = computed(() => __t('invalid_credentials'))

// Stores
const authStore = useAuthStore()
const brandingStore = useBrandingStore()
const userSecurityConfigStore = useUserSecurityConfigStore()
const ssoConfigStore = useSsoConfigStore()
const preferenceStore = usePreferenceStore()
const licenseStore = useLicenseStore()
const supportPortalConfigStore = useSupportPortalConfigStore()
const modulesStore = useModulesStore()
const { organization } = useOrganizationComputed()

// Composables
const { errorNotification } = useNotifications()

// Reactive data
// Initialize portal login with smart defaults
let isCurrentLoginForPortal = ref(true) // Default to support-portal for compatibility

// Priority order for determining initial portal type:
// 1. Explicit loginType query param
if (route.query.loginType === 'support-portal') {
  isCurrentLoginForPortal.value = true
} else if (route.query.loginType === 'technician-portal') {
  isCurrentLoginForPortal.value = false
}
// 2. Portal query param (for backward compatibility)
else if (route.query.portal === 'true' || route.query.portal === true) {
  isCurrentLoginForPortal.value = true
} else if (route.query.portal === 'false' || route.query.portal === false) {
  isCurrentLoginForPortal.value = false
}
// 3. Default remains true (support-portal). redirectFrom must not pick technician mode:
// /technician/me rejects requesters, while /cportal/requester/me serves every user and
// main.vue moves technicians to technician mode and refetches.

const username = ref('')
const password = ref('')
const captcha = ref({})
const authError = ref(null)
const showAuthError = ref(false)
const inProgress = ref(false)
const loading = ref(true)
const isDirty = ref(false)
const captchaRenderCount = ref(0)

// Computed properties
const branding = computed(() => {
  return (
    brandingStore.branding || {
      name: 'ITSM Portal',
      loginScreenPreference: 'unified_login_screen',
      customerPortalTitle: 'Customer Portal',
      technicianPortalTitle: 'Technician Portal',
    }
  )
})

const companyLogo = computed(() => {
  return brandingStore.logo || '/images/default-logo.png'
})

const homeRoute = computed(() => '/')

const forgotPasswordRoute = computed(() => '/forgot-password')

const loginMethod = computed(() => {
  return userSecurityConfigStore.loginMethod || 'email_and_logon_name'
})

const lockUserAccountOnFailedLogin = computed(() => {
  return userSecurityConfigStore.lockUserAccountOnFailedLogin || false
})

const enabledForgotPassword = computed(() => userSecurityConfigStore.enabledForgotPassword)

const allowRegistration = computed(() => {
  return supportPortalConfigStore.allowRegistration || false
})

const enabledGoogleLogin = computed(() => {
  return userSecurityConfigStore.enabledGoogleLogin || false
})

const googleWebClientId = computed(() => {
  return userSecurityConfigStore.googleWebClientId || ''
})

const ssoConfig = computed(() => {
  return ssoConfigStore.ssoConfig || { ssoEnabled: false }
})

const mspPortal = computed(() => {
  return licenseStore.mspPortal || false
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

const showLoginForm = computed(() => {
  const config = ssoConfig.value
  if (config.ssoEnabled && config.enforceSsoLoginOnly) {
    const scopeAll = (config.ssoApplicationScope || 'all_users') === 'all_users'
    const hasExclusions = Boolean(config.excludeTechnicianEnabled)
    return !(scopeAll && !hasExclusions)
  }
  return true
})

const authFailedMessage = computed(() => {
  if (
    lockUserAccountOnFailedLogin.value ||
    showAuthError.value ||
    authError.value !== 'Bad credentials'
  ) {
    // eslint-disable-next-line
    showAuthError.value = false
    return authError.value
  }
  return invalidCredentialsText.value
})

// Methods
const handleLoginChange = (value) => {
  isCurrentLoginForPortal.value = value
  isDirty.value = true
}

const handleLogin = async () => {
  if (inProgress.value) {
    return
  }

  inProgress.value = true
  authError.value = null
  showAuthError.value = false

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
    const data = await loginApi(username.value, password.value, additionalParams)

    // Handle password expired
    if (data.uarToken) {
      errorNotification({
        message: __t('password_expired'),
        description: __t('set_new_password'),
      })
      router.push({
        name: 'auth.reset-password',
        query: { uarToken: data.uarToken },
      })
      return
    }

    // Handle requester password checking
    if (data.enabledRequesterPasswordChecking) {
      // Encode token for temporary authentication
      const encodedToken = btoa(JSON.stringify(data))
      // Set two factor authentication token in store
      authStore.setTwoFactorAuthToken(encodedToken)

      router.push({ name: 'auth.change-password-for-requester' })
      return
    }

    // Handle 2FA
    if (data.enabled2FA) {
      try {
        const twoFactorResponse = await getEmailTwoFactorAuthApi(data.access_token)

        // Encode token for two factor authentication
        const encodedToken = btoa(JSON.stringify(data))
        // Set two factor authentication token in store
        authStore.setTwoFactorAuthToken(encodedToken)

        router.push({
          name: 'auth.2fa-login',
          query: {
            portal: isCurrentLoginForPortal.value,
            message: twoFactorResponse.userMessage,
            redirectFrom: route.query.redirectFrom,
            ...(twoFactorResponse.warningMessage
              ? { w_message: twoFactorResponse.warningMessage }
              : {}),
          },
        })
        return
      } catch (error) {
        authError.value = getErrorMessage(error)
        showAuthError.value = true
        return
      }
    }

    // Handle MFA
    if (data.enabledMFA) {
      // Encode token for multi factor authentication
      const encodedToken = btoa(JSON.stringify(data))
      // Set two factor authentication token in store
      authStore.setTwoFactorAuthToken(encodedToken)

      if (data.isMfaEnrolled) {
        router.push({
          name: 'auth.mfa-login',
          query: {
            portal: isCurrentLoginForPortal.value,
            redirectFrom: route.query.redirectFrom,
          },
        })
      } else {
        router.push({ name: 'auth.mfa-enroll' })
      }
      return
    }

    // Regular login flow

    // Store auth data
    authStore.setToken(data)

    // /cportal/requester/me serves every user type, so the chosen tab can't make /me fail;
    // main.vue moves technicians to technician mode and refetches /technician/me.
    authStore.changeLoginType('support-portal')

    // Get user and handle routing
    try {
      const user = await authStore.refreshUser()
      inProgress.value = false

      // getUser() returns the error instead of throwing, e.g. a 401 from the MSP company rule
      if (user && !(user instanceof Error)) {
        let organizationData = organization.value
        if (!organizationData || Object.keys(organizationData).length === 0) {
          try {
            organizationData = await organization.fetch()
          } catch (error) {
            organizationData = organization.value
          }
        }
        const requiresServiceOpsSetup = user.tenantAdmin && !organizationData?.productSetupDone

        if (requiresServiceOpsSetup) {
          router.replace('/serviceops-setup')
          return
        }

        if (user.userType === 'requester' && !isCurrentLoginForPortal.value && !route.meta.public) {
          authStore.logout()
          authError.value = getErrorMessage()
          inProgress.value = false
          return
        }

        // Consent gate must run before any dashboard/portal redirect. In Vue 2
        // the app.vue user-consent watcher won this race; in Vue 3 the watcher
        // flushes earlier, so the dashboard redirect overrides it and consent
        // only flashes. Checking here keeps the consent screen sticky.
        if (await isUserConsentRequired(user)) {
          router.replace({ name: 'auth.user-consent' })
          return
        }

        // For MSP portal, always redirect to support portal
        if (mspPortal.value) {
          authStore.changeLoginType('support-portal')
          router.replace(modulesStore.getModuleRoute('support-portal'))
          return
        }

        // Only a super admin can be sent to product setup; both layouts load preferences on mount.
        const isProductSetupRedirection =
          !!user.superAdminRole && !(await preferenceStore.fetch()).isSetupCompleted

        if (route.query.redirectFrom && !isDirty.value) {
          if (isProductSetupRedirection) {
            router.replace(modulesStore.getModuleRoute('product-setup'))
            return
          }
          router.replace(route.query.redirectFrom)
          return
        } else if (branding.value.loginScreenPreference === 'single_login_screen') {
          if (user.userType === 'requester') {
            router.replace(modulesStore.getModuleRoute('support-portal'))
          } else {
            if (isProductSetupRedirection) {
              router.replace(modulesStore.getModuleRoute('product-setup'))
              return
            }
            router.replace(modulesStore.getModuleRoute('dashboard'))
          }
        } else {
          if (isCurrentLoginForPortal.value || user.userType === 'requester') {
            router.replace(modulesStore.getModuleRoute('support-portal'))
          } else {
            if (isProductSetupRedirection) {
              router.replace(modulesStore.getModuleRoute('product-setup'))
              return
            }
            router.replace(modulesStore.getModuleRoute('dashboard'))
          }
        }
      } else {
        // logout() would also destroy branding and the other login-page stores, hiding the
        // portal tabs until a reload, so end only the failed session (/cportal/user/logout).
        logoutApi().catch(() => {})
        authStore.setUser(null)
        authStore.setToken(null)
        authError.value = getErrorMessage()
      }
    } catch (error) {
      authError.value = getErrorMessage(error)
      inProgress.value = false
    }
  } catch (error) {
    authError.value = getErrorMessage(error)
    captchaRenderCount.value++
  } finally {
    inProgress.value = false
  }
}

const getErrorMessage = (error) => {
  if (error && ((error.response || {}).data || {}).error === 'unauthorized') {
    showAuthError.value = true
    return ((error.response || {}).data || {}).error_description
  } else if (error && error.response && (error.response || {}).status === 429) {
    return __t('too_many_requests_try_after_sometimes')
  } else if (error) {
    return (
      ((error.response || {}).data || {}).error_description ||
      ((error.response || {}).data || {}).userMessage
    )
  }
  return __t('invalid_credentials')
}

const reset = () => {
  username.value = ''
  password.value = ''
}

const ssoLoginLink = (provider) => {
  window.open(`/api/public/sso/authenticate/${provider.id}`)
}

const handleSsoHandshake = async (handshakeToken) => {
  try {
    const response = await getSsoHandshakeApi(handshakeToken)
    const { oauthAccessToken, tokenExpirationSeconds, encodedSamlLogoutRequest } = response

    const expiresAt = Moment()
      .add(tokenExpirationSeconds - 10, 's')
      .unix()

    if (encodedSamlLogoutRequest) {
      authStore.setSamlRequest(encodedSamlLogoutRequest)
    }

    // SSO users skip the app's own second factor entirely: the backend omits the
    // 2FA/MFA claims for SAML, Custom SSO and Google, so the handshake token is
    // directly usable and no OTP/TOTP/enrol screen is shown.
    authStore.setToken({
      access_token: oauthAccessToken,
      expires_at: expiresAt,
    })

    try {
      const user = await authStore.refreshUser()
      if (user) {
        // Consent gate must run before any dashboard/portal redirect,
        // otherwise the consent screen is bypassed when login completes
        // via SSO handshake.
        if (await isUserConsentRequired(user)) {
          return router.replace({ name: 'auth.user-consent' })
        }

        if (mspPortal.value) {
          authStore.changeLoginType('support-portal')
          return router.replace('/support-portal')
        }

        const loginType = user.userType === 'requester' ? 'support-portal' : 'technician-portal'
        authStore.changeLoginType(loginType)

        const preference = await preferenceStore.fetch()
        if (route.query.redirectUrl) {
          return router.replace(route.query.redirectUrl)
        }

        const isProductSetupRedirection = !preference.isSetupCompleted && user.superAdminRole

        if (loginType === 'technician-portal' && isProductSetupRedirection) {
          router.replace(modulesStore.getModuleRoute('product-setup'))
          return
        }

        const moduleToNavigate = loginType === 'technician-portal' ? 'dashboard' : 'support-portal'
        return router.replace(modulesStore.getModuleRoute(moduleToNavigate))
      } else {
        return router.replace({ name: '404' })
      }
    } catch (error) {
      authStore.setToken(null)
      loading.value = false
      return router.replace({ name: 'auth.login' })
    }
  } catch (error) {
    authStore.setToken(null)
    loading.value = false
    return router.replace({ name: 'auth.login' })
  }
}

// SSO callbacks land back on this same route with only the query changed, so the
// component instance is reused and onMounted never fires again. The token has to
// be consumed from a watcher, otherwise the URL updates but no redirect happens.
const hasSsoQuery = () =>
  Boolean(route.query.sso_handshake || (route.query.mid && route.query.expires_in))

const consumeSsoQuery = async () => {
  // Handle SSO handshake token if present
  if (route.query.sso_handshake) {
    return handleSsoHandshake(route.query.sso_handshake)
  }

  // Handle legacy SSO flow
  if (route.query.mid && route.query.expires_in) {
    const expiresAt = Moment()
      .add(+route.query.expires_in - 10, 's')
      .unix()

    // Google / Custom SSO land here. Same rule as the handshake above: no second
    // factor for SSO, so `mid` is used as the access token directly.
    authStore.setToken({
      access_token: route.query.mid,
      expires_at: expiresAt,
    })

    if (route.query.SamlRequest) {
      authStore.setSamlRequest(route.query.SamlRequest)
    }

    return authStore
      .refreshUser()
      .then(async (user) => {
        if (user) {
          // Consent gate must run before any dashboard/portal redirect,
          // otherwise the consent screen is bypassed when login completes
          // via the legacy SSO flow.
          if (await isUserConsentRequired(user)) {
            return router.replace({ name: 'auth.user-consent' })
          }

          if (mspPortal.value) {
            authStore.changeLoginType('support-portal')
            return router.replace(modulesStore.getModuleRoute('support-portal'))
          }

          const loginType = user.userType === 'requester' ? 'support-portal' : 'technician-portal'
          authStore.changeLoginType(loginType)

          return preferenceStore.fetch().then((preference) => {
            if (route.query.redirectUrl) {
              return router.replace(route.query.redirectUrl)
            }

            const isProductSetupRedirection = !preference.isSetupCompleted && user.superAdminRole

            if (loginType === 'technician-portal' && isProductSetupRedirection) {
              router.replace(modulesStore.getModuleRoute('product-setup'))
              return
            }

            const moduleToNavigate =
              loginType === 'technician-portal' ? 'dashboard' : 'support-portal'
            return router.replace(modulesStore.getModuleRoute(moduleToNavigate))
          })
        } else {
          return router.replace({ name: '404' })
        }
      })
      .catch(() => {
        authStore.setToken(null)
        return router.replace({ name: '404' })
      })
  }
}

watch(
  () => [route.query.sso_handshake, route.query.mid, route.query.expires_in],
  () => {
    if (hasSsoQuery()) {
      consumeSsoQuery()
    }
  }
)

// Lifecycle
onMounted(async () => {
  if (hasSsoQuery()) {
    return consumeSsoQuery()
  }

  if (route.query.redirectUrl) {
    return router.replace(route.query.redirectUrl)
  }

  loading.value = false

  // Fetch required data (without preferences - those are fetched after login)
  try {
    await Promise.all([
      supportPortalConfigStore.fetch(),
      userSecurityConfigStore.fetch(),
      ssoConfigStore.fetch(),
      licenseStore.fetch(),
    ])
  } catch (error) {}

  // Set two factor authentication token to null
  authStore.setTwoFactorAuthToken(null)
})

// SSO enforcement scope drives whether the local credential fields render at all, so the
// rule is exposed for direct assertion rather than inferred from the stubbed form markup.
defineExpose({ showLoginForm })
</script>
