import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('@components/password-input.vue', () => ({
  default: { name: 'PasswordInput', template: '<div />', props: ['modelValue'] },
}))

import AppIntegrationForm from '../app-integration-form.vue'

describe('AppIntegrationForm', () => {
  const defaultProps = {
    formData: {
      name: 'Integration',
      domainUrl: 'https://example.com',
      username: 'admin',
      password: 'pass',
    },
    resetForm: vi.fn(),
  }

  it('renders without errors', () => {
    expect(shallowMount(AppIntegrationForm, { props: defaultProps }).exists()).toBe(true)
  })

  it('disabled is false when formData has no id', () => {
    const wrapper = shallowMount(AppIntegrationForm, { props: defaultProps })
    expect(wrapper.vm.$.setupState.disabled).toBe(false)
  })

  it('disabled is true when formData has id and canEdit is false', () => {
    const wrapper = shallowMount(AppIntegrationForm, {
      props: { ...defaultProps, formData: { ...defaultProps.formData, id: 1, canEdit: false } },
    })
    expect(wrapper.vm.$.setupState.disabled).toBe(true)
  })

  it('disabled is false when formData has id and canEdit is true', () => {
    const wrapper = shallowMount(AppIntegrationForm, {
      props: { ...defaultProps, formData: { ...defaultProps.formData, id: 1, canEdit: true } },
    })
    expect(wrapper.vm.$.setupState.disabled).toBe(false)
  })
  describe('v-model bindings', () => {
    const findById = (wrapper, id) =>
      wrapper.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.attributes('id') === id)

    it.each([
      ['name-input', 'name', 'Jira Cloud'],
      ['description-input', 'description', 'Issue sync'],
      ['domain-url-input', 'domainUrl', 'https://acme.atlassian.net'],
      ['username-input', 'username', 'svc-jira'],
    ])('%s FlotoFormItem: update:modelValue writes formData.%s', async (id, field, value) => {
      const wrapper = shallowMount(AppIntegrationForm, { props: { ...defaultProps } })
      await findById(wrapper, id).vm.$emit('update:modelValue', value)
      expect(wrapper.props('formData')[field]).toBe(value)
    })

    it('PasswordInput: update:modelValue writes formData.password', async () => {
      const wrapper = shallowMount(AppIntegrationForm, { props: { ...defaultProps } })
      await wrapper
        .findComponent({ name: 'PasswordInput' })
        .vm.$emit('update:modelValue', 'n3wp4ss')
      expect(wrapper.props('formData').password).toBe('n3wp4ss')
    })
  })
})
