import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// ─── Mock external dependencies ─────────────────────────────────────────────
vi.mock('moment', () => ({
  default: { tz: { guess: vi.fn(() => 'Asia/Kolkata') } },
}))

vi.mock('form-serialize', () => ({
  default: vi.fn(() => ({})),
}))

vi.mock('@utils/password', () => ({
  getEncryptedPassword: vi.fn((p) => `encrypted_${p}`),
  encryptLoginPassword: vi.fn((p, t) => `encrypted_${p}_${t}`),
}))

// ─── Import the module under test ───────────────────────────────────────────
import {
  QUERY_STRING_TEXT,
  elementIDs,
  formValidationMap,
  displayMessage,
  hideFormItems,
  showFormItems,
  onLoginFormSubmit,
  onForgotPasswordFormSubmit,
  onElementClick,
  onRefreshButtonClick,
  onGoToHomeButtonClick,
  redirectToLogin,
  createCaptchaImage,
  getFormPreview,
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
} from '../static-page-script.js'

// ─── Helpers ────────────────────────────────────────────────────────────────
function createMockElement(overrides = {}) {
  return {
    onclick: null,
    innerText: '',
    innerHTML: '',
    style: { display: '' },
    classList: {
      toggle: vi.fn(),
      remove: vi.fn(),
      add: vi.fn(),
    },
    ...overrides,
  }
}

// ─── Tests ──────────────────────────────────────────────────────────────────
describe('static-page-script', () => {
  let elementMap

  beforeEach(() => {
    elementMap = {}
    vi.spyOn(document, 'getElementById').mockImplementation((id) => {
      if (!elementMap[id]) {
        elementMap[id] = createMockElement()
      }
      return elementMap[id]
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  // ── Constants ───────────────────────────────────────────────────────────
  describe('QUERY_STRING_TEXT', () => {
    it('equals "__systemPage"', () => {
      expect(QUERY_STRING_TEXT).toBe('__systemPage')
    })
  })

  describe('elementIDs', () => {
    it('is an object', () => {
      expect(typeof elementIDs).toBe('object')
      expect(elementIDs).not.toBeNull()
    })

    it('has SUBMIT_BUTTON key', () => {
      expect(elementIDs.SUBMIT_BUTTON).toBe('submit_btn')
    })

    it('has CAPTCHA_CONTAINER key', () => {
      expect(elementIDs.CAPTCHA_CONTAINER).toBe('captcha_container')
    })

    it('has PASSWORD key', () => {
      expect(elementIDs.PASSWORD).toBe('password')
    })

    it('has CUSTOM_FORM key', () => {
      expect(elementIDs.CUSTOM_FORM).toBe('custom_form')
    })

    it('has API_ERROR_MSG key', () => {
      expect(elementIDs.API_ERROR_MSG).toBe('api_error_message')
    })

    it('has TECH_PORTAL_LINK key', () => {
      expect(elementIDs.TECH_PORTAL_LINK).toBe('technician_portal_link')
    })

    it('has SUPPORT_PORTAL_LINK key', () => {
      expect(elementIDs.SUPPORT_PORTAL_LINK).toBe('support_portal_link')
    })

    it('has FORGOT_PASSWORD_PAGE_LINK key', () => {
      expect(elementIDs.FORGOT_PASSWORD_PAGE_LINK).toBe('forgot_password_page_link')
    })

    it('has CAPTCHA key', () => {
      expect(elementIDs.CAPTCHA).toBe('captcha')
    })

    it('has REFRESH_BTN key', () => {
      expect(elementIDs.REFRESH_BTN).toBe('refresh_btn')
    })

    it('has LOGIN_PAGE_LINK key', () => {
      expect(elementIDs.LOGIN_PAGE_LINK).toBe('login_page_link')
    })

    it('has GO_TO_HOME key', () => {
      expect(elementIDs.GO_TO_HOME).toBe('go_to_home')
    })

    it('has CONFIRM_PASSWORD key', () => {
      expect(elementIDs.CONFIRM_PASSWORD).toBe('confirm_password')
    })

    it('has CANCEL_BUTTON key', () => {
      expect(elementIDs.CANCEL_BUTTON).toBe('cancel_btn')
    })

    it('has GOOGLE_SSO_BUTTON key', () => {
      expect(elementIDs.GOOGLE_SSO_BUTTON).toBe('google_sso_button')
    })
  })

  // ── formValidationMap ─────────────────────────────────────────────────
  describe('formValidationMap', () => {
    it('is an object', () => {
      expect(typeof formValidationMap).toBe('object')
      expect(formValidationMap).not.toBeNull()
    })

    it('has page_login key', () => {
      expect(formValidationMap).toHaveProperty('page_login')
    })

    it('has page_forgot_password key', () => {
      expect(formValidationMap).toHaveProperty('page_forgot_password')
    })

    it('has page_reset_password key', () => {
      expect(formValidationMap).toHaveProperty('page_reset_password')
    })

    it('has page_otp key', () => {
      expect(formValidationMap).toHaveProperty('page_otp')
    })

    it('has page_mfa key', () => {
      expect(formValidationMap).toHaveProperty('page_mfa')
    })

    it('has page_requester_reset_password key', () => {
      expect(formValidationMap).toHaveProperty('page_requester_reset_password')
    })

    it('has page_requester_self_register key', () => {
      expect(formValidationMap).toHaveProperty('page_requester_self_register')
    })

    it('has page_200 key', () => {
      expect(formValidationMap).toHaveProperty('page_200')
    })

    it('has page_500 key', () => {
      expect(formValidationMap).toHaveProperty('page_500')
    })

    it('has page_404 key', () => {
      expect(formValidationMap).toHaveProperty('page_404')
    })

    it('all values are functions', () => {
      Object.values(formValidationMap).forEach((fn) => {
        expect(typeof fn).toBe('function')
      })
    })
  })

  // ── Validation functions type check ───────────────────────────────────
  describe('validation functions', () => {
    it('loginPageValidaion is a function', () => {
      expect(typeof loginPageValidaion).toBe('function')
    })

    it('forgotPasswordPageValidation is a function', () => {
      expect(typeof forgotPasswordPageValidation).toBe('function')
    })

    it('resetPasswordPageValidation is a function', () => {
      expect(typeof resetPasswordPageValidation).toBe('function')
    })

    it('optPageValidation is a function', () => {
      expect(typeof optPageValidation).toBe('function')
    })

    it('mfaPageValidation is a function', () => {
      expect(typeof mfaPageValidation).toBe('function')
    })

    it('requesterResetPasswordPageValidation is a function', () => {
      expect(typeof requesterResetPasswordPageValidation).toBe('function')
    })

    it('requesterSelfRegisterPageValidation is a function', () => {
      expect(typeof requesterSelfRegisterPageValidation).toBe('function')
    })

    it('successPageValidation is a function', () => {
      expect(typeof successPageValidation).toBe('function')
    })

    it('errorPageValidation is a function', () => {
      expect(typeof errorPageValidation).toBe('function')
    })

    it('pageNotFoundPageValidation is a function', () => {
      expect(typeof pageNotFoundPageValidation).toBe('function')
    })
  })

  // ── displayMessage ────────────────────────────────────────────────────
  describe('displayMessage', () => {
    it('sets innerText on the element', async () => {
      const el = createMockElement()
      elementMap['api_error_message'] = el

      await displayMessage('Login failed', 'api_error_message')
      expect(el.innerText).toBe('Login failed')
    })

    it('returns a promise that resolves', async () => {
      const result = displayMessage('msg', 'api_error_message')
      expect(result).toBeInstanceOf(Promise)
      await expect(result).resolves.toBeUndefined()
    })
  })

  // ── hideFormItems ─────────────────────────────────────────────────────
  describe('hideFormItems', () => {
    it('sets display to none for each element', async () => {
      const el1 = createMockElement()
      const el2 = createMockElement()
      elementMap['item1'] = el1
      elementMap['item2'] = el2

      await hideFormItems(['item1', 'item2'])
      expect(el1.style.display).toBe('none')
      expect(el2.style.display).toBe('none')
    })

    it('returns a promise that resolves', async () => {
      elementMap['x'] = createMockElement()
      const result = hideFormItems(['x'])
      expect(result).toBeInstanceOf(Promise)
      await expect(result).resolves.toBeUndefined()
    })
  })

  // ── showFormItems ─────────────────────────────────────────────────────
  describe('showFormItems', () => {
    it('sets display to block for each element', async () => {
      const el1 = createMockElement()
      const el2 = createMockElement()
      elementMap['item1'] = el1
      elementMap['item2'] = el2

      await showFormItems(['item1', 'item2'])
      expect(el1.style.display).toBe('block')
      expect(el2.style.display).toBe('block')
    })

    it('returns a promise that resolves', async () => {
      elementMap['y'] = createMockElement()
      const result = showFormItems(['y'])
      expect(result).toBeInstanceOf(Promise)
      await expect(result).resolves.toBeUndefined()
    })
  })

  // ── createCaptchaImage ────────────────────────────────────────────────
  describe('createCaptchaImage', () => {
    it('sets innerHTML on captcha container element', async () => {
      const el = createMockElement()
      elementMap[elementIDs.CAPTCHA_CONTAINER] = el

      await createCaptchaImage('data:image/png;base64,abc')
      expect(el.innerHTML).toBe('<img src=data:image/png;base64,abc />')
    })
  })

  // ── onElementClick ────────────────────────────────────────────────────
  describe('onElementClick', () => {
    it('resolves when the element is clicked', async () => {
      const el = createMockElement()
      elementMap['my-element'] = el

      const promise = onElementClick('my-element')
      // Simulate click
      el.onclick({ preventDefault: vi.fn() })

      await expect(promise).resolves.toBeUndefined()
    })
  })

  // ── onRefreshButtonClick ──────────────────────────────────────────────
  describe('onRefreshButtonClick', () => {
    it('resolves when refresh button is clicked', async () => {
      const el = createMockElement()
      elementMap[elementIDs.REFRESH_BTN] = el

      const promise = onRefreshButtonClick()
      el.onclick({ preventDefault: vi.fn() })

      await expect(promise).resolves.toBeUndefined()
    })
  })

  // ── onGoToHomeButtonClick ─────────────────────────────────────────────
  describe('onGoToHomeButtonClick', () => {
    it('resolves when go-to-home button is clicked', async () => {
      const el = createMockElement()
      elementMap[elementIDs.GO_TO_HOME] = el

      const promise = onGoToHomeButtonClick()
      el.onclick({ preventDefault: vi.fn() })

      await expect(promise).resolves.toBeUndefined()
    })
  })

  // ── redirectToLogin ───────────────────────────────────────────────────
  describe('redirectToLogin', () => {
    it('resolves when login link is clicked', async () => {
      const el = createMockElement()
      elementMap[elementIDs.LOGIN_PAGE_LINK] = el

      const promise = redirectToLogin()
      el.onclick({ preventDefault: vi.fn() })

      await expect(promise).resolves.toBeUndefined()
    })
  })

  // ── getFormPreview ────────────────────────────────────────────────────
  describe('getFormPreview', () => {
    it('writes value into iframe contentDocument', () => {
      const mockDoc = {
        open: vi.fn(),
        write: vi.fn(),
        close: vi.fn(),
      }
      const iframe = { contentDocument: mockDoc }

      getFormPreview(iframe, '<p>Preview</p>')
      expect(mockDoc.open).toHaveBeenCalled()
      expect(mockDoc.write).toHaveBeenCalledWith('<p>Preview</p>')
      expect(mockDoc.close).toHaveBeenCalled()
    })

    it('falls back to contentWindow.document', () => {
      const mockDoc = {
        open: vi.fn(),
        write: vi.fn(),
        close: vi.fn(),
      }
      const iframe = {
        contentDocument: null,
        contentWindow: { document: mockDoc },
      }

      getFormPreview(iframe, '<div>Test</div>')
      expect(mockDoc.write).toHaveBeenCalledWith('<div>Test</div>')
    })
  })

  // ── scriptTagValidation ───────────────────────────────────────────────
  describe('scriptTagValidation', () => {
    it('returns error when script tag is found', () => {
      const $ = vi.fn(() => ({ length: 1 }))
      const error = scriptTagValidation($)
      expect(error).toBe('Script tag is not allowed.')
    })

    it('returns null when no script tag', () => {
      const $ = vi.fn(() => ({ length: 0 }))
      const error = scriptTagValidation($)
      expect(error).toBeNull()
    })
  })

  // ── formTagValidation ─────────────────────────────────────────────────
  describe('formTagValidation', () => {
    it('returns null when exactly one form is found', () => {
      const $ = vi.fn(() => ({ length: 1 }))
      const error = formTagValidation($)
      expect(error).toBeNull()
    })

    it('returns error when no form is found', () => {
      const $ = vi.fn(() => ({ length: 0 }))
      const error = formTagValidation($)
      expect(error).toContain('Form tag is not present')
    })

    it('returns error when multiple forms are found', () => {
      const $ = vi.fn(() => ({ length: 2 }))
      const error = formTagValidation($)
      expect(error).toContain('more then one')
    })
  })

  // ── inputTagValidation ────────────────────────────────────────────────
  describe('inputTagValidation', () => {
    it('returns null for valid input', () => {
      const mockInput = {
        length: 1,
        0: { attribs: { name: 'username', type: 'text' } },
      }
      const $ = vi.fn((selector) => {
        if (selector.startsWith('form#')) return { length: 1 }
        return mockInput
      })
      const error = inputTagValidation($, 'username')
      expect(error).toBeNull()
    })

    it('returns error when input is not found', () => {
      const $ = vi.fn(() => ({ length: 0 }))
      const error = inputTagValidation($, 'username')
      expect(error).toContain('Input tag is not present')
    })
  })

  // ── buttonTagValidation ───────────────────────────────────────────────
  describe('buttonTagValidation', () => {
    it('returns null for valid button', () => {
      const mockButton = {
        length: 1,
        0: { attribs: { type: 'button' } },
      }
      const $ = vi.fn((selector) => {
        if (selector.startsWith('form#')) return { length: 1 }
        return mockButton
      })
      const error = buttonTagValidation($, 'submit_btn')
      expect(error).toBeNull()
    })

    it('returns error when button is not found', () => {
      const $ = vi.fn(() => ({ length: 0 }))
      const error = buttonTagValidation($, 'submit_btn')
      expect(error).toContain('Button tag is not present')
    })
  })

  // ── elementTagValidation ──────────────────────────────────────────────
  describe('elementTagValidation', () => {
    it('returns null for valid element', () => {
      const $ = vi.fn(() => ({
        length: 1,
        0: { name: 'div', attribs: {} },
      }))
      const error = elementTagValidation($, 'api_error_message', ['div'])
      expect(error).toBeNull()
    })

    it('returns error when element is not found', () => {
      const $ = vi.fn(() => ({ length: 0 }))
      const error = elementTagValidation($, 'api_error_message', ['div'])
      expect(error).toContain('Element is not present')
    })

    it('returns error when element type does not match', () => {
      const $ = vi.fn(() => ({
        length: 1,
        0: { name: 'span', attribs: {} },
      }))
      const error = elementTagValidation($, 'api_error_message', ['div'])
      expect(error).toContain('must be')
    })
  })

  // ── onLoginFormSubmit ─────────────────────────────────────────────────
  describe('onLoginFormSubmit', () => {
    it('returns a promise', () => {
      const result = onLoginFormSubmit(vi.fn(), vi.fn(), {})
      expect(result).toBeInstanceOf(Promise)
    })

    it('sets onclick on submit button', () => {
      const el = createMockElement()
      elementMap[elementIDs.SUBMIT_BUTTON] = el

      onLoginFormSubmit(vi.fn(), vi.fn(), {})
      expect(el.onclick).toBeTypeOf('function')
    })
  })

  // ── onForgotPasswordFormSubmit ────────────────────────────────────────
  describe('onForgotPasswordFormSubmit', () => {
    it('returns a promise', () => {
      const result = onForgotPasswordFormSubmit(vi.fn(), vi.fn(), {})
      expect(result).toBeInstanceOf(Promise)
    })

    it('sets onclick on submit button', () => {
      const el = createMockElement()
      elementMap[elementIDs.SUBMIT_BUTTON] = el

      onForgotPasswordFormSubmit(vi.fn(), vi.fn(), {})
      expect(el.onclick).toBeTypeOf('function')
    })
  })
})
