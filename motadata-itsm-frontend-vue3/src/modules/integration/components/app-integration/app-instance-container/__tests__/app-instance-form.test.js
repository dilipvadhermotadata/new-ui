import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k })),
}))
vi.mock('@components/data-picker/integration-connector-picker.vue', () => ({
  default: { name: 'IntegrationConnectorPicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('./app-instance-field-configurations.vue', () => ({
  default: {
    name: 'AppInstanceFieldConfigurations',
    template: '<div />',
    props: ['modelValue', 'resource'],
  },
}))

import AppInstanceForm from '../app-instance-form.vue'

describe('AppInstanceForm', () => {
  const defaultProps = {
    formData: { name: 'Instance 1', connectorId: 5, description: '', instanceData: {} },
    resetForm: vi.fn(),
    resource: { dynamicProperties: [] },
  }

  it('renders without errors', () => {
    expect(shallowMount(AppInstanceForm, { props: defaultProps }).exists()).toBe(true)
  })

  it('renders IntegrationConnectorPicker', () => {
    const wrapper = shallowMount(AppInstanceForm, { props: defaultProps })
    expect(wrapper.findComponent({ name: 'IntegrationConnectorPicker' }).exists()).toBe(true)
  })

  it('renders AppInstanceFieldConfigurations', () => {
    const wrapper = shallowMount(AppInstanceForm, { props: defaultProps })
    expect(wrapper.findComponent({ name: 'AppInstanceFieldConfigurations' }).exists()).toBe(true)
  })
  describe('v-model bindings', () => {
    const findById = (wrapper, id) =>
      wrapper.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.attributes('id') === id)

    it.each([
      ['name-input', 'name', 'Prod instance'],
      ['description-input', 'description', 'Production connector'],
    ])('%s FlotoFormItem: update:modelValue writes formData.%s', async (id, field, value) => {
      const wrapper = shallowMount(AppInstanceForm, { props: { ...defaultProps } })
      await findById(wrapper, id).vm.$emit('update:modelValue', value)
      expect(wrapper.props('formData')[field]).toBe(value)
    })

    it('IntegrationConnectorPicker: update:modelValue writes formData.connectorId', async () => {
      const wrapper = shallowMount(AppInstanceForm, { props: { ...defaultProps } })
      await wrapper
        .findComponent({ name: 'IntegrationConnectorPicker' })
        .vm.$emit('update:modelValue', 9)
      expect(wrapper.props('formData').connectorId).toBe(9)
    })
  })
})
