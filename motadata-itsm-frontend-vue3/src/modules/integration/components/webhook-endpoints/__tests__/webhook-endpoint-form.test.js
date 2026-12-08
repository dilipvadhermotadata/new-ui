import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ tc: (k) => k })),
}))
vi.mock('@/state/preference/helpers', async () => {
  const { ref } = await import('vue')
  return {
    usePreferenceComputed: vi.fn(() => ({
      tenantPrefrences: ref({ baseUrl: { value: 'https://tenant.example.com' } }),
    })),
  }
})
vi.mock('@modules/plugin-server/components/plugin-picker.vue', () => ({
  default: { name: 'PluginPicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('@utils/copy-to-clipboard', () => ({
  copyToClipboard: vi.fn(),
}))
vi.mock('../../../webhook-endpointa-api', () => ({
  getWebhookAuthToken: vi.fn().mockResolvedValue({ authKey: 'token-abc' }),
}))

import WebhookEndpointForm from '../webhook-endpoint-form.vue'
import { copyToClipboard } from '@utils/copy-to-clipboard'
import { getWebhookAuthToken } from '../../../webhook-endpointa-api'

describe('WebhookEndpointForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const defaultProps = {
    formData: { id: 1, name: 'Hook', webhookEndPointName: 'my-hook', authKey: 'key123' },
  }

  function createWrapper(props = {}) {
    return shallowMount(WebhookEndpointForm, { props: { ...defaultProps, ...props } })
  }

  it('renders without errors', () => {
    expect(createWrapper().exists()).toBe(true)
  })

  it('has 2 webhookAuthTypes options', () => {
    const types = createWrapper().vm.$.setupState.webhookAuthTypes
    expect(types).toHaveLength(2)
    expect(types.map((t) => t.value)).toEqual(['auth_header', 'auth_query_param'])
  })

  it('has 1 actionType option with value plugin', () => {
    const types = createWrapper().vm.$.setupState.actionTypes
    expect(types).toHaveLength(1)
    expect(types[0].value).toBe('plugin')
  })

  it('endPointUrl computed concatenates prefix and webhookEndPointName', () => {
    const endPointUrl = createWrapper().vm.$.setupState.endPointUrl
    expect(endPointUrl).toBe('https://tenant.example.com/api/webhook/my-hook')
  })

  it('authKey computed prefixes with Apikey', () => {
    const authKey = createWrapper().vm.$.setupState.authKey
    expect(authKey).toBe('Apikey key123')
  })

  it('authQuery computed returns url with auth param', () => {
    const authQuery = createWrapper().vm.$.setupState.authQuery
    expect(authQuery).toContain('?auth=key123')
  })

  it('handleCopy endPointUrl copies and sets copyEndpointUrl flag', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    state.handleCopy('endPointUrl')
    expect(copyToClipboard).toHaveBeenCalledWith(state.endPointUrl)
    expect(state.copyEndpointUrl).toBe(true)
  })

  it('handleCopy authKey copies and sets copyAuthKey flag', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    state.handleCopy('authKey')
    expect(copyToClipboard).toHaveBeenCalledWith(state.authKey)
    expect(state.copyAuthKey).toBe(true)
  })

  it('handleCopy authQuery copies and sets copyAuthQuery flag', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    state.handleCopy('authQuery')
    expect(copyToClipboard).toHaveBeenCalledWith(state.authQuery)
    expect(state.copyAuthQuery).toBe(true)
  })

  it('calls getWebhookAuthToken on mount when formData has no id', () => {
    shallowMount(WebhookEndpointForm, {
      props: { formData: { name: 'New Hook', webhookEndPointName: 'new-hook' } },
    })
    expect(getWebhookAuthToken).toHaveBeenCalled()
  })

  it('does not call getWebhookAuthToken when formData already has id', () => {
    createWrapper()
    expect(getWebhookAuthToken).not.toHaveBeenCalled()
  })

  it('shows plugin picker when actionType is plugin', () => {
    const wrapper = createWrapper({
      formData: { ...defaultProps.formData, actionType: 'plugin' },
    })
    expect(wrapper.html()).toContain('plugin-picker-stub')
  })

  it('does not show plugin picker for other action types', () => {
    const wrapper = createWrapper({
      formData: { ...defaultProps.formData, actionType: 'other' },
    })
    expect(wrapper.html()).not.toContain('plugin-picker-stub')
  })
  describe('v-model bindings', () => {
    // name and webhookEndPointName both carry id="name-input" in the source,
    // so the label is the only reliable discriminator for those two.
    const findByLabel = (wrapper, label) =>
      wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .find((c) => c.attributes('label') === label)

    const findById = (wrapper, id) =>
      wrapper.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.attributes('id') === id)

    it('name FlotoFormItem: update:modelValue writes formData.name', async () => {
      const wrapper = createWrapper()
      await findByLabel(wrapper, 'name').vm.$emit('update:modelValue', 'Deploy hook')
      expect(wrapper.props('formData').name).toBe('Deploy hook')
    })

    it('webhookEndPointName FlotoFormItem: update:modelValue writes formData.webhookEndPointName', async () => {
      const wrapper = createWrapper({ formData: { name: 'Hook', authKey: 'k' } })
      await findByLabel(wrapper, 'webhook_end_point_name').vm.$emit(
        'update:modelValue',
        'deploy-hook'
      )
      expect(wrapper.props('formData').webhookEndPointName).toBe('deploy-hook')
    })

    it('description FlotoFormItem: update:modelValue writes formData.description', async () => {
      const wrapper = createWrapper()
      await findById(wrapper, 'description-input').vm.$emit('update:modelValue', 'CI deploy hook')
      expect(wrapper.props('formData').description).toBe('CI deploy hook')
    })

    it('auth-type FlotoDropdownPicker: update:modelValue writes formData.webhookAuthType and reveals the auth-header fields', async () => {
      const wrapper = createWrapper()
      const pickers = wrapper.findAllComponents({ name: 'FlotoDropdownPicker' })
      await pickers[0].vm.$emit('update:modelValue', 'auth_header')
      expect(wrapper.props('formData').webhookAuthType).toBe('auth_header')
      await wrapper.vm.$nextTick()
      // the auth_header branch renders the endpoint-url + auth-key readonly rows
      expect(findByLabel(wrapper, 'endpoint_url')).toBeDefined()
      expect(findByLabel(wrapper, 'auth_key')).toBeDefined()
    })

    it('action-type FlotoDropdownPicker: update:modelValue writes formData.actionType and reveals the plugin picker', async () => {
      const wrapper = createWrapper()
      const pickers = wrapper.findAllComponents({ name: 'FlotoDropdownPicker' })
      await pickers[pickers.length - 1].vm.$emit('update:modelValue', 'plugin')
      expect(wrapper.props('formData').actionType).toBe('plugin')
      await wrapper.vm.$nextTick()
      expect(wrapper.findComponent({ name: 'PluginPicker' }).exists()).toBe(true)
    })

    it('PluginPicker: update:modelValue writes formData.pluginIdentifier', async () => {
      const wrapper = createWrapper({
        formData: { id: 1, name: 'Hook', authKey: 'k', actionType: 'plugin' },
      })
      await wrapper.findComponent({ name: 'PluginPicker' }).vm.$emit('update:modelValue', 'plg-7')
      expect(wrapper.props('formData').pluginIdentifier).toBe('plg-7')
    })
  })
})
