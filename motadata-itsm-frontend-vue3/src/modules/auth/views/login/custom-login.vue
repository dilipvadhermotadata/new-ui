<template>
  <div v-html="pageContent"></div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Moment from 'moment'
import { useAuthStore } from '@/state/auth/authStore'
import { useBrandingComputed } from '@/state/branding/helpers'
import { useUserSecurityConfigStore } from '@/state/user-security-config'
import { usePreferenceStore } from '@/state/preference'
import { useLicenseComputed } from '@/state/license/helpers'
import { useModulesStore } from '@/state/modulesStore'
import { useI18n } from '@/composables/useI18n'
import { loginApi } from '@/state/auth/api'
import { gerateCaptchaApi } from '@/components/captcha/api'
import {
  getEmailTwoFactorAuthApi,
  googleSSOLoginApi,
  getSsoHandshakeApi,
} from '@/modules/auth/auth-api'
import { isCaptchaEnabled } from '@/components/captcha/utils'
import { load } from 'recaptcha-v3'
import {
  elementIDs,
  onForgotPasswordClick,
  onLoginFormSubmit,
  displayMessage,
  onSupportPortalClick,
  onTechnicianPortalClick,
  createCaptchaImage,
  onRefreshButtonClick,
  hideFormItems,
  onLoginWithGoogle,
} from '@/js/static-page-script'
import { useNotifications } from '@/composables/useNotifications'
import { isUserConsentRequired } from '@/modules/auth/user-consent-guard'

const API_JS_URL = 'https://accounts.google.com/gsi/client'

defineOptions({
  name: 'CustomLogin',
})

// Props
defineProps({
  pageContent: { type: String, default: undefined },
})

// Composables
const route = useRoute()
const router = useRouter()
const { t, __t } = useI18n()

// Stores
const authStore = useAuthStore()
const brandingComputed = useBrandingComputed()
const userSecurityConfigStore = useUserSecurityConfigStore()
const preferenceStore = usePreferenceStore()
const licenseComputed = useLicenseComputed()
const modulesStore = useModulesStore()

// Reactive data
const authError = ref(null)
const showAuthError = ref(false)
const isCurrentLoginForPortal = ref(true)
const captchaConfig = ref({})
const action = ref('loginFormCaptcha')
const googleInitialized = ref(false)
const recaptcha = ref(undefined)
const captcha = ref({
  captcha: '',
  token: null,
})
const isDirty = ref(false)
const processing = ref(false)

// Computed properties
const lockUserAccountOnFailedLogin = computed(() => {
  return userSecurityConfigStore.lockUserAccountOnFailedLogin || false
})

const enabledGoogleLogin = computed(() => {
  return userSecurityConfigStore.enabledGoogleLogin || false
})

const googleWebClientId = computed(() => {
  return userSecurityConfigStore.googleWebClientId || ''
})

const mspPortal = computed(() => {
  return licenseComputed.mspPortal?.value || false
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
  return __t('invalid_credentials')
})

// Methods
const handleSsoHandshake = async (handshakeToken) => {
  try {
    const response = await getSsoHandshakeApi(handshakeToken)
    const { oauthAccessToken, tokenExpirationSeconds, encodedSamlLogoutRequest } = response

    // Calculate token expiration
    const expiresAt = Moment()
      .add(tokenExpirationSeconds - 10, 's')
      .unix()

    // Set the SAML logout request if present
    if (encodedSamlLogoutRequest) {
      authStore.setSamlRequest(encodedSamlLogoutRequest)
    }

    // SSO users skip the app's own second factor entirely: the backend omits the
    // 2FA/MFA claims for SAML, Custom SSO and Google, so the handshake token is
    // directly usable and no OTP/TOTP/enrol screen is shown.
    // Set the token in the auth store
    authStore.setToken({
      access_token: oauthAccessToken,
      expires_at: expiresAt,
    })

    // Refresh the user
    const user = await authStore.refreshUser({ pageReload: true })
    if (user) {
      // Consent gate must run before any dashboard/portal redirect, otherwise
      // the consent screen is bypassed when login completes via SSO handshake.
      if (await isUserConsentRequired(user)) {
        return router.replace({ name: 'auth.user-consent' })
      }

      // for msp portal user will redirect always in support portal
      if (mspPortal.value) {
        authStore.changeLoginType('support-portal')
        return router.replace(modulesStore.getModuleRoute('support-portal'))
      }

      const loginType = user.userType === 'requester' ? 'support-portal' : 'technician-portal'
      authStore.changeLoginType(loginType)

      const preference = await preferenceStore.fetch()
      if (route.query.redirectUrl) {
        return router.replace(route.query.redirectUrl)
      }

      const isProductSetupRedirection = !preference.isSetupCompleted && user.superAdminRole
      if (loginType === 'technician-portal' && isProductSetupRedirection) {
        return router.replace(modulesStore.getModuleRoute('product-setup'))
      }

      const moduleToNavigate = loginType === 'technician-portal' ? 'dashboard' : 'support-portal'
      return router.replace(modulesStore.getModuleRoute(moduleToNavigate))
    } else {
      return router.replace({ name: '404' })
    }
  } catch (error) {
    authStore.setToken(null)
    authError.value = getErrorMessage(error)
  }
}

const rewalkSubmitFunction = () => {
  setTimeout(() => {
    const rejectFn = (e) => {
      authError.value = getErrorMessage(e)
      displayMessage(authFailedMessage.value, elementIDs.API_ERROR_MSG)
      generateCaptcha()
    }

    const captchaData = {
      ...(captcha.value.token ? { token: captcha.value.token } : {}),
      ...(captcha.value.captcha ? { captcha: captcha.value.captcha } : {}),
    }

    onLoginFormSubmit(loginApi, rejectFn, captchaData)
      .then(async (data) => {
        // Handle password expired
        if (data.uarToken) {
          useNotifications().errorNotification({
            message: __t('password_expired'),
            description: __t('set_new_password'),
          })
          router.push(
            modulesStore.getModuleRoute('auth', 'reset-password', {
              query: { uarToken: data.uarToken },
            })
          )
          return
        }

        // Handle requester password checking
        if (data.enabledRequesterPasswordChecking) {
          const b = btoa(JSON.stringify(data))
          authStore.setTwoFactorAuthToken(b)
          router.push(modulesStore.getModuleRoute('auth', 'change-password-for-requester'))
          return
        }

        // Handle two factor authentication
        if (data.enabled2FA) {
          try {
            const response = await getEmailTwoFactorAuthApi(data.access_token)
            const b = btoa(JSON.stringify(data))
            authStore.setTwoFactorAuthToken(b)

            return router.push(
              modulesStore.getModuleRoute('auth', '2fa-login', {
                query: {
                  portal: isCurrentLoginForPortal.value,
                  message: response.userMessage,
                  redirectFrom: route.query.redirectFrom,
                  ...(response.warningMessage ? { w_message: response.warningMessage } : {}),
                },
              })
            )
          } catch (error) {
            authError.value = getErrorMessage(error)
            return
          }
        }

        if (data.enabledMFA) {
          const b = btoa(JSON.stringify(data))
          authStore.setTwoFactorAuthToken(b)
          if (data.isMfaEnrolled) {
            return router.push(
              modulesStore.getModuleRoute('auth', 'mfa-login', {
                query: {
                  portal: isCurrentLoginForPortal.value,
                  redirectFrom: route.query.redirectFrom,
                },
              })
            )
          }
          return router.push(modulesStore.getModuleRoute('auth', 'mfa-enroll'))
        }

        // Regular login flow
        authStore.setToken(data)
        const loginType = isCurrentLoginForPortal.value ? 'support-portal' : 'technician'
        authStore.changeLoginType(loginType)

        const user = await authStore.refreshUser()
        if (user) {
          if (user.userType === 'requester' && !isCurrentLoginForPortal.value) {
            authStore.logout()
            authError.value = getErrorMessage()
            return
          }

          // Consent gate must run before any dashboard/portal redirect, otherwise
          // the consent screen is bypassed when login completes.
          if (await isUserConsentRequired(user)) {
            return router.replace({ name: 'auth.user-consent' })
          }

          // for msp portal user will redirect always in support portal
          if (mspPortal.value) {
            authStore.changeLoginType('support-portal')
            return router.replace(modulesStore.getModuleRoute('support-portal'))
          }

          const preference = await preferenceStore.fetch()
          const isProductSetupRedirection = !preference.isSetupCompleted && user.superAdminRole

          // Redirect logic
          if (route.query.redirectFrom && !isDirty.value) {
            if (isProductSetupRedirection) {
              return router.replace(modulesStore.getModuleRoute('product-setup'))
            }
            router.replace(route.query.redirectFrom)
          } else if (
            brandingComputed.branding.value?.loginScreenPreference === 'single_login_screen'
          ) {
            if (user.userType === 'requester') {
              router.replace(modulesStore.getModuleRoute('support-portal'))
            } else {
              if (isProductSetupRedirection) {
                return router.replace(modulesStore.getModuleRoute('product-setup'))
              }
              router.replace(modulesStore.getModuleRoute('dashboard'))
            }
          } else {
            if (isCurrentLoginForPortal.value) {
              router.replace(modulesStore.getModuleRoute('support-portal'))
            } else {
              if (isProductSetupRedirection) {
                return router.replace(modulesStore.getModuleRoute('product-setup'))
              }
              router.replace(modulesStore.getModuleRoute('dashboard'))
            }
          }
        } else {
          authError.value = getErrorMessage()
        }
      })
      .catch((error) => {
        authError.value = getErrorMessage(error)
      })

    // Setup other click handlers
    onForgotPasswordClick().then(() => {
      router.replace(modulesStore.getModuleRoute('auth', 'forgot-password'))
    })

    onSupportPortalClick().then(() => {
      handleLoginChange(true)
    })

    onTechnicianPortalClick().then(() => {
      handleLoginChange(false)
    })

    onLoginWithGoogle().then(() => {
      handleLoginWithGoogle()
    })
  }, 2000)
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

const handleLoginChange = (value) => {
  isCurrentLoginForPortal.value = value
  isDirty.value = true
}

const getCaptchaConfig = async () => {
  const data = await userSecurityConfigStore.fetch()
  captchaConfig.value = data
  return data
}

const init = (config) => {
  if (config.captchaType === 'online' && config.site) {
    load(config.site, {
      autoHideBadge: false,
      explicitRenderParameters: {
        badge: 'bottomright',
      },
    }).then((recaptchaInstance) => {
      recaptcha.value = recaptchaInstance
      recaptchaInstance.showBadge()
      recaptchaInstance.execute(action.value).then((token) => {
        captcha.value.token = token
      })
    })
  }
}

const generateCaptcha = async () => {
  try {
    const data = await gerateCaptchaApi()
    const imageSrc = `data:image/png;base64,${data.captchaImage}`
    createCaptchaImage(imageSrc)

    onRefreshButtonClick().then(() => {
      generateCaptcha()
    })

    rewalkSubmitFunction()
    captcha.value = { captcha: '', token: data.token }
  } catch (error) {
    console.error('Failed to generate captcha:', error)
  }
}

// Login with Google
const loadGoogleJs = () => {
  return new Promise((resolve) => {
    if (googleInitialized.value) {
      return resolve() // Avoid loading the script again
    }

    const scriptElement = document.createElement('script')
    scriptElement.type = 'application/javascript'
    scriptElement.src = API_JS_URL
    scriptElement.onload = () => {
      googleInitialized.value = true
      initializeGoogleSignIn()
      resolve()
    }
    document.body.appendChild(scriptElement)
  })
}

const initializeGoogleSignIn = () => {
  window.google.accounts.id.initialize({
    client_id: googleWebClientId.value,
    callback: handleCredentialResponse,
  })

  window.google.accounts.id.renderButton(
    document.getElementById('google_sso_button'), // target the button reference
    { theme: 'outline', size: 'large' } // customize button appearance
  )
}

const handleCredentialResponse = (response) => {
  const idToken = response.credential
  processing.value = true

  // Now pass the idToken to your backend for verification
  googleSSOLoginApi(idToken)
    .then((data) => {
      processing.value = false
      router.replace(
        modulesStore.getModuleRoute('auth', 'login', {
          query: {
            mid: data.token,
            expires_in: data.expires_in,
          },
        })
      )
    })
    .catch(() => {
      processing.value = false
    })
}

const handleLoginWithGoogle = () => {
  if (processing.value) {
    return
  }

  // Trigger the sign-in flow (no need to reload scripts or initialize)
  window.google.accounts.id.prompt() // Opens the Google sign-in prompt
}

// Watchers
watch(enabledGoogleLogin, {
  immediate: true,
  handler(newValue) {
    if (newValue) {
      loadGoogleJs()
    }
  },
})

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

  // Handle legacy SSO flow (can be removed once migration is complete)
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

    try {
      const user = await authStore.refreshUser({ pageReload: true })
      if (user) {
        // for msp portal user will redirect always in support portal
        if (mspPortal.value) {
          authStore.changeLoginType('support-portal')
          return router.replace(modulesStore.getModuleRoute('support-portal'))
        }

        const loginType = user.userType === 'requester' ? 'support-portal' : 'technician-portal'
        authStore.changeLoginType(loginType)

        const preference = await preferenceStore.fetch()
        if (route.query.redirectUrl) {
          return router.replace(route.query.redirectUrl)
        }

        const isProductSetupRedirection = !preference.isSetupCompleted && user.superAdminRole
        if (loginType === 'technician-portal' && isProductSetupRedirection) {
          return router.replace(modulesStore.getModuleRoute('product-setup'))
        }

        const moduleToNavigate = loginType === 'technician-portal' ? 'dashboard' : 'support-portal'
        return router.replace(modulesStore.getModuleRoute(moduleToNavigate))
      } else {
        return router.replace({ name: '404' })
      }
    } catch (error) {
      authStore.setToken(null)
      return router.replace({ name: '404' })
    }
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

// Lifecycle hooks
onMounted(async () => {
  if (hasSsoQuery()) {
    return consumeSsoQuery()
  }

  // Handle login screen preference
  if (brandingComputed.branding.value?.loginScreenPreference === 'single_login_screen') {
    hideFormItems(elementIDs.SUPPORT_PORTAL_LINK, elementIDs.TECH_PORTAL_LINK)
  }

  // Handle route query parameters
  if (route.query.loginType === 'technician-portal') {
    isCurrentLoginForPortal.value = false
  } else if (route.query.loginType === 'support-portal') {
    isCurrentLoginForPortal.value = true
  }

  // Setup captcha
  try {
    const data = await getCaptchaConfig()
    const hasCaptcha = isCaptchaEnabled(data, action.value)
    if (hasCaptcha) {
      if (data.captchaType !== 'online') {
        generateCaptcha()
      } else {
        init(data)
        hideFormItems([elementIDs.CAPTCHA, elementIDs.REFRESH_BTN])
      }
    } else {
      hideFormItems([elementIDs.CAPTCHA, elementIDs.REFRESH_BTN])
    }
  } catch (error) {
    console.error('Failed to setup captcha:', error)
  }

  // Setup submit function
  rewalkSubmitFunction()
})

onBeforeUnmount(() => {
  recaptcha.value && recaptcha.value.hideBadge()
})
</script>
