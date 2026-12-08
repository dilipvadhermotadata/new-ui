import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/components/password-input.vue', () => ({
  default: { name: 'PasswordInput', template: '<div />' },
}))

import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import LoginProviderFields from '../login-provider-fields.vue'

const stubs = {
  MCol: true,
  MRow: true,
  FlotoFormItem: true,
  PasswordInput: true,
  FlotoDropdownPicker: true,
  MRadioGroup: true,
  MInput: true,
}

const textField = { key: 'username', displayName: 'Username', inputType: 'text' }
const passwordField = { key: 'password', displayName: 'Password', inputType: 'password' }
const dropdownField = {
  key: 'region',
  displayName: 'Region',
  inputType: 'dropdown',
  optionList: ['US', 'EU'],
}

describe('LoginProviderFields', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('renders without errors for text inputType', () => {
    const wrapper = shallowMount(LoginProviderFields, {
      props: { modelValue: 'testuser', field: textField, colSize: 6 },
      global: { stubs },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('formValue getter returns modelValue', () => {
    const wrapper = shallowMount(LoginProviderFields, {
      props: { modelValue: 'hello', field: textField, colSize: 6 },
      global: { stubs },
    })
    expect(wrapper.vm.formValue).toBe('hello')
  })

  it('formValue setter emits update:modelValue', async () => {
    const wrapper = shallowMount(LoginProviderFields, {
      props: { modelValue: '', field: textField, colSize: 6 },
      global: { stubs },
    })
    wrapper.vm.formValue = 'newValue'
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual(['newValue'])
  })

  it('renders for password inputType', () => {
    const wrapper = shallowMount(LoginProviderFields, {
      props: { modelValue: 'secret', field: passwordField, colSize: 6 },
      global: { stubs },
    })
    expect(wrapper.exists()).toBe(true)
  })
})
