import { describe, it, expect } from 'vitest'
import { isCaptchaEnabled } from '../utils'

describe('captcha/utils', () => {
  const baseConfig = {
    enableCaptcha: true,
    captchaEnableModules: ['sign_in_form', 'forgot_password_form', 'guest_user_request_creation_form', 'requester_sign_up_form'],
  }

  it('returns false when captcha is disabled', () => {
    expect(isCaptchaEnabled({ enableCaptcha: false, captchaEnableModules: [] }, 'loginFormCaptcha')).toBe(false)
  })

  it('returns true for loginFormCaptcha when sign_in_form is enabled', () => {
    expect(isCaptchaEnabled(baseConfig, 'loginFormCaptcha')).toBe(true)
  })

  it('returns true for forgotPasswordCaptcha', () => {
    expect(isCaptchaEnabled(baseConfig, 'forgotPasswordCaptcha')).toBe(true)
  })

  it('returns true for requestFormCaptcha', () => {
    expect(isCaptchaEnabled(baseConfig, 'requestFormCaptcha')).toBe(true)
  })

  it('returns true for selfSignupFormCaptcha', () => {
    expect(isCaptchaEnabled(baseConfig, 'selfSignupFormCaptcha')).toBe(true)
  })

  it('returns false for unknown action', () => {
    expect(isCaptchaEnabled(baseConfig, 'unknownAction')).toBe(false)
  })

  it('returns false when module not in captchaEnableModules', () => {
    const config = { enableCaptcha: true, captchaEnableModules: [] }
    expect(isCaptchaEnabled(config, 'loginFormCaptcha')).toBe(false)
  })
})
