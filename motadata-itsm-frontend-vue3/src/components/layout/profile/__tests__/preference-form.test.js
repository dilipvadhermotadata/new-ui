import { describe, it, expect, vi } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (key) => key }),
}))

vi.mock('@components/password-input.vue', () => ({
  default: { name: 'PasswordInput', template: '<div />', props: ['modelValue'] },
}))

vi.mock('@state/auth/helpers', async () => {
  const { ref } = await import('vue')
  return { useAuthComputed: () => ({ isPortalLogin: ref(false) }) }
})

vi.mock('@state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: { value: ['request'] },
  }),
}))

vi.mock('@constants', () => ({
  default: { REQUEST: 'request' },
}))

import PreferenceForm from '../preference-form.vue'

describe('PreferenceForm', () => {
  const mountComponent = (props = {}) =>
    shallowMount(PreferenceForm, {
      props: {
        modelValue: { theme: 'light_theme', pageSize: 10, attachmentPassword: '' },
        ...props,
      },
    })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('has component name PreferenceForm', () => {
    expect(mountComponent().vm.$options.name).toBe('PreferenceForm')
  })

  it('computes hasRequestModule correctly', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.hasRequestModule).toBe(true)
  })

  it('generates themeCodeOptions', () => {
    const wrapper = mountComponent()
    const options = wrapper.vm.$.setupState.themeCodeOptions
    expect(options).toHaveLength(2)
    expect(options[0].key).toBe('light_theme')
    expect(options[1].key).toBe('dark_theme')
  })

  it('generates layoutOptions', () => {
    const wrapper = mountComponent()
    const options = wrapper.vm.$.setupState.layoutOptions
    expect(options).toHaveLength(2)
    expect(options[0].value).toBe('split')
    expect(options[1].value).toBe('list')
  })

  it('generates pageSizeOptions', () => {
    const wrapper = mountComponent()
    const options = wrapper.vm.$.setupState.pageSizeOptions
    expect(options).toHaveLength(4)
    expect(options.map((o) => o.key)).toEqual([10, 25, 50, 100])
  })

  it('exposes 100 items_per_page as the largest pageSizeOption', () => {
    const wrapper = mountComponent()
    const options = wrapper.vm.$.setupState.pageSizeOptions
    const last = options[options.length - 1]
    expect(last.key).toBe(100)
    expect(last.text).toContain('100')
    expect(last.text).toContain('items_per_page')
  })

  it('emits passwordChange on handlePasswordChange', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.handlePasswordChange('newpass')
    expect(wrapper.emitted('passwordChange')).toBeTruthy()
    expect(wrapper.emitted('passwordChange')[0]).toEqual(['newpass'])
  })

  it('emits update:modelValue when data setter is invoked', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.data = { theme: 'dark_theme' }
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('writes selections back to the model and emits change', async () => {
    const model = { theme: 'light_theme', pageSize: 10, layout: 'list', attachmentPassword: '' }
    const wrapper = mount(PreferenceForm, { props: { modelValue: model } })
    const pickers = wrapper.findAllComponents({ name: 'FlotoDropdownPicker' })
    expect(pickers).toHaveLength(2)
    pickers[0].vm.$emit('update:modelValue', 'dark_theme')
    pickers[1].vm.$emit('update:modelValue', 50)
    wrapper.findComponent({ name: 'MRadioGroup' }).vm.$emit('update:modelValue', 'split')
    const pwd = wrapper.findComponent({ name: 'PasswordInput' })
    pwd.vm.$emit('update:modelValue', 'secret')
    pwd.vm.$emit('update', 'secret')
    await nextTick()
    expect(model).toMatchObject({
      theme: 'dark_theme',
      pageSize: 50,
      layout: 'split',
      attachmentPassword: 'secret',
    })
    expect(wrapper.emitted('change')).toBeTruthy()
    expect(wrapper.emitted('passwordChange')[0]).toEqual(['secret'])
  })
})
