import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// ─── Mock external dependencies ─────────────────────────────────────────────
vi.mock('moment', () => ({
  default: { tz: { guess: vi.fn(() => 'Asia/Kolkata') } },
}))

vi.mock('form-serialize', () => ({
  default: vi.fn(() => ({})),
}))

vi.mock('@utils/password', () => ({
  getEncryptedPassword: vi.fn((p) => `enc_${p}`),
}))

import {
  elementIDs,
  formValidationMap,
  scriptTagValidation,
  formTagValidation,
  inputTagValidation,
  buttonTagValidation,
  elementTagValidation,
  loginPageValidaion,
  forgotPasswordPageValidation,
  resetPasswordPageValidation,
  optPageValidation,
  mfaPageValidation,
  requesterResetPasswordPageValidation,
  requesterSelfRegisterPageValidation,
  successPageValidation,
  errorPageValidation,
  pageNotFoundPageValidation,
  onLoginWithGoogle,
} from '../static-page-script.js'

// ─── Mock $ Helper ──────────────────────────────────────────────────────────
/**
 * makeMockDollar builds a cheerio-like $ function from a map of
 * selector => response. The response can be { length, attribs, name }.
 *
 * Default responses for selectors not provided will be { length: 0 }.
 */
function makeMockDollar(selectorMap = {}, defaultLength = 0) {
  return (selector) => {
    if (selector in selectorMap) {
      const entry = selectorMap[selector]
      return {
        length: entry.length,
        0: { name: entry.name || 'div', attribs: entry.attribs || {} },
      }
    }
    return { length: defaultLength, 0: { name: 'div', attribs: {} } }
  }
}

/**
 * Builds a $ that returns valid responses for all selectors needed
 * by a happy-path login validation. Specific selectors can be overridden.
 */
function buildHappyLogin(overrides = {}) {
  const base = {
    script: { length: 0 },
    [`form#${elementIDs.CUSTOM_FORM}`]: { length: 1, name: 'form' },
    'input#username': { length: 1, name: 'input', attribs: { name: 'username', type: 'text' } },
    [`form#${elementIDs.CUSTOM_FORM} input#username`]: { length: 1 },
    'input#password': {
      length: 1,
      name: 'input',
      attribs: { name: 'password', type: 'password' },
    },
    [`form#${elementIDs.CUSTOM_FORM} input#password`]: { length: 1 },
    'input#captcha': { length: 1, name: 'input', attribs: { name: 'captcha', type: 'text' } },
    [`form#${elementIDs.CUSTOM_FORM} input#captcha`]: { length: 1 },
    'button#submit_btn': { length: 1, name: 'button', attribs: { type: 'button' } },
    [`form#${elementIDs.CUSTOM_FORM} button#submit_btn`]: { length: 1 },
    '#support_portal_link': { length: 1, name: 'a', attribs: {} },
    '#technician_portal_link': { length: 1, name: 'a', attribs: {} },
    '#api_error_message': { length: 1, name: 'div', attribs: {} },
    '#captcha_container': { length: 1, name: 'div', attribs: {} },
    '#refresh_btn': { length: 1, name: 'button', attribs: { type: 'button' } },
    '#forgot_password_page_link': { length: 1, name: 'a', attribs: {} },
  }
  return makeMockDollar({ ...base, ...overrides })
}

describe('static-page-script - validations', () => {
  // ── scriptTagValidation ─────────────────────────────────────────────────
  describe('scriptTagValidation', () => {
    it('returns null when no script tag', () => {
      const $ = makeMockDollar({ script: { length: 0 } })
      expect(scriptTagValidation($)).toBeNull()
    })

    it('returns error when one script tag', () => {
      const $ = makeMockDollar({ script: { length: 1 } })
      expect(scriptTagValidation($)).toBe('Script tag is not allowed.')
    })

    it('returns error when multiple script tags', () => {
      const $ = makeMockDollar({ script: { length: 3 } })
      expect(scriptTagValidation($)).toBe('Script tag is not allowed.')
    })
  })

  // ── formTagValidation ───────────────────────────────────────────────────
  describe('formTagValidation', () => {
    it('returns null with exactly one form', () => {
      const $ = makeMockDollar({ [`form#${elementIDs.CUSTOM_FORM}`]: { length: 1 } })
      expect(formTagValidation($)).toBeNull()
    })

    it('returns error when no form found', () => {
      const $ = makeMockDollar({ [`form#${elementIDs.CUSTOM_FORM}`]: { length: 0 } })
      expect(formTagValidation($)).toContain('not present')
    })

    it('returns error when multiple forms found', () => {
      const $ = makeMockDollar({ [`form#${elementIDs.CUSTOM_FORM}`]: { length: 2 } })
      expect(formTagValidation($)).toContain('more then one')
    })
  })

  // ── inputTagValidation ──────────────────────────────────────────────────
  describe('inputTagValidation', () => {
    it('returns null for valid input', () => {
      const $ = makeMockDollar({
        'input#username': { length: 1, attribs: { name: 'username', type: 'text' } },
        [`form#${elementIDs.CUSTOM_FORM} input#username`]: { length: 1 },
      })
      expect(inputTagValidation($, 'username')).toBeNull()
    })

    it('returns null for valid input with explicit type', () => {
      const $ = makeMockDollar({
        'input#password': { length: 1, attribs: { name: 'password', type: 'password' } },
        [`form#${elementIDs.CUSTOM_FORM} input#password`]: { length: 1 },
      })
      expect(inputTagValidation($, 'password', 'password')).toBeNull()
    })

    it('returns error when input missing', () => {
      const $ = makeMockDollar({ 'input#username': { length: 0 } })
      expect(inputTagValidation($, 'username')).toContain('not present')
    })

    it('returns error when multiple inputs found', () => {
      const $ = makeMockDollar({ 'input#username': { length: 2 } })
      expect(inputTagValidation($, 'username')).toContain('more then one')
    })

    it('returns error when input not inside form', () => {
      const $ = makeMockDollar({
        'input#username': { length: 1, attribs: { name: 'username', type: 'text' } },
        [`form#${elementIDs.CUSTOM_FORM} input#username`]: { length: 0 },
      })
      expect(inputTagValidation($, 'username')).toContain('must be inside Form tag')
    })

    it('returns error when name attribute mismatch', () => {
      const $ = makeMockDollar({
        'input#username': { length: 1, attribs: { name: 'wrong', type: 'text' } },
        [`form#${elementIDs.CUSTOM_FORM} input#username`]: { length: 1 },
      })
      expect(inputTagValidation($, 'username')).toContain('name attribute')
    })

    it('returns error when type attribute mismatch', () => {
      const $ = makeMockDollar({
        'input#password': { length: 1, attribs: { name: 'password', type: 'text' } },
        [`form#${elementIDs.CUSTOM_FORM} input#password`]: { length: 1 },
      })
      expect(inputTagValidation($, 'password', 'password')).toContain('type attribute')
    })
  })

  // ── buttonTagValidation ─────────────────────────────────────────────────
  describe('buttonTagValidation', () => {
    it('returns null for valid button', () => {
      const $ = makeMockDollar({
        'button#submit_btn': { length: 1, attribs: { type: 'button' } },
        [`form#${elementIDs.CUSTOM_FORM} button#submit_btn`]: { length: 1 },
      })
      expect(buttonTagValidation($, 'submit_btn')).toBeNull()
    })

    it('returns error when button missing', () => {
      const $ = makeMockDollar({ 'button#submit_btn': { length: 0 } })
      expect(buttonTagValidation($, 'submit_btn')).toContain('not present')
    })

    it('returns error when multiple buttons', () => {
      const $ = makeMockDollar({ 'button#submit_btn': { length: 2 } })
      expect(buttonTagValidation($, 'submit_btn')).toContain('more then one')
    })

    it('returns error when button not inside form', () => {
      const $ = makeMockDollar({
        'button#submit_btn': { length: 1, attribs: { type: 'button' } },
        [`form#${elementIDs.CUSTOM_FORM} button#submit_btn`]: { length: 0 },
      })
      expect(buttonTagValidation($, 'submit_btn')).toContain('must be inside Form tag')
    })

    it('returns error when button type wrong', () => {
      const $ = makeMockDollar({
        'button#submit_btn': { length: 1, attribs: { type: 'submit' } },
        [`form#${elementIDs.CUSTOM_FORM} button#submit_btn`]: { length: 1 },
      })
      expect(buttonTagValidation($, 'submit_btn')).toContain('type attribute')
    })
  })

  // ── elementTagValidation ────────────────────────────────────────────────
  describe('elementTagValidation', () => {
    it('returns null for valid element (no type filter)', () => {
      const $ = makeMockDollar({ '#some_el': { length: 1, name: 'div' } })
      expect(elementTagValidation($, 'some_el')).toBeNull()
    })

    it('returns null for valid element matching type list', () => {
      const $ = makeMockDollar({ '#api_error_message': { length: 1, name: 'div' } })
      expect(elementTagValidation($, 'api_error_message', ['div'])).toBeNull()
    })

    it('returns error when element not present', () => {
      const $ = makeMockDollar({ '#api_error_message': { length: 0 } })
      expect(elementTagValidation($, 'api_error_message', ['div'])).toContain('not present')
    })

    it('returns error when multiple elements present', () => {
      const $ = makeMockDollar({ '#api_error_message': { length: 2 } })
      expect(elementTagValidation($, 'api_error_message', ['div'])).toContain('more then one')
    })

    it('returns error when element type wrong', () => {
      const $ = makeMockDollar({ '#api_error_message': { length: 1, name: 'span' } })
      expect(elementTagValidation($, 'api_error_message', ['div'])).toContain('must be')
    })

    it('returns error when button type not "button"', () => {
      const $ = makeMockDollar({
        '#go_to_home': { length: 1, name: 'button', attribs: { type: 'submit' } },
      })
      expect(elementTagValidation($, 'go_to_home', ['button', 'a'])).toContain('type attribute')
    })

    it('returns null when button type is "button"', () => {
      const $ = makeMockDollar({
        '#go_to_home': { length: 1, name: 'button', attribs: { type: 'button' } },
      })
      expect(elementTagValidation($, 'go_to_home', ['button', 'a'])).toBeNull()
    })
  })

  // ── loginPageValidaion ──────────────────────────────────────────────────
  describe('loginPageValidaion', () => {
    it('returns null on happy path', () => {
      const $ = buildHappyLogin()
      expect(loginPageValidaion($)).toBeNull()
    })

    it('returns script tag error first', () => {
      const $ = buildHappyLogin({ script: { length: 1 } })
      expect(loginPageValidaion($)).toContain('Script tag')
    })

    it('returns form tag error when no form', () => {
      const $ = buildHappyLogin({ [`form#${elementIDs.CUSTOM_FORM}`]: { length: 0 } })
      expect(loginPageValidaion($)).toContain('Form tag')
    })

    it('returns username input error when missing', () => {
      const $ = buildHappyLogin({ 'input#username': { length: 0 } })
      expect(loginPageValidaion($)).toContain('username')
    })

    it('returns password input error when missing', () => {
      const $ = buildHappyLogin({ 'input#password': { length: 0 } })
      expect(loginPageValidaion($)).toContain('password')
    })

    it('returns captcha input error when missing', () => {
      const $ = buildHappyLogin({ 'input#captcha': { length: 0 } })
      expect(loginPageValidaion($)).toContain('captcha')
    })

    it('returns button error when submit_btn missing', () => {
      const $ = buildHappyLogin({ 'button#submit_btn': { length: 0 } })
      expect(loginPageValidaion($)).toContain('Button tag')
    })

    it('returns error when support_portal_link missing', () => {
      const $ = buildHappyLogin({ '#support_portal_link': { length: 0 } })
      expect(loginPageValidaion($)).toContain('support_portal_link')
    })

    it('returns error when technician_portal_link missing', () => {
      const $ = buildHappyLogin({ '#technician_portal_link': { length: 0 } })
      expect(loginPageValidaion($)).toContain('technician_portal_link')
    })

    it('returns error when api_error_message missing', () => {
      const $ = buildHappyLogin({ '#api_error_message': { length: 0 } })
      expect(loginPageValidaion($)).toContain('api_error_message')
    })

    it('returns error when captcha_container missing', () => {
      const $ = buildHappyLogin({ '#captcha_container': { length: 0 } })
      expect(loginPageValidaion($)).toContain('captcha_container')
    })

    it('returns error when refresh_btn missing', () => {
      const $ = buildHappyLogin({ '#refresh_btn': { length: 0 } })
      expect(loginPageValidaion($)).toContain('refresh_btn')
    })

    it('returns error when forgot_password_page_link missing', () => {
      const $ = buildHappyLogin({ '#forgot_password_page_link': { length: 0 } })
      expect(loginPageValidaion($)).toContain('forgot_password_page_link')
    })
  })

  // ── forgotPasswordPageValidation ────────────────────────────────────────
  describe('forgotPasswordPageValidation', () => {
    function buildHappy(overrides = {}) {
      return makeMockDollar({
        script: { length: 0 },
        [`form#${elementIDs.CUSTOM_FORM}`]: { length: 1, name: 'form' },
        'input#email_or_logon_name': {
          length: 1,
          attribs: { name: 'email_or_logon_name', type: 'text' },
        },
        [`form#${elementIDs.CUSTOM_FORM} input#email_or_logon_name`]: { length: 1 },
        'input#captcha': { length: 1, attribs: { name: 'captcha', type: 'text' } },
        [`form#${elementIDs.CUSTOM_FORM} input#captcha`]: { length: 1 },
        'button#submit_btn': { length: 1, name: 'button', attribs: { type: 'button' } },
        [`form#${elementIDs.CUSTOM_FORM} button#submit_btn`]: { length: 1 },
        '#api_error_message': { length: 1, name: 'div' },
        '#captcha_container': { length: 1, name: 'div' },
        '#refresh_btn': { length: 1, name: 'button', attribs: { type: 'button' } },
        '#login_page_link': { length: 1, name: 'a' },
        ...overrides,
      })
    }

    it('returns null on happy path', () => {
      expect(forgotPasswordPageValidation(buildHappy())).toBeNull()
    })

    it('returns script error first', () => {
      expect(forgotPasswordPageValidation(buildHappy({ script: { length: 1 } }))).toContain(
        'Script tag'
      )
    })

    it('returns form error when no form', () => {
      const $ = buildHappy({ [`form#${elementIDs.CUSTOM_FORM}`]: { length: 0 } })
      expect(forgotPasswordPageValidation($)).toContain('Form tag')
    })

    it('returns error when email input missing', () => {
      const $ = buildHappy({ 'input#email_or_logon_name': { length: 0 } })
      expect(forgotPasswordPageValidation($)).toContain('email_or_logon_name')
    })

    it('returns error when captcha missing', () => {
      const $ = buildHappy({ 'input#captcha': { length: 0 } })
      expect(forgotPasswordPageValidation($)).toContain('captcha')
    })

    it('returns error when submit_btn missing', () => {
      const $ = buildHappy({ 'button#submit_btn': { length: 0 } })
      expect(forgotPasswordPageValidation($)).toContain('Button tag')
    })

    it('returns error when api_error_message missing', () => {
      const $ = buildHappy({ '#api_error_message': { length: 0 } })
      expect(forgotPasswordPageValidation($)).toContain('api_error_message')
    })

    it('returns error when captcha_container missing', () => {
      const $ = buildHappy({ '#captcha_container': { length: 0 } })
      expect(forgotPasswordPageValidation($)).toContain('captcha_container')
    })

    it('returns error when refresh_btn missing', () => {
      const $ = buildHappy({ '#refresh_btn': { length: 0 } })
      expect(forgotPasswordPageValidation($)).toContain('refresh_btn')
    })

    it('returns error when login_page_link missing', () => {
      const $ = buildHappy({ '#login_page_link': { length: 0 } })
      expect(forgotPasswordPageValidation($)).toContain('login_page_link')
    })
  })

  // ── resetPasswordPageValidation ─────────────────────────────────────────
  describe('resetPasswordPageValidation', () => {
    function buildHappy(overrides = {}) {
      return makeMockDollar({
        script: { length: 0 },
        [`form#${elementIDs.CUSTOM_FORM}`]: { length: 1 },
        'input#password': { length: 1, attribs: { name: 'password', type: 'password' } },
        [`form#${elementIDs.CUSTOM_FORM} input#password`]: { length: 1 },
        'input#confirm_password': {
          length: 1,
          attribs: { name: 'confirm_password', type: 'password' },
        },
        [`form#${elementIDs.CUSTOM_FORM} input#confirm_password`]: { length: 1 },
        'button#submit_btn': { length: 1, attribs: { type: 'button' } },
        [`form#${elementIDs.CUSTOM_FORM} button#submit_btn`]: { length: 1 },
        '#api_error_message': { length: 1, name: 'div' },
        ...overrides,
      })
    }

    it('returns null on happy path', () => {
      expect(resetPasswordPageValidation(buildHappy())).toBeNull()
    })

    it('returns script error', () => {
      expect(resetPasswordPageValidation(buildHappy({ script: { length: 1 } }))).toContain(
        'Script tag'
      )
    })

    it('returns form error', () => {
      const $ = buildHappy({ [`form#${elementIDs.CUSTOM_FORM}`]: { length: 0 } })
      expect(resetPasswordPageValidation($)).toContain('Form tag')
    })

    it('returns password missing error', () => {
      const $ = buildHappy({ 'input#password': { length: 0 } })
      expect(resetPasswordPageValidation($)).toContain('password')
    })

    it('returns confirm_password missing error', () => {
      const $ = buildHappy({ 'input#confirm_password': { length: 0 } })
      expect(resetPasswordPageValidation($)).toContain('confirm_password')
    })

    it('returns submit_btn missing error', () => {
      const $ = buildHappy({ 'button#submit_btn': { length: 0 } })
      expect(resetPasswordPageValidation($)).toContain('Button tag')
    })

    it('returns api_error_message missing error', () => {
      const $ = buildHappy({ '#api_error_message': { length: 0 } })
      expect(resetPasswordPageValidation($)).toContain('api_error_message')
    })
  })

  // ── optPageValidation ───────────────────────────────────────────────────
  describe('optPageValidation', () => {
    function buildHappy(overrides = {}) {
      return makeMockDollar({
        script: { length: 0 },
        [`form#${elementIDs.CUSTOM_FORM}`]: { length: 1 },
        'input#otp': { length: 1, attribs: { name: 'otp', type: 'password' } },
        [`form#${elementIDs.CUSTOM_FORM} input#otp`]: { length: 1 },
        'button#submit_btn': { length: 1, attribs: { type: 'button' } },
        [`form#${elementIDs.CUSTOM_FORM} button#submit_btn`]: { length: 1 },
        '#refresh_btn': { length: 1, name: 'button', attribs: { type: 'button' } },
        '#api_error_message': { length: 1, name: 'div' },
        '#api_success_message': { length: 1, name: 'div' },
        '#login_page_link': { length: 1, name: 'a' },
        ...overrides,
      })
    }

    it('returns null on happy path', () => {
      expect(optPageValidation(buildHappy())).toBeNull()
    })

    it('returns script error', () => {
      expect(optPageValidation(buildHappy({ script: { length: 1 } }))).toContain('Script')
    })

    it('returns form missing error', () => {
      expect(
        optPageValidation(buildHappy({ [`form#${elementIDs.CUSTOM_FORM}`]: { length: 0 } }))
      ).toContain('Form')
    })

    it('returns otp input missing error', () => {
      expect(optPageValidation(buildHappy({ 'input#otp': { length: 0 } }))).toContain('otp')
    })

    it('returns submit_btn missing error', () => {
      expect(optPageValidation(buildHappy({ 'button#submit_btn': { length: 0 } }))).toContain(
        'Button'
      )
    })

    it('returns refresh_btn missing error', () => {
      expect(optPageValidation(buildHappy({ '#refresh_btn': { length: 0 } }))).toContain(
        'refresh_btn'
      )
    })

    it('returns api_error_message missing error', () => {
      expect(optPageValidation(buildHappy({ '#api_error_message': { length: 0 } }))).toContain(
        'api_error_message'
      )
    })

    it('returns api_success_message missing error', () => {
      expect(optPageValidation(buildHappy({ '#api_success_message': { length: 0 } }))).toContain(
        'api_success_message'
      )
    })

    it('returns login_page_link missing error', () => {
      expect(optPageValidation(buildHappy({ '#login_page_link': { length: 0 } }))).toContain(
        'login_page_link'
      )
    })
  })

  // ── mfaPageValidation ───────────────────────────────────────────────────
  describe('mfaPageValidation', () => {
    function buildHappy(overrides = {}) {
      return makeMockDollar({
        script: { length: 0 },
        [`form#${elementIDs.CUSTOM_FORM}`]: { length: 1 },
        'input#otp': { length: 1, attribs: { name: 'otp', type: 'password' } },
        [`form#${elementIDs.CUSTOM_FORM} input#otp`]: { length: 1 },
        'button#submit_btn': { length: 1, attribs: { type: 'button' } },
        [`form#${elementIDs.CUSTOM_FORM} button#submit_btn`]: { length: 1 },
        '#login_page_link': { length: 1, name: 'a' },
        '#recovery_code_link': { length: 1, name: 'a' },
        '#reset_mfa_by_email_link': { length: 1, name: 'a' },
        ...overrides,
      })
    }

    it('returns null on happy path', () => {
      expect(mfaPageValidation(buildHappy())).toBeNull()
    })

    it('returns script error', () => {
      expect(mfaPageValidation(buildHappy({ script: { length: 1 } }))).toContain('Script')
    })

    it('returns form missing error', () => {
      expect(
        mfaPageValidation(buildHappy({ [`form#${elementIDs.CUSTOM_FORM}`]: { length: 0 } }))
      ).toContain('Form')
    })

    it('returns otp missing error', () => {
      expect(mfaPageValidation(buildHappy({ 'input#otp': { length: 0 } }))).toContain('otp')
    })

    it('returns submit_btn missing error', () => {
      expect(mfaPageValidation(buildHappy({ 'button#submit_btn': { length: 0 } }))).toContain(
        'Button'
      )
    })

    it('returns login_page_link missing error', () => {
      expect(mfaPageValidation(buildHappy({ '#login_page_link': { length: 0 } }))).toContain(
        'login_page_link'
      )
    })

    it('returns recovery_code_link missing error', () => {
      expect(mfaPageValidation(buildHappy({ '#recovery_code_link': { length: 0 } }))).toContain(
        'recovery_code_link'
      )
    })

    it('returns reset_mfa_by_email_link missing error', () => {
      expect(
        mfaPageValidation(buildHappy({ '#reset_mfa_by_email_link': { length: 0 } }))
      ).toContain('reset_mfa_by_email_link')
    })
  })

  // ── requesterResetPasswordPageValidation ────────────────────────────────
  describe('requesterResetPasswordPageValidation', () => {
    function buildHappy(overrides = {}) {
      return makeMockDollar({
        script: { length: 0 },
        [`form#${elementIDs.CUSTOM_FORM}`]: { length: 1 },
        'input#old_password': {
          length: 1,
          attribs: { name: 'old_password', type: 'password' },
        },
        [`form#${elementIDs.CUSTOM_FORM} input#old_password`]: { length: 1 },
        'input#new_password': {
          length: 1,
          attribs: { name: 'new_password', type: 'password' },
        },
        [`form#${elementIDs.CUSTOM_FORM} input#new_password`]: { length: 1 },
        'input#confirm_password': {
          length: 1,
          attribs: { name: 'confirm_password', type: 'password' },
        },
        [`form#${elementIDs.CUSTOM_FORM} input#confirm_password`]: { length: 1 },
        'button#submit_btn': { length: 1, attribs: { type: 'button' } },
        [`form#${elementIDs.CUSTOM_FORM} button#submit_btn`]: { length: 1 },
        '#api_error_message': { length: 1, name: 'div' },
        ...overrides,
      })
    }

    it('returns null on happy path', () => {
      expect(requesterResetPasswordPageValidation(buildHappy())).toBeNull()
    })

    it('returns script error', () => {
      expect(
        requesterResetPasswordPageValidation(buildHappy({ script: { length: 1 } }))
      ).toContain('Script')
    })

    it('returns form error', () => {
      const $ = buildHappy({ [`form#${elementIDs.CUSTOM_FORM}`]: { length: 0 } })
      expect(requesterResetPasswordPageValidation($)).toContain('Form')
    })

    it('returns old_password missing error', () => {
      const $ = buildHappy({ 'input#old_password': { length: 0 } })
      expect(requesterResetPasswordPageValidation($)).toContain('old_password')
    })

    it('returns new_password missing error', () => {
      const $ = buildHappy({ 'input#new_password': { length: 0 } })
      expect(requesterResetPasswordPageValidation($)).toContain('new_password')
    })

    it('returns confirm_password missing error', () => {
      const $ = buildHappy({ 'input#confirm_password': { length: 0 } })
      expect(requesterResetPasswordPageValidation($)).toContain('confirm_password')
    })

    it('returns submit_btn missing error', () => {
      const $ = buildHappy({ 'button#submit_btn': { length: 0 } })
      expect(requesterResetPasswordPageValidation($)).toContain('Button')
    })

    it('returns api_error_message missing error', () => {
      const $ = buildHappy({ '#api_error_message': { length: 0 } })
      expect(requesterResetPasswordPageValidation($)).toContain('api_error_message')
    })
  })

  // ── requesterSelfRegisterPageValidation ─────────────────────────────────
  describe('requesterSelfRegisterPageValidation', () => {
    function buildHappy(overrides = {}) {
      return makeMockDollar({
        script: { length: 0 },
        [`form#${elementIDs.CUSTOM_FORM}`]: { length: 1 },
        'input#name': { length: 1, attribs: { name: 'name', type: 'text' } },
        [`form#${elementIDs.CUSTOM_FORM} input#name`]: { length: 1 },
        'input#email': { length: 1, attribs: { name: 'email', type: 'email' } },
        [`form#${elementIDs.CUSTOM_FORM} input#email`]: { length: 1 },
        'input#captcha': { length: 1, attribs: { name: 'captcha', type: 'text' } },
        [`form#${elementIDs.CUSTOM_FORM} input#captcha`]: { length: 1 },
        'button#submit_btn': { length: 1, attribs: { type: 'button' } },
        [`form#${elementIDs.CUSTOM_FORM} button#submit_btn`]: { length: 1 },
        '#api_error_message': { length: 1, name: 'div' },
        '#captcha_container': { length: 1, name: 'div' },
        '#refresh_btn': { length: 1, name: 'button', attribs: { type: 'button' } },
        '#cancel_btn': { length: 1, name: 'button', attribs: { type: 'button' } },
        ...overrides,
      })
    }

    it('returns null on happy path', () => {
      expect(requesterSelfRegisterPageValidation(buildHappy())).toBeNull()
    })

    it('returns script error', () => {
      expect(
        requesterSelfRegisterPageValidation(buildHappy({ script: { length: 1 } }))
      ).toContain('Script')
    })

    it('returns form error', () => {
      const $ = buildHappy({ [`form#${elementIDs.CUSTOM_FORM}`]: { length: 0 } })
      expect(requesterSelfRegisterPageValidation($)).toContain('Form')
    })

    it('returns name missing error', () => {
      expect(
        requesterSelfRegisterPageValidation(buildHappy({ 'input#name': { length: 0 } }))
      ).toContain('name')
    })

    it('returns email missing error', () => {
      expect(
        requesterSelfRegisterPageValidation(buildHappy({ 'input#email': { length: 0 } }))
      ).toContain('email')
    })

    it('returns captcha missing error', () => {
      expect(
        requesterSelfRegisterPageValidation(buildHappy({ 'input#captcha': { length: 0 } }))
      ).toContain('captcha')
    })

    it('returns submit_btn missing error', () => {
      expect(
        requesterSelfRegisterPageValidation(buildHappy({ 'button#submit_btn': { length: 0 } }))
      ).toContain('Button')
    })

    it('returns api_error_message missing error', () => {
      expect(
        requesterSelfRegisterPageValidation(buildHappy({ '#api_error_message': { length: 0 } }))
      ).toContain('api_error_message')
    })

    it('returns captcha_container missing error', () => {
      expect(
        requesterSelfRegisterPageValidation(buildHappy({ '#captcha_container': { length: 0 } }))
      ).toContain('captcha_container')
    })

    it('returns refresh_btn missing error', () => {
      expect(
        requesterSelfRegisterPageValidation(buildHappy({ '#refresh_btn': { length: 0 } }))
      ).toContain('refresh_btn')
    })

    it('returns cancel_btn missing error', () => {
      expect(
        requesterSelfRegisterPageValidation(buildHappy({ '#cancel_btn': { length: 0 } }))
      ).toContain('cancel_btn')
    })
  })

  // ── successPageValidation ───────────────────────────────────────────────
  describe('successPageValidation', () => {
    function buildHappy(overrides = {}) {
      return makeMockDollar({
        script: { length: 0 },
        '#api_success_message': { length: 1, name: 'div' },
        '#go_to_home': { length: 1, name: 'a' },
        ...overrides,
      })
    }

    it('returns null on happy path', () => {
      expect(successPageValidation(buildHappy())).toBeNull()
    })

    it('returns script error', () => {
      expect(successPageValidation(buildHappy({ script: { length: 1 } }))).toContain('Script')
    })

    it('returns api_success_message missing error', () => {
      expect(
        successPageValidation(buildHappy({ '#api_success_message': { length: 0 } }))
      ).toContain('api_success_message')
    })

    it('returns go_to_home missing error', () => {
      expect(successPageValidation(buildHappy({ '#go_to_home': { length: 0 } }))).toContain(
        'go_to_home'
      )
    })
  })

  // ── errorPageValidation ─────────────────────────────────────────────────
  describe('errorPageValidation', () => {
    function buildHappy(overrides = {}) {
      return makeMockDollar({
        script: { length: 0 },
        '#api_error_message': { length: 1, name: 'div' },
        '#go_to_home': { length: 1, name: 'a' },
        ...overrides,
      })
    }

    it('returns null on happy path', () => {
      expect(errorPageValidation(buildHappy())).toBeNull()
    })

    it('returns script error', () => {
      expect(errorPageValidation(buildHappy({ script: { length: 1 } }))).toContain('Script')
    })

    it('returns api_error_message missing error', () => {
      expect(errorPageValidation(buildHappy({ '#api_error_message': { length: 0 } }))).toContain(
        'api_error_message'
      )
    })

    it('returns go_to_home missing error', () => {
      expect(errorPageValidation(buildHappy({ '#go_to_home': { length: 0 } }))).toContain(
        'go_to_home'
      )
    })
  })

  // ── pageNotFoundPageValidation ──────────────────────────────────────────
  describe('pageNotFoundPageValidation', () => {
    function buildHappy(overrides = {}) {
      return makeMockDollar({
        script: { length: 0 },
        '#go_to_home': { length: 1, name: 'a' },
        ...overrides,
      })
    }

    it('returns null on happy path', () => {
      expect(pageNotFoundPageValidation(buildHappy())).toBeNull()
    })

    it('returns script error', () => {
      expect(pageNotFoundPageValidation(buildHappy({ script: { length: 1 } }))).toContain(
        'Script'
      )
    })

    it('returns go_to_home missing error', () => {
      expect(pageNotFoundPageValidation(buildHappy({ '#go_to_home': { length: 0 } }))).toContain(
        'go_to_home'
      )
    })
  })

  // ── formValidationMap ───────────────────────────────────────────────────
  describe('formValidationMap', () => {
    it('maps page_login to loginPageValidaion', () => {
      expect(formValidationMap.page_login).toBe(loginPageValidaion)
    })

    it('maps page_forgot_password to forgotPasswordPageValidation', () => {
      expect(formValidationMap.page_forgot_password).toBe(forgotPasswordPageValidation)
    })

    it('maps page_reset_password to resetPasswordPageValidation', () => {
      expect(formValidationMap.page_reset_password).toBe(resetPasswordPageValidation)
    })

    it('maps page_otp to optPageValidation', () => {
      expect(formValidationMap.page_otp).toBe(optPageValidation)
    })

    it('maps page_mfa to mfaPageValidation', () => {
      expect(formValidationMap.page_mfa).toBe(mfaPageValidation)
    })

    it('maps page_requester_reset_password', () => {
      expect(formValidationMap.page_requester_reset_password).toBe(
        requesterResetPasswordPageValidation
      )
    })

    it('maps page_requester_self_register', () => {
      expect(formValidationMap.page_requester_self_register).toBe(
        requesterSelfRegisterPageValidation
      )
    })

    it('maps page_200 to successPageValidation', () => {
      expect(formValidationMap.page_200).toBe(successPageValidation)
    })

    it('maps page_500 to errorPageValidation', () => {
      expect(formValidationMap.page_500).toBe(errorPageValidation)
    })

    it('maps page_404 to pageNotFoundPageValidation', () => {
      expect(formValidationMap.page_404).toBe(pageNotFoundPageValidation)
    })
  })

  // ── onLoginWithGoogle ───────────────────────────────────────────────────
  describe('onLoginWithGoogle', () => {
    let elementMap

    beforeEach(() => {
      elementMap = {}
      vi.spyOn(document, 'getElementById').mockImplementation((id) => {
        if (!elementMap[id]) {
          elementMap[id] = { onclick: null }
        }
        return elementMap[id]
      })
    })

    afterEach(() => {
      vi.restoreAllMocks()
    })

    it('returns a promise', () => {
      const result = onLoginWithGoogle()
      expect(result).toBeInstanceOf(Promise)
    })

    it('sets onclick on google sso button', () => {
      const promise = onLoginWithGoogle()
      expect(elementMap[elementIDs.GOOGLE_SSO_BUTTON].onclick).toBeTypeOf('function')
      // Suppress unhandled-promise warning
      promise.catch(() => {})
    })

    it('resolves when google sso button clicked', async () => {
      const promise = onLoginWithGoogle()
      elementMap[elementIDs.GOOGLE_SSO_BUTTON].onclick({ preventDefault: vi.fn() })
      await expect(promise).resolves.toBeUndefined()
    })
  })
})
