import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

vi.mock('moment', () => {
  // Moment is used two ways in static-page-script: `Moment.tz.guess()` for the
  // timezone and `Moment().valueOf()` for consentAcceptedTime, so the default
  // export must be callable AND carry a `tz` namespace.
  const Moment = vi.fn(() => ({ valueOf: () => 1700000000000 }))
  Moment.tz = { guess: vi.fn(() => 'Asia/Kolkata') }
  return { default: Moment }
})

const { mockFormSerialize } = vi.hoisted(() => ({
  mockFormSerialize: vi.fn(() => ({})),
}))
vi.mock('form-serialize', () => ({
  default: mockFormSerialize,
}))

vi.mock('@utils/password', () => ({
  getEncryptedPassword: vi.fn((p) => `enc_${p}`),
}))

import {
  elementIDs,
  onOtpFormSubmit,
  onMfaFormSubmit,
  onReserMfaByEmailClick,
  onResetPasswordFormSubmit,
  onChangePasswordForRequesterFormSubmit,
  onRequesterSelfSignupFormSubmit,
  onForgotPasswordClick,
  onSupportPortalClick,
  onTechnicianPortalClick,
} from '../static-page-script.js'

function createMockElement(overrides = {}) {
  return {
    onclick: null,
    classList: { toggle: vi.fn(), remove: vi.fn(), add: vi.fn() },
    ...overrides,
  }
}

describe('static-page-script extra coverage', () => {
  let elementMap

  beforeEach(() => {
    elementMap = {}
    vi.spyOn(document, 'getElementById').mockImplementation((id) => {
      if (!elementMap[id]) elementMap[id] = createMockElement()
      return elementMap[id]
    })
    mockFormSerialize.mockReturnValue({})
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('onOtpFormSubmit', () => {
    it('returns a promise', () => {
      const p = onOtpFormSubmit(vi.fn(), vi.fn(), 'tok')
      expect(p).toBeInstanceOf(Promise)
    })

    it('on click calls api with encrypted otp and resolves on success', async () => {
      const api = vi.fn().mockResolvedValue({ ok: true })
      const reject = vi.fn()
      mockFormSerialize.mockReturnValue({ otp: '123' })

      const p = onOtpFormSubmit(api, reject, 'tok')
      elementMap[elementIDs.SUBMIT_BUTTON].onclick({ preventDefault: vi.fn() })

      await expect(p).resolves.toEqual({ ok: true })
      expect(api).toHaveBeenCalledWith('tok', 'enc_123')
    })

    it('calls rejectFn on api error', async () => {
      const api = vi.fn().mockRejectedValue(new Error('bad'))
      const reject = vi.fn()
      mockFormSerialize.mockReturnValue({ otp: 'x' })

      onOtpFormSubmit(api, reject, 'tok')
      elementMap[elementIDs.SUBMIT_BUTTON].onclick({ preventDefault: vi.fn() })

      await new Promise((r) => setTimeout(r, 0))
      expect(reject).toHaveBeenCalled()
    })
  })

  describe('onMfaFormSubmit', () => {
    it('on click calls api and resolves', async () => {
      const api = vi.fn().mockResolvedValue({ x: 1 })
      mockFormSerialize.mockReturnValue({ otp: 'a' })

      const p = onMfaFormSubmit(api, vi.fn(), 'tk')
      elementMap[elementIDs.SUBMIT_BUTTON].onclick({ preventDefault: vi.fn() })

      await expect(p).resolves.toEqual({ x: 1 })
      expect(api).toHaveBeenCalledWith('tk', 'enc_a')
    })

    it('calls rejectFn on failure', async () => {
      const api = vi.fn().mockRejectedValue('err')
      const reject = vi.fn()
      mockFormSerialize.mockReturnValue({ otp: 'a' })

      onMfaFormSubmit(api, reject, 'tk')
      elementMap[elementIDs.SUBMIT_BUTTON].onclick({ preventDefault: vi.fn() })
      await new Promise((r) => setTimeout(r, 0))
      expect(reject).toHaveBeenCalledWith('err')
    })
  })

  describe('onReserMfaByEmailClick', () => {
    it('clicks the reset-by-email link and resolves', async () => {
      const api = vi.fn().mockResolvedValue({ ok: 1 })
      const p = onReserMfaByEmailClick(api, vi.fn(), 'tk')
      elementMap[elementIDs.MFA_RESET_BY_EMAIL_PAGE_LINK].onclick({ preventDefault: vi.fn() })
      await expect(p).resolves.toEqual({ ok: 1 })
      expect(api).toHaveBeenCalledWith('tk')
    })

    it('rejects on api error', async () => {
      const reject = vi.fn()
      const api = vi.fn().mockRejectedValue('e')
      onReserMfaByEmailClick(api, reject, 'tk')
      elementMap[elementIDs.MFA_RESET_BY_EMAIL_PAGE_LINK].onclick({ preventDefault: vi.fn() })
      await new Promise((r) => setTimeout(r, 0))
      expect(reject).toHaveBeenCalled()
    })
  })

  describe('onResetPasswordFormSubmit', () => {
    it('rejects when password is missing', () => {
      const reject = vi.fn()
      mockFormSerialize.mockReturnValue({})
      onResetPasswordFormSubmit(vi.fn(), reject, 'tk')
      elementMap[elementIDs.SUBMIT_BUTTON].onclick({ preventDefault: vi.fn() })
      expect(reject).toHaveBeenCalled()
    })

    it('rejects when confirm_password missing', () => {
      const reject = vi.fn()
      mockFormSerialize.mockReturnValue({ password: 'p' })
      onResetPasswordFormSubmit(vi.fn(), reject, 'tk')
      elementMap[elementIDs.SUBMIT_BUTTON].onclick({ preventDefault: vi.fn() })
      expect(reject).toHaveBeenCalled()
    })

    it('rejects when password and confirm differ', () => {
      const reject = vi.fn()
      mockFormSerialize.mockReturnValue({ password: 'p', confirm_password: 'q' })
      onResetPasswordFormSubmit(vi.fn(), reject, 'tk')
      elementMap[elementIDs.SUBMIT_BUTTON].onclick({ preventDefault: vi.fn() })
      expect(reject).toHaveBeenCalled()
    })

    it('calls api with encrypted password when valid', async () => {
      const api = vi.fn().mockResolvedValue({ ok: 1 })
      mockFormSerialize.mockReturnValue({ password: 'p', confirm_password: 'p' })
      const p = onResetPasswordFormSubmit(api, vi.fn(), 'tk')
      elementMap[elementIDs.SUBMIT_BUTTON].onclick({ preventDefault: vi.fn() })
      await expect(p).resolves.toEqual({ ok: 1 })
      expect(api).toHaveBeenCalledWith({ password: 'enc_p' }, 'tk')
    })
  })

  describe('onChangePasswordForRequesterFormSubmit', () => {
    it('rejects when old_password missing', () => {
      const reject = vi.fn()
      mockFormSerialize.mockReturnValue({})
      onChangePasswordForRequesterFormSubmit(vi.fn(), reject, 'tk')
      elementMap[elementIDs.SUBMIT_BUTTON].onclick({ preventDefault: vi.fn() })
      expect(reject).toHaveBeenCalled()
    })

    it('rejects when new_password missing', () => {
      const reject = vi.fn()
      mockFormSerialize.mockReturnValue({ old_password: 'o' })
      onChangePasswordForRequesterFormSubmit(vi.fn(), reject, 'tk')
      elementMap[elementIDs.SUBMIT_BUTTON].onclick({ preventDefault: vi.fn() })
      expect(reject).toHaveBeenCalled()
    })

    it('rejects when confirm_password missing', () => {
      const reject = vi.fn()
      mockFormSerialize.mockReturnValue({ old_password: 'o', new_password: 'n' })
      onChangePasswordForRequesterFormSubmit(vi.fn(), reject, 'tk')
      elementMap[elementIDs.SUBMIT_BUTTON].onclick({ preventDefault: vi.fn() })
      expect(reject).toHaveBeenCalled()
    })

    it('rejects when new_password !== confirm_password', () => {
      const reject = vi.fn()
      mockFormSerialize.mockReturnValue({
        old_password: 'o',
        new_password: 'n',
        confirm_password: 'x',
      })
      onChangePasswordForRequesterFormSubmit(vi.fn(), reject, 'tk')
      elementMap[elementIDs.SUBMIT_BUTTON].onclick({ preventDefault: vi.fn() })
      expect(reject).toHaveBeenCalled()
    })

    it('calls api with encrypted current and new password', async () => {
      const api = vi.fn().mockResolvedValue({ ok: 1 })
      mockFormSerialize.mockReturnValue({
        old_password: 'o',
        new_password: 'n',
        confirm_password: 'n',
      })
      const p = onChangePasswordForRequesterFormSubmit(api, vi.fn(), 'tk')
      elementMap[elementIDs.SUBMIT_BUTTON].onclick({ preventDefault: vi.fn() })
      await expect(p).resolves.toEqual({ ok: 1 })
      expect(api).toHaveBeenCalledWith({ currentPassword: 'enc_o', password: 'enc_n' }, 'tk')
    })
  })

  describe('onRequesterSelfSignupFormSubmit', () => {
    it('rejects when name missing', () => {
      const reject = vi.fn()
      mockFormSerialize.mockReturnValue({})
      onRequesterSelfSignupFormSubmit(vi.fn(), reject, 'tk')
      elementMap[elementIDs.SUBMIT_BUTTON].onclick({ preventDefault: vi.fn() })
      expect(reject).toHaveBeenCalled()
    })

    it('rejects when email missing', () => {
      const reject = vi.fn()
      mockFormSerialize.mockReturnValue({ name: 'N' })
      onRequesterSelfSignupFormSubmit(vi.fn(), reject, 'tk')
      elementMap[elementIDs.SUBMIT_BUTTON].onclick({ preventDefault: vi.fn() })
      expect(reject).toHaveBeenCalled()
    })

    it('calls api with name, email, timezone and consentAcceptedTime when valid', async () => {
      const api = vi.fn().mockResolvedValue({ id: 1 })
      mockFormSerialize.mockReturnValue({ name: 'N', email: 'e@e.com' })
      const p = onRequesterSelfSignupFormSubmit(api, vi.fn(), 'tk')
      elementMap[elementIDs.SUBMIT_BUTTON].onclick({ preventDefault: vi.fn() })
      await expect(p).resolves.toEqual({ id: 1 })
      expect(api).toHaveBeenCalledWith(
        {
          name: 'N',
          email: 'e@e.com',
          timezone: 'Asia/Kolkata',
          consentAcceptedTime: 1700000000000,
        },
        'tk'
      )
    })

    it('encrypts the password when the password field is present', async () => {
      const api = vi.fn().mockResolvedValue({ id: 1 })
      mockFormSerialize.mockReturnValue({
        name: 'N',
        email: 'e@e.com',
        password: 'secret',
        confirm_password: 'secret',
      })
      const p = onRequesterSelfSignupFormSubmit(api, vi.fn(), 'tk')
      elementMap[elementIDs.SUBMIT_BUTTON].onclick({ preventDefault: vi.fn() })
      await expect(p).resolves.toEqual({ id: 1 })
      const payload = api.mock.calls[0][0]
      expect(payload.password).toBe('enc_secret')
    })

    it('rejects when the password field is present but empty', () => {
      const reject = vi.fn()
      const api = vi.fn()
      mockFormSerialize.mockReturnValue({
        name: 'N',
        email: 'e@e.com',
        password: '   ',
        confirm_password: '   ',
      })
      onRequesterSelfSignupFormSubmit(api, reject, 'tk')
      elementMap[elementIDs.SUBMIT_BUTTON].onclick({ preventDefault: vi.fn() })
      expect(reject).toHaveBeenCalled()
      expect(api).not.toHaveBeenCalled()
    })

    it('rejects when the confirm password field is present but empty', () => {
      const reject = vi.fn()
      const api = vi.fn()
      mockFormSerialize.mockReturnValue({
        name: 'N',
        email: 'e@e.com',
        password: 'secret',
        confirm_password: '',
      })
      onRequesterSelfSignupFormSubmit(api, reject, 'tk')
      elementMap[elementIDs.SUBMIT_BUTTON].onclick({ preventDefault: vi.fn() })
      expect(reject).toHaveBeenCalled()
      expect(api).not.toHaveBeenCalled()
    })

    it('rejects when password and confirm password do not match', () => {
      const reject = vi.fn()
      const api = vi.fn()
      mockFormSerialize.mockReturnValue({
        name: 'N',
        email: 'e@e.com',
        password: 'secret',
        confirm_password: 'different',
      })
      onRequesterSelfSignupFormSubmit(api, reject, 'tk')
      elementMap[elementIDs.SUBMIT_BUTTON].onclick({ preventDefault: vi.fn() })
      expect(reject).toHaveBeenCalled()
      expect(api).not.toHaveBeenCalled()
    })

    it('omits password from the payload when the field is absent', async () => {
      const api = vi.fn().mockResolvedValue({ id: 1 })
      mockFormSerialize.mockReturnValue({ name: 'N', email: 'e@e.com' })
      const p = onRequesterSelfSignupFormSubmit(api, vi.fn(), 'tk')
      elementMap[elementIDs.SUBMIT_BUTTON].onclick({ preventDefault: vi.fn() })
      await expect(p).resolves.toEqual({ id: 1 })
      expect(api.mock.calls[0][0]).not.toHaveProperty('password')
    })

    it('passes through extra admin-authored fields, trimmed and non-empty', async () => {
      const api = vi.fn().mockResolvedValue({ id: 1 })
      mockFormSerialize.mockReturnValue({
        name: 'N',
        email: 'e@e.com',
        contactNo: '  12345  ',
        company: '',
      })
      const p = onRequesterSelfSignupFormSubmit(api, vi.fn(), 'tk')
      elementMap[elementIDs.SUBMIT_BUTTON].onclick({ preventDefault: vi.fn() })
      await expect(p).resolves.toEqual({ id: 1 })
      const payload = api.mock.calls[0][0]
      expect(payload.contactNo).toBe('12345')
      expect(payload).not.toHaveProperty('company')
    })

    it('does not pass through reserved keys verbatim', async () => {
      const api = vi.fn().mockResolvedValue({ id: 1 })
      mockFormSerialize.mockReturnValue({
        name: 'N',
        email: 'e@e.com',
        password: 'secret',
        confirm_password: 'secret',
        captcha: 'abcd',
      })
      const p = onRequesterSelfSignupFormSubmit(api, vi.fn(), { token: 'tk' })
      elementMap[elementIDs.SUBMIT_BUTTON].onclick({ preventDefault: vi.fn() })
      await expect(p).resolves.toEqual({ id: 1 })
      const payload = api.mock.calls[0][0]
      // confirm_password is client-side only; captcha goes into captchaInfo
      expect(payload).not.toHaveProperty('confirm_password')
      expect(payload).not.toHaveProperty('captcha')
    })

    it('merges the typed offline captcha value into the token argument', async () => {
      const api = vi.fn().mockResolvedValue({ id: 1 })
      mockFormSerialize.mockReturnValue({ name: 'N', email: 'e@e.com', captcha: 'abcd' })
      const p = onRequesterSelfSignupFormSubmit(api, vi.fn(), { token: 'tk' })
      elementMap[elementIDs.SUBMIT_BUTTON].onclick({ preventDefault: vi.fn() })
      await expect(p).resolves.toEqual({ id: 1 })
      expect(api.mock.calls[0][1]).toEqual({ token: 'tk', captcha: 'abcd' })
    })

    it('passes the token through unchanged when no offline captcha is typed', async () => {
      const api = vi.fn().mockResolvedValue({ id: 1 })
      mockFormSerialize.mockReturnValue({ name: 'N', email: 'e@e.com' })
      const token = { token: 'tk' }
      const p = onRequesterSelfSignupFormSubmit(api, vi.fn(), token)
      elementMap[elementIDs.SUBMIT_BUTTON].onclick({ preventDefault: vi.fn() })
      await expect(p).resolves.toEqual({ id: 1 })
      expect(api.mock.calls[0][1]).toBe(token)
    })

    it('rejects with the api error when the api call fails', async () => {
      const reject = vi.fn()
      const api = vi.fn().mockRejectedValue(new Error('boom'))
      mockFormSerialize.mockReturnValue({ name: 'N', email: 'e@e.com' })
      onRequesterSelfSignupFormSubmit(api, reject, 'tk')
      elementMap[elementIDs.SUBMIT_BUTTON].onclick({ preventDefault: vi.fn() })
      await vi.waitFor(() => expect(reject).toHaveBeenCalled())
      expect(reject.mock.calls[0][0]).toBeInstanceOf(Error)
    })
  })

  describe('onForgotPasswordClick', () => {
    it('resolves when forgot-password link is clicked', async () => {
      const p = onForgotPasswordClick()
      elementMap[elementIDs.FORGOT_PASSWORD_PAGE_LINK].onclick({ preventDefault: vi.fn() })
      await expect(p).resolves.toBeUndefined()
    })
  })

  describe('onSupportPortalClick', () => {
    it('toggles active on support link and removes from tech link', async () => {
      const p = onSupportPortalClick()
      elementMap[elementIDs.SUPPORT_PORTAL_LINK].onclick({ preventDefault: vi.fn() })
      await expect(p).resolves.toBeUndefined()
      expect(elementMap[elementIDs.SUPPORT_PORTAL_LINK].classList.toggle).toHaveBeenCalledWith(
        'active'
      )
      expect(elementMap[elementIDs.TECH_PORTAL_LINK].classList.remove).toHaveBeenCalledWith(
        'active'
      )
    })
  })

  describe('onTechnicianPortalClick', () => {
    it('toggles active on tech link and removes from support link', async () => {
      const p = onTechnicianPortalClick()
      elementMap[elementIDs.TECH_PORTAL_LINK].onclick({ preventDefault: vi.fn() })
      await expect(p).resolves.toBeUndefined()
      expect(elementMap[elementIDs.TECH_PORTAL_LINK].classList.toggle).toHaveBeenCalledWith(
        'active'
      )
      expect(elementMap[elementIDs.SUPPORT_PORTAL_LINK].classList.remove).toHaveBeenCalledWith(
        'active'
      )
    })
  })
})
