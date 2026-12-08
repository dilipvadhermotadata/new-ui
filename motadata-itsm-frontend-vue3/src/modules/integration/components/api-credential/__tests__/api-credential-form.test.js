import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('../option-map', () => ({
  apiAuthTypeOptions: vi.fn(() => [
    { text: 'Basic Auth', key: 'basic_auth', value: 'basic_auth' },
    { text: 'OAuth', key: 'oauth', value: 'oauth' },
    { text: 'API Key', key: 'api_key', value: 'api_key' },
  ]),
}))
vi.mock('./basic-auth-form.vue', () => ({
  default: { name: 'BasicAuthForm', template: '<div />' },
}))
vi.mock('./oauth-form.vue', () => ({
  default: { name: 'OAuthForm', template: '<div />' },
}))
vi.mock('./api-key-form.vue', () => ({
  default: { name: 'ApiKeyForm', template: '<div />' },
}))
vi.mock('@components/data-picker/proxy-server-picker.vue', () => ({
  default: { name: 'ProxyServerPicker', template: '<div />' },
}))

import ApiCredentialForm from '../api-credential-form.vue'

describe('ApiCredentialForm', () => {
  const defaultProps = {
    formData: { apiAuthType: 'basic_auth', name: 'test', apiKeyValueMap: {} },
    resetForm: vi.fn(),
    oauthUrl: 'https://example.com/oauth/callback',
  }

  function createWrapper(props = {}) {
    return shallowMount(ApiCredentialForm, { props: { ...defaultProps, ...props } })
  }

  it('renders without errors', () => {
    expect(createWrapper().exists()).toBe(true)
  })

  it('shows BasicAuthForm when apiAuthType is basic_auth', () => {
    const wrapper = createWrapper()
    expect(wrapper.html()).toContain('basic-auth-form-stub')
  })

  it('hides BasicAuthForm when apiAuthType is oauth', () => {
    const wrapper = createWrapper({
      formData: { ...defaultProps.formData, apiAuthType: 'oauth' },
    })
    expect(wrapper.html()).not.toContain('basic-auth-form-stub')
    expect(wrapper.html()).toContain('o-auth-form-stub')
  })

  it('shows ApiKeyForm when apiAuthType is api_key', () => {
    const wrapper = createWrapper({
      formData: { ...defaultProps.formData, apiAuthType: 'api_key' },
    })
    expect(wrapper.html()).toContain('api-key-form-stub')
  })

  it('disabled is false when formData has no id', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.$.setupState.disabled).toBe(false)
  })

  it('disabled is true when formData has id and canEdit is false', () => {
    const wrapper = createWrapper({
      formData: { ...defaultProps.formData, id: 1, canEdit: false },
    })
    expect(wrapper.vm.$.setupState.disabled).toBe(true)
  })

  it('disabled is false when formData has id and canEdit is true', () => {
    const wrapper = createWrapper({
      formData: { ...defaultProps.formData, id: 1, canEdit: true },
    })
    expect(wrapper.vm.$.setupState.disabled).toBe(false)
  })
  describe('v-model bindings', () => {
    const findById = (wrapper, id) =>
      wrapper.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.attributes('id') === id)

    it('name FlotoFormItem: update:modelValue writes formData.name', async () => {
      const wrapper = createWrapper()
      await findById(wrapper, 'name-input').vm.$emit('update:modelValue', 'Jira credential')
      expect(wrapper.props('formData').name).toBe('Jira credential')
    })

    it('description FlotoFormItem: update:modelValue writes formData.description', async () => {
      const wrapper = createWrapper()
      await findById(wrapper, 'description-input').vm.$emit('update:modelValue', 'For Jira Cloud')
      expect(wrapper.props('formData').description).toBe('For Jira Cloud')
    })

    it('MRadioGroup: update:modelValue writes formData.apiAuthType and swaps the rendered sub-form', async () => {
      const wrapper = createWrapper()
      expect(wrapper.findComponent({ name: 'BasicAuthForm' }).exists()).toBe(true)
      await wrapper.findComponent({ name: 'MRadioGroup' }).vm.$emit('update:modelValue', 'oauth')
      expect(wrapper.props('formData').apiAuthType).toBe('oauth')
      await wrapper.vm.$nextTick()
      expect(wrapper.findComponent({ name: 'OAuthForm' }).exists()).toBe(true)
    })

    it('ProxyServerPicker: update:modelValue writes formData.proxyConfigId', async () => {
      const wrapper = createWrapper()
      await wrapper.findComponent({ name: 'ProxyServerPicker' }).vm.$emit('update:modelValue', 42)
      expect(wrapper.props('formData').proxyConfigId).toBe(42)
    })
  })
})
