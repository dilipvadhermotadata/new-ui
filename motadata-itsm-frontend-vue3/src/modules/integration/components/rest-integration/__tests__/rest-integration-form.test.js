import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __tc: (k) => k })),
}))
vi.mock('../transient-info.vue', () => ({
  default: { name: 'TransientInfo', template: '<div />', props: ['info'] },
}))
vi.mock('@components/data-picker/proxy-server-picker.vue', () => ({
  default: { name: 'ProxyServerPicker', template: '<div />', props: ['modelValue'] },
}))

import RestIntegrationForm from '../rest-integration-form.vue'

describe('RestIntegrationForm', () => {
  const defaultProps = {
    formData: { name: 'REST Integration', accessLevel: 'any_user', proxyConfigId: null },
    resetForm: vi.fn(),
  }

  function createWrapper(props = {}) {
    return shallowMount(RestIntegrationForm, { props: { ...defaultProps, ...props } })
  }

  it('renders without errors', () => {
    expect(createWrapper().exists()).toBe(true)
  })

  it('has two access level options', () => {
    const opts = createWrapper().vm.$.setupState.accessLevelOptions
    expect(opts).toHaveLength(2)
    expect(opts[0].value).toBe('any_user')
    expect(opts[1].value).toBe('specific_user')
  })

  it('disabled is false when formData has no id', () => {
    expect(createWrapper().vm.$.setupState.disabled).toBe(false)
  })

  it('disabled is true when formData has id and canEdit is false', () => {
    const wrapper = createWrapper({
      formData: { ...defaultProps.formData, id: 1, canEdit: false },
    })
    expect(wrapper.vm.$.setupState.disabled).toBe(true)
  })

  it('shows TransientInfo only when formData.transientInfo is set', () => {
    const wrapper = createWrapper()
    expect(wrapper.html()).not.toContain('transient-info-stub')

    const wrapper2 = createWrapper({
      formData: { ...defaultProps.formData, transientInfo: { basicAuth: 'auth' } },
    })
    expect(wrapper2.html()).toContain('transient-info-stub')
  })

  it('shows user picker when accessLevel is specific_user', () => {
    const wrapper = createWrapper({
      formData: { ...defaultProps.formData, accessLevel: 'specific_user' },
    })
    expect(wrapper.html()).toContain('stub-FlotoRequesterPicker')
  })
  describe('v-model bindings', () => {
    const findById = (wrapper, id) =>
      wrapper.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.attributes('id') === id)

    it.each([
      ['name-input', 'name', 'Slack REST'],
      ['description-input', 'description', 'Outbound webhooks'],
    ])('%s FlotoFormItem: update:modelValue writes formData.%s', async (id, field, value) => {
      const wrapper = createWrapper()
      await findById(wrapper, id).vm.$emit('update:modelValue', value)
      expect(wrapper.props('formData')[field]).toBe(value)
    })

    it('ProxyServerPicker: update:modelValue writes formData.proxyConfigId', async () => {
      const wrapper = createWrapper()
      await wrapper.findComponent({ name: 'ProxyServerPicker' }).vm.$emit('update:modelValue', 12)
      expect(wrapper.props('formData').proxyConfigId).toBe(12)
    })

    it('MRadioGroup: update:modelValue writes formData.accessLevel', async () => {
      const wrapper = createWrapper()
      await wrapper
        .findComponent({ name: 'MRadioGroup' })
        .vm.$emit('update:modelValue', 'specific_user')
      expect(wrapper.props('formData').accessLevel).toBe('specific_user')
    })

    it('FlotoRequesterPicker: update:modelValue writes formData.userId', async () => {
      const wrapper = createWrapper({
        formData: { name: 'R', accessLevel: 'specific_user', proxyConfigId: null },
      })
      await wrapper
        .findComponent({ name: 'FlotoRequesterPicker' })
        .vm.$emit('update:modelValue', 31)
      expect(wrapper.props('formData').userId).toBe(31)
    })
  })
})
