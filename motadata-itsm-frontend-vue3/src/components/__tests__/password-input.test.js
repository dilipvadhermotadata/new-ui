import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@utils/password', () => ({
  getEncryptedPassword: vi.fn((val) => `enc_${val}`),
  getDecryptedPassword: vi.fn((val) => (val ? val.replace('enc_', '') : val)),
}))

vi.mock('@modules/organization/password-policy-api', () => ({
  getPasswordPolicyApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@src/validations', () => ({
  validatePasswordWithPolicies: vi.fn(() => []),
}))

import PasswordInput from '@components/password-input.vue'

const stubs = {
  MPopover: {
    name: 'MPopover',
    props: ['open'],
    template: '<div><slot name="trigger" /><slot name="content" /></div>',
  },
  MTooltip: {
    name: 'MTooltip',
    template: '<div><slot name="trigger" /><slot /></div>',
  },
}

describe('PasswordInput', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  const wrap = (props = {}) =>
    mount(PasswordInput, {
      props: { modelValue: undefined, ...props },
      global: { stubs },
    })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('starts with type password', () => {
    const w = wrap()
    expect(w.vm.$.setupState.type).toBe('password')
  })

  it('starts with type text when alwaysVisible', () => {
    const w = wrap({ alwaysVisible: true })
    expect(w.vm.$.setupState.type).toBe('text')
  })

  it('toggleType switches between password and text', () => {
    const w = wrap()
    expect(w.vm.$.setupState.type).toBe('password')
    w.vm.$.setupState.toggleType()
    expect(w.vm.$.setupState.type).toBe('text')
    w.vm.$.setupState.toggleType()
    expect(w.vm.$.setupState.type).toBe('password')
  })

  it('toggleType stays password when disableShowPassword', () => {
    const w = wrap({ disableShowPassword: true })
    w.vm.$.setupState.toggleType()
    expect(w.vm.$.setupState.type).toBe('password')
  })

  it('innerValue decrypts modelValue when encryption enabled', () => {
    const w = wrap({ modelValue: 'enc_secret', enabledEncryption: true })
    expect(w.vm.$.setupState.innerValue).toBe('secret')
  })

  it('innerValue returns raw value when encryption disabled', () => {
    const w = wrap({ modelValue: 'plaintext', enabledEncryption: false })
    expect(w.vm.$.setupState.innerValue).toBe('plaintext')
  })

  it('handleInputFocus sets isFocused and removes readOnly', () => {
    const w = wrap()
    expect(w.vm.$.setupState.isReadOnly).toBe(true)
    w.vm.$.setupState.handleInputFocus()
    expect(w.vm.$.setupState.isFocused).toBe(true)
    expect(w.vm.$.setupState.isReadOnly).toBe(false)
  })

  it('isCapsLock starts as false', () => {
    expect(wrap().vm.$.setupState.isCapsLock).toBe(false)
  })

  it('isPolicyPopoverVisible starts as false', () => {
    expect(wrap().vm.$.setupState.isPolicyPopoverVisible).toBe(false)
  })

  it('passwordPolicy starts as null', () => {
    expect(wrap().vm.$.setupState.passwordPolicy).toBeNull()
  })

  it('isReadOnly starts as true', () => {
    expect(wrap().vm.$.setupState.isReadOnly).toBe(true)
  })

  it('isFocused starts as false', () => {
    expect(wrap().vm.$.setupState.isFocused).toBe(false)
  })

  it('handleInputBlur resets isFocused after delay', async () => {
    vi.useFakeTimers()
    const w = wrap()
    w.vm.$.setupState.handleInputFocus()
    expect(w.vm.$.setupState.isFocused).toBe(true)
    w.vm.$.setupState.handleInputBlur()
    vi.advanceTimersByTime(300)
    expect(w.vm.$.setupState.isFocused).toBe(false)
    vi.useRealTimers()
  })

  it('innerValue emits encrypted value on set when encryption enabled', () => {
    const w = wrap({ enabledEncryption: true })
    w.vm.$.setupState.innerValue = 'newpass'
    expect(w.emitted('update:modelValue')?.[0]).toEqual(['enc_newpass'])
  })

  it('innerValue emits raw value on set when encryption disabled', () => {
    const w = wrap({ enabledEncryption: false })
    w.vm.$.setupState.innerValue = 'plainpass'
    expect(w.emitted('update:modelValue')?.[0]).toEqual(['plainpass'])
  })

  it('getPolicyText returns a string for minLength policy', () => {
    const w = wrap()
    w.vm.$.setupState.passwordPolicy = { minLength: 8 }
    const text = w.vm.$.setupState.getPolicyText('minLength')
    expect(typeof text).toBe('string')
    expect(text.length).toBeGreaterThan(0)
  })

  it('shouldShowPolicyPopover is false when usePolicy false', () => {
    const w = wrap({ usePolicy: false })
    expect(w.vm.$.setupState.shouldShowPolicyPopover).toBe(false)
  })

  it('invalidPolicies returns empty array when no policy set', () => {
    const w = wrap()
    expect(w.vm.$.setupState.invalidPolicies).toEqual([])
  })
})
