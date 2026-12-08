import { describe, it, expect, vi } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { nextTick } from 'vue'

vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: (key) => key }),
}))

vi.mock('@components/password-input.vue', () => ({
  default: { name: 'PasswordInput', template: '<div />', props: ['modelValue'] },
}))

import ChangePasswordForm from '../change-passwrod-form.vue'

describe('ChangePasswordForm', () => {
  const mountComponent = (props = {}) =>
    shallowMount(ChangePasswordForm, {
      props: {
        modelValue: {
          currentPassword: '',
          password: '',
          confirmPassword: '',
        },
        ...props,
      },
    })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('has component name ChangePasswordForm', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$options.name).toBe('ChangePasswordForm')
  })

  it('emits update:modelValue when data setter is triggered', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.data = { currentPassword: 'a', password: 'b', confirmPassword: 'c' }
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('returns modelValue from computed data getter', () => {
    const val = { currentPassword: 'x', password: 'y', confirmPassword: 'z' }
    const wrapper = mountComponent({ modelValue: val })
    expect(wrapper.vm.$.setupState.data).toEqual(val)
  })

  it('updates each password field and emits change on deep mutation', async () => {
    const model = { currentPassword: '', password: '', confirmPassword: '' }
    const wrapper = mount(ChangePasswordForm, { props: { modelValue: model } })
    const inputs = wrapper.findAllComponents({ name: 'PasswordInput' })
    expect(inputs).toHaveLength(3)
    inputs[0].vm.$emit('update:modelValue', 'cur')
    inputs[1].vm.$emit('update:modelValue', 'new')
    inputs[2].vm.$emit('update:modelValue', 'new')
    await nextTick()
    expect(model).toEqual({ currentPassword: 'cur', password: 'new', confirmPassword: 'new' })
    expect(wrapper.emitted('change')).toBeTruthy()
    expect(wrapper.emitted('change').at(-1)[0]).toEqual(model)
  })
})
