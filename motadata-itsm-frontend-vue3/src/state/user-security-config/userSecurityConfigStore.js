import { defineStore } from 'pinia'
import { getUserSecurityApi } from './api'

export const useUserSecurityConfigStore = defineStore('userSecurityConfig', {
  state: () => ({
    config: {},
  }),
  getters: {
    lockUserAccount: (state) => state.config.lockUserAccount,
    loginAttempts: (state) => state.config.loginAttempts,
    sessionIdleTimeOutUnit: (state) => state.config.sessionIdleTimeOutUnit,
    sessionTimeOutUnit: (state) => state.config.sessionTimeOutUnit,
    sessionIdleTimeOut: (state) => state.config.sessionIdleTimeOut,
    sessionTimeOut: (state) => state.config.sessionTimeOut,
    disabledConcurrentLoggedIn: (state) => state.config.disabledConcurrentLoggedIn,
    enableCaptcha: (state) => state.config.enableCaptcha,
    captchaType: (state) => state.config.captchaType,
    loginMethod: (state) => state.config.loginMethod,
    enabledForgotPassword: (state) => state.config.enabledForgotPassword,
    site: (state) => state.config.site,
    secret: (state) => state.config.secret,
    enableCaptchaForGuestUser: (state) => state.config.enableCaptchaForGuestUser,
    enabledGoogleLogin: (state) => state.config.enabledGoogleLogin,
    googleWebClientId: (state) => state.config.googleWebClientId,
    enabled2fa: (state) =>
      state.config.enabled2fa && state.config.twoFactorAuthenticationType === 'two_factor',
    enabledMfa: (state) =>
      state.config.enabled2fa && state.config.twoFactorAuthenticationType === 'multi_factor',
  },
  actions: {
    async init() {
      await this.fetch()
    },
    async fetch() {
      const data = await getUserSecurityApi()
      this.config = Object.freeze(data)
      return data
    },
    destroy() {
      this.config = {}
    },
  },
})
