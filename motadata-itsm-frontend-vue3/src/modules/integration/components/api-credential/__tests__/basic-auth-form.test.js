import { describe, it, expect, vi } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('@components/password-input.vue', () => ({
  default: {
    name: 'PasswordInput',
    template: '<div />',
    props: ['modelValue', 'label', 'vid', 'rules', 'placeholder', 'wrapperCol'],
  },
}))

import BasicAuthForm from '../basic-auth-form.vue'

describe('BasicAuthForm', () => {
  const defaultProps = { modelValue: { userName: 'admin', password: 'secret' } }

  function createWrapper(props = {}) {
    return shallowMount(BasicAuthForm, { props: { ...defaultProps, ...props } })
  }

  it('renders without errors', () => {
    expect(createWrapper().exists()).toBe(true)
  })

  it('emits update:modelValue when formValue is set', () => {
    const wrapper = createWrapper()
    wrapper.vm.$.setupState.formValue = { userName: 'newuser', password: 'newpass' }
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual({
      userName: 'newuser',
      password: 'newpass',
    })
  })

  it('reflects modelValue in formValue getter', () => {
    const wrapper = createWrapper({ modelValue: { userName: 'test' } })
    expect(wrapper.vm.$.setupState.formValue).toEqual({ userName: 'test' })
  })

  describe('v-model bindings', () => {
    const findById = (wrapper, id) =>
      wrapper.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.attributes('id') === id)

    it('username FlotoFormItem: update:modelValue writes formValue.userName', async () => {
      const wrapper = createWrapper()
      await findById(wrapper, 'user-name-input').vm.$emit('update:modelValue', 'svc-account')
      expect(wrapper.props('modelValue').userName).toBe('svc-account')
    })

    it('PasswordInput: update:modelValue writes formValue.password', async () => {
      const wrapper = createWrapper()
      await wrapper
        .findComponent({ name: 'PasswordInput' })
        .vm.$emit('update:modelValue', 'n3wp4ss')
      expect(wrapper.props('modelValue').password).toBe('n3wp4ss')
    })
  })

  // Bug 46820 — the password field must carry required AND the short_text
  // (max 100 chars) rule. Contract per final decision: API Credential keeps
  // length validation, and the Workflow API-action basic-auth form must match
  // (see workflow api-field-details tests).
  // These mount with local pass-through components (plain Vue API) instead of
  // relying on the global VTU stubs, so they are deterministic in any environment.
  const PassThrough = { name: 'PassThrough', template: '<div><slot /></div>' }

  function mountWithLocals(modelValue) {
    return mount(BasicAuthForm, {
      props: { modelValue },
      global: { components: { MRow: PassThrough, MCol: PassThrough, FlotoFormItem: PassThrough } },
    })
  }

  it('applies required and short_text (max 100) rules to password', () => {
    const wrapper = mountWithLocals({ ...defaultProps.modelValue })
    const passwordInput = wrapper.findComponent({ name: 'PasswordInput' })
    expect(passwordInput.exists()).toBe(true)
    expect(passwordInput.props('rules')).toBe('required|short_text')
  })

  it('binds password value through v-model', () => {
    const longPassword = 'P@ssw0rd-' + 'a'.repeat(150)
    const wrapper = mountWithLocals({ userName: 'admin', password: longPassword })
    const passwordInput = wrapper.findComponent({ name: 'PasswordInput' })
    expect(passwordInput.exists()).toBe(true)
    expect(passwordInput.props('modelValue')).toBe(longPassword)
  })
})
