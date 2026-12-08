import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const h = vi.hoisted(() => ({ policyApi: vi.fn(), validate: vi.fn() }))

vi.mock('@utils/password', () => ({
  getEncryptedPassword: (v) => `enc_${v}`,
  getDecryptedPassword: (v) => (v ? v.replace('enc_', '') : v),
}))
vi.mock('@modules/organization/password-policy-api', () => ({
  getPasswordPolicyApi: (...a) => h.policyApi(...a),
}))
vi.mock('@src/validations', () => ({
  validatePasswordWithPolicies: (...a) => h.validate(...a),
}))
vi.mock('@/composables/useI18n', () => ({
  // returning the key lets the component's English fallback path be exercised separately
  useI18n: () => ({ t: (k) => h.translate?.(k), tc: (k) => k }),
}))

import PasswordInput from '@components/password-input.vue'

const stubs = {
  MPopover: {
    name: 'MPopover',
    props: ['open'],
    template: '<div><slot name="trigger" /><slot name="content" /></div>',
  },
  MTooltip: { template: '<div class="tip"><slot name="trigger" /></div>' },
  MIcon: {
    props: ['name'],
    emits: ['click'],
    template: '<i :class="`icon-${name}`" @click="$emit(\'click\')" />',
  },
  FlotoFormItem: { name: 'FlotoFormItem', template: '<div><slot /></div>' },
  MInput: {
    name: 'MInput',
    props: ['modelValue', 'type', 'readOnly'],
    emits: ['update:modelValue', 'paste', 'copy', 'focus', 'blur'],
    template:
      '<div><input class="field" :type="type" :readonly="readOnly" :value="modelValue" /><slot name="suffix" /></div>',
  },
}

let wrapper
const mountIt = (props = {}, attrs = {}) => {
  wrapper = mount(PasswordInput, { props, attrs, global: { stubs } })
  return wrapper
}
const input = () => wrapper.findComponent({ name: 'MInput' })
const eye = () => wrapper.find('i.icon-eye, i.icon-eye-slash')

beforeEach(() => {
  h.translate = undefined
  h.policyApi.mockReset().mockResolvedValue({})
  h.validate.mockReset().mockReturnValue([])
})
afterEach(() => wrapper?.unmount())

describe('PasswordInput behavior', () => {
  it('toggles between masked and visible via the eye icon', async () => {
    mountIt()
    expect(wrapper.find('.field').attributes('type')).toBe('password')
    expect(eye().classes()).toContain('icon-eye')
    await eye().trigger('click')
    expect(wrapper.find('.field').attributes('type')).toBe('text')
    expect(eye().classes()).toContain('icon-eye-slash')
  })

  it.each([
    [{ alwaysVisible: true }, 'text'],
    [{ disableShowPassword: true }, 'password'],
  ])('no eye icon for %o', (props, type) => {
    mountIt(props)
    expect(eye().exists()).toBe(false)
    expect(wrapper.find('.field').attributes('type')).toBe(type)
  })

  it('emits encrypted value on input and shows decrypted model', async () => {
    mountIt({ modelValue: 'enc_abc' })
    expect(input().props('modelValue')).toBe('abc')
    input().vm.$emit('update:modelValue', 'xyz')
    expect(wrapper.emitted('update:modelValue')[0]).toEqual(['enc_xyz'])
  })

  it('is read-only until focused (prevents browser autofill)', async () => {
    mountIt()
    expect(wrapper.find('.field').attributes('readonly')).toBeDefined()
    input().vm.$emit('focus')
    await flushPromises()
    expect(wrapper.find('.field').attributes('readonly')).toBeUndefined()
  })

  it.each([
    [true, false],
    [false, true],
  ])('paste with allowPaste=%s -> prevented=%s', (allowPaste, prevented) => {
    mountIt({ allowPaste })
    const e = { preventDefault: vi.fn() }
    input().vm.$emit('paste', e)
    expect(e.preventDefault).toHaveBeenCalledTimes(prevented ? 1 : 0)
  })

  it('always blocks copy', () => {
    mountIt()
    const e = { preventDefault: vi.fn() }
    input().vm.$emit('copy', e)
    expect(e.preventDefault).toHaveBeenCalled()
  })

  describe('caps lock indicator', () => {
    const key = (init) => document.dispatchEvent(new KeyboardEvent('keyup', init))

    it('shows when CapsLock modifier is active', async () => {
      mountIt()
      key({ key: 'a', modifierCapsLock: true })
      await flushPromises()
      expect(wrapper.find('.icon-exclamation-triangle').exists()).toBe(true)
    })

    it('hides when the CapsLock key itself is released while on', async () => {
      mountIt()
      key({ key: 'a', modifierCapsLock: true })
      key({ key: 'CapsLock', modifierCapsLock: true })
      await flushPromises()
      expect(wrapper.find('.icon-exclamation-triangle').exists()).toBe(false)
    })

    it('hides when modifier is off', async () => {
      mountIt()
      key({ key: 'a', modifierCapsLock: true })
      key({ key: 'b' })
      await flushPromises()
      expect(wrapper.find('.icon-exclamation-triangle').exists()).toBe(false)
    })

    it('treats events without getModifierState or that throw as caps off', async () => {
      mountIt()
      const state = wrapper.vm.$.setupState
      state.isCapsLock = true
      document.dispatchEvent(
        Object.assign(new Event('keyup'), { key: 'a', getModifierState: undefined })
      )
      expect(state.isCapsLock).toBe(false)
      state.isCapsLock = true
      document.dispatchEvent(
        Object.assign(new Event('keyup'), {
          key: 'a',
          getModifierState: () => {
            throw new Error('x')
          },
        })
      )
      expect(state.isCapsLock).toBe(false)
    })

    it('stops listening after unmount', () => {
      mountIt()
      const state = wrapper.vm.$.setupState
      wrapper.unmount()
      key({ key: 'a', modifierCapsLock: true })
      expect(state.isCapsLock).toBe(false)
    })
  })

  describe('password policy', () => {
    const policy = { minLength: 8, minUpperCaseLength: 1, minNumericCharacterLength: 0, other: 3 }

    it('does not fetch the policy unless usePolicy', async () => {
      mountIt()
      await flushPromises()
      expect(h.policyApi).not.toHaveBeenCalled()
      expect(wrapper.find('.policy-rules-list').exists()).toBe(false)
    })

    it('keeps only known, non-zero policies and injects validation rules', async () => {
      h.policyApi.mockResolvedValue(policy)
      mountIt({ usePolicy: true })
      await flushPromises()
      expect(wrapper.vm.$.setupState.passwordPolicy).toEqual({
        minLength: 8,
        minUpperCaseLength: 1,
      })
      expect(wrapper.vm.$.setupState.attrs.rules).toEqual({
        required: true,
        password: [{ minLength: 8, minUpperCaseLength: 1 }],
      })
      expect(wrapper.findComponent({ name: 'FlotoFormItem' }).attributes('rules')).toBeDefined()
    })

    it.each([
      ['API rejects', () => h.policyApi.mockRejectedValue(new Error('x'))],
      ['no usable policy', () => h.policyApi.mockResolvedValue({ minLength: 0 })],
    ])('leaves no policy when %s', async (_n, setup) => {
      setup()
      mountIt({ usePolicy: true }, { rules: { required: true } })
      await flushPromises()
      expect(wrapper.vm.$.setupState.passwordPolicy).toBeNull()
      expect(wrapper.vm.$.setupState.attrs.rules).toEqual({ required: true })
    })

    it('shows rule list on focus with failed rules marked and passed rules checked', async () => {
      h.policyApi.mockResolvedValue({ minLength: 8, minUpperCaseLength: 1 })
      h.validate.mockReturnValue(['minLength'])
      mountIt({ usePolicy: true, modelValue: 'enc_ab' })
      await flushPromises()
      input().vm.$emit('focus')
      await flushPromises()
      expect(wrapper.findComponent({ name: 'MPopover' }).props('open')).toBe(true)
      const items = wrapper.findAll('.policy-rules-list li')
      expect(items).toHaveLength(2)
      expect(items[0].find('i').classes()).toContain('icon-times')
      expect(items[1].find('i').classes()).toContain('icon-check')
      expect(h.validate).toHaveBeenCalledWith('ab', {
        policies: { minLength: 8, minUpperCaseLength: 1 },
        getInvalidPolicies: true,
      })
    })

    it.each([
      ['minLength', 'Minimum 3 characters'],
      ['minUpperCaseLength', 'At least 3 uppercase letter(s)'],
      ['minLowerCaseLength', 'At least 3 lowercase letter(s)'],
      ['minNumericCharacterLength', 'At least 3 number(s)'],
      ['minSpecialCharacterLength', 'At least 3 special character(s)'],
    ])('falls back to English text for %s', async (name, text) => {
      h.policyApi.mockResolvedValue({ [name]: 3 })
      mountIt({ usePolicy: true })
      await flushPromises()
      expect(wrapper.vm.$.setupState.getPolicyText(name)).toBe(text)
    })

    it('prefers a translation when available', async () => {
      h.translate = (k) => `T:${k}`
      h.policyApi.mockResolvedValue({ minLength: 3 })
      mountIt({ usePolicy: true })
      await flushPromises()
      expect(wrapper.vm.$.setupState.getPolicyText('minLength')).toBe('T:passwordPolicy.min_length')
    })

    it('uses a generic text for an unmapped policy', async () => {
      h.policyApi.mockResolvedValue({ minLength: 3 })
      mountIt({ usePolicy: true })
      await flushPromises()
      expect(wrapper.vm.$.setupState.getPolicyText('weird')).toBe('weird: undefined')
    })

    it('refetches / clears the policy when usePolicy toggles', async () => {
      h.policyApi.mockResolvedValue({ minLength: 8 })
      mountIt({ usePolicy: true })
      await flushPromises()
      await wrapper.setProps({ usePolicy: false })
      expect(wrapper.vm.$.setupState.passwordPolicy).toBeNull()
    })

    describe('blur', () => {
      beforeEach(() => vi.useFakeTimers())
      afterEach(() => vi.useRealTimers())

      it('closes the popover after the delay', async () => {
        h.policyApi.mockResolvedValue({ minLength: 8 })
        mountIt({ usePolicy: true })
        await vi.advanceTimersByTimeAsync(0)
        input().vm.$emit('focus')
        await vi.advanceTimersByTimeAsync(0)
        expect(wrapper.vm.$.setupState.isPolicyPopoverVisible).toBe(true)
        input().vm.$emit('blur')
        await vi.advanceTimersByTimeAsync(250)
        expect(wrapper.vm.$.setupState.isPolicyPopoverVisible).toBe(false)
      })

      it('stays open while the pointer is over the popover', async () => {
        h.policyApi.mockResolvedValue({ minLength: 8 })
        mountIt({ usePolicy: true })
        await vi.advanceTimersByTimeAsync(0)
        input().vm.$emit('focus')
        await vi.advanceTimersByTimeAsync(0)
        const spy = vi.spyOn(document, 'querySelector').mockReturnValue({})
        input().vm.$emit('blur')
        await vi.advanceTimersByTimeAsync(250)
        expect(wrapper.vm.$.setupState.isFocused).toBe(true)
        spy.mockRestore()
      })
    })
  })

  it('focuses the input on mount when autofocus is set', async () => {
    const focus = vi.fn()
    wrapper = mount(PasswordInput, {
      props: { autofocus: true },
      global: { stubs: { ...stubs, MInput: { ...stubs.MInput, methods: { focus } } } },
    })
    await flushPromises()
    expect(focus).toHaveBeenCalled()
  })
})
