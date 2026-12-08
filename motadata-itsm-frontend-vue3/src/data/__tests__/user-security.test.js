import { describe, it, expect } from 'vitest'
import { transformUserSecurity, transformUserSecurityForServer } from '../user-security'

describe('user-security', () => {
  const fullInput = {
    enabled2fa: true,
    twoFactorAuthenticationType: 'totp',
    lockUserAccount: true,
    loginAttempts: 5,
    sessionIdleTimeOutUnit: 'minutes',
    sessionTimeOutUnit: 'hours',
    sessionIdleTimeOut: 30,
    sessionTimeOut: 8,
    disabledConcurrentLoggedIn: false,
    enableCaptcha: true,
    captchaType: 'recaptcha_v2',
    site: 'site-key',
    secret: 'secret-key',
    captchaEnableModules: ['login'],
    enabledGoogleLogin: true,
    googleWebClientId: 'web-client-id',
    googleAndroidClientId: 'android-client-id',
    googleIosClientId: 'ios-client-id',
    googleAndroidPackageId: 'com.test.app',
    googleAndroidSHA1CirtificateFingerPrint: 'sha1-fingerprint',
    googleIosBundelId: 'com.test.ios',
    googleIosAppleId: 'apple-id',
    googleIosTeamId: 'team-id',
    proxyConfigId: 10,
    loginMethod: 'local',
    enabledForgotPassword: true,
  }

  describe('transformUserSecurity', () => {
    it('transforms all fields', () => {
      const result = transformUserSecurity(fullInput)
      expect(result.enabled2fa).toBe(true)
      expect(result.lockUserAccount).toBe(true)
      expect(result.loginAttempts).toBe(5)
      expect(result.enableCaptcha).toBe(true)
      expect(result.enabledGoogleLogin).toBe(true)
      expect(result.proxyConfigId).toBe(10)
      expect(result.loginMethod).toBe('local')
    })
  })

  describe('transformUserSecurityForServer', () => {
    it('transforms for server with all security fields', () => {
      const result = transformUserSecurityForServer(fullInput)
      expect(result.enabled2fa).toBe(true)
      expect(result.proxyConfigId).toBe(10)
      expect(result.loginMethod).toBe('local')
      expect(result.enabledForgotPassword).toBe(true)
    })
  })

  describe('transformUserSecurity - additional branches', () => {
    it('defaults excludedUsersFrom2fa to empty array when absent', () => {
      const result = transformUserSecurity({})
      expect(result.excludedUsersFrom2fa).toEqual([])
    })

    it('defaults excludedUsersFrom2fa to empty array when null', () => {
      const result = transformUserSecurity({ excludedUsersFrom2fa: null })
      expect(result.excludedUsersFrom2fa).toEqual([])
    })

    it.each([0, null, undefined])('defaults loginAttempts to 3 when %s', (loginAttempts) => {
      expect(transformUserSecurity({ loginAttempts }).loginAttempts).toBe(3)
    })

    it('maps all google fields', () => {
      const result = transformUserSecurity({
        enabledGoogleLogin: true,
        googleWebClientId: 'web',
        googleAndroidClientId: 'android',
        googleIosClientId: 'ios',
        googleAndroidPackageId: 'pkg',
        googleAndroidSHA1CirtificateFingerPrint: 'sha1',
        googleIosBundelId: 'bundle',
        googleIosAppleId: 'apple',
        googleIosTeamId: 'team',
      })
      expect(result.googleWebClientId).toBe('web')
      expect(result.googleIosBundelId).toBe('bundle')
      expect(result.googleAndroidSHA1CirtificateFingerPrint).toBe('sha1')
    })
  })

  describe('transformUserSecurityForServer - additional branches', () => {
    it('defaults excludedUsersFrom2fa to empty array when null', () => {
      const result = transformUserSecurityForServer({ excludedUsersFrom2fa: null })
      expect(result.excludedUsersFrom2fa).toEqual([])
    })

    it('maps captcha fields', () => {
      const result = transformUserSecurityForServer({
        enableCaptcha: true,
        captchaType: 'recaptcha_v3',
        site: 'site-key',
        secret: 'secret-key',
        captchaEnableModules: ['portal', 'login'],
      })
      expect(result.captchaType).toBe('recaptcha_v3')
      expect(result.captchaEnableModules).toEqual(['portal', 'login'])
    })
  })
})
