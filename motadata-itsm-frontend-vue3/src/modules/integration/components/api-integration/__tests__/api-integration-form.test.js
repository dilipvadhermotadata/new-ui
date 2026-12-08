import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('@utils/copy-to-clipboard', () => ({
  copyToClipboard: vi.fn(),
}))

import ApiIntegrationForm from '../api-integration-form.vue'
import { copyToClipboard } from '@utils/copy-to-clipboard'

describe('ApiIntegrationForm', () => {
  const defaultProps = {
    formData: { name: 'Test Integration', userId: 1, apiKey: 'key-abc' },
    resetForm: vi.fn(),
  }

  function createWrapper(props = {}) {
    return shallowMount(ApiIntegrationForm, { props: { ...defaultProps, ...props } })
  }

  it('renders without errors', () => {
    expect(createWrapper().exists()).toBe(true)
  })

  it('disabled is false when formData has no id', () => {
    expect(createWrapper().vm.$.setupState.disabled).toBe(false)
  })

  it('disabled is true when formData has id', () => {
    const wrapper = createWrapper({ formData: { ...defaultProps.formData, id: 1 } })
    expect(wrapper.vm.$.setupState.disabled).toBe(true)
  })

  it('copyGeneratedApi calls copyToClipboard with apiKey and sets flag', () => {
    const wrapper = createWrapper({ formData: { ...defaultProps.formData, id: 1 } })
    wrapper.vm.$.setupState.copyGeneratedApi()
    expect(copyToClipboard).toHaveBeenCalledWith('key-abc')
    expect(wrapper.vm.$.setupState.copyGeneratedApiKey).toBe(true)
  })

  it('shows apiKey field when formData has userId and id', () => {
    const wrapper = createWrapper({
      formData: { ...defaultProps.formData, id: 10, userId: 5 },
    })
    expect(wrapper.html()).toContain('generate-api-input')
  })

  it('hides apiKey field when formData has no id', () => {
    const wrapper = createWrapper()
    expect(wrapper.html()).not.toContain('generate-api-input')
  })
  describe('v-model bindings', () => {
    const findById = (wrapper, id) =>
      wrapper.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.attributes('id') === id)

    it.each([
      ['name-input', 'name', 'Zendesk API'],
      ['description-input', 'description', 'Ticket sync'],
    ])('%s FlotoFormItem: update:modelValue writes formData.%s', async (id, field, value) => {
      const wrapper = shallowMount(ApiIntegrationForm, { props: { ...defaultProps } })
      await findById(wrapper, id).vm.$emit('update:modelValue', value)
      expect(wrapper.props('formData')[field]).toBe(value)
    })

    it('FlotoRequesterPicker: update:modelValue writes formData.userId', async () => {
      const wrapper = shallowMount(ApiIntegrationForm, { props: { ...defaultProps } })
      await wrapper
        .findComponent({ name: 'FlotoRequesterPicker' })
        .vm.$emit('update:modelValue', 77)
      expect(wrapper.props('formData').userId).toBe(77)
    })
  })
})
