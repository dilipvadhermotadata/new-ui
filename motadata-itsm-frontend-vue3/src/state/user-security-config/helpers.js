import { storeToRefs } from 'pinia'
import { useUserSecurityConfigStore } from './userSecurityConfigStore'

export const useUserSecurityConfigComputed = () => {
  const store = useUserSecurityConfigStore()
  const {
    enabled2fa,
    enabledMfa,
    lockUserAccountOnFailedLogin,
    loginAttempts,
    sessionIdleTimeOutUnit,
    sessionTimeOutUnit,
    sessionIdleTimeOut,
    sessionTimeOut,
    disabledConcurrentLoggedIn,
    enableCaptcha,
    captchaType,
    enabledForgotPassword,
    site,
    secret,
    enableCaptchaForGuestUser,
    enabledGoogleLogin,
    googleWebClientId,
    loginMethod,
  } = storeToRefs(store)

  return {
    enabled2fa,
    enabledMfa,
    lockUserAccountOnFailedLogin,
    loginAttempts,
    sessionIdleTimeOutUnit,
    sessionTimeOutUnit,
    sessionIdleTimeOut,
    sessionTimeOut,
    disabledConcurrentLoggedIn,
    enableCaptcha,
    captchaType,
    enabledForgotPassword,
    site,
    secret,
    enableCaptchaForGuestUser,
    enabledGoogleLogin,
    googleWebClientId,
    loginMethod,
  }
}

export const useUserSecurityConfigMethods = () => {
  const store = useUserSecurityConfigStore()
  return {
    fetchUserSecurityConfigs: store.fetch,
    initUserSecurityConfig: store.init,
    destroyUserSecurityConfig: store.destroy,
  }
}

export { useUserSecurityConfigStore }
