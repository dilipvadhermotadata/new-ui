/**
 * Test type: Component
 * Covers: field-properties/url.vue — the URL custom field's configuration panel (ACF_001 §2.2).
 */
import { vi, describe, it, expect } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('../../../composables/useBaseFieldProperties', () => ({
  useBaseFieldProperties: vi.fn(() => ({
    GenericForm: {
      name: 'GenericForm',
      template:
        '<div><slot /><span class="permission-block" /><slot name="additional-content" /></div>',
    },
    handleSubmit: vi.fn(),
  })),
}))

import { shallowMount } from '@vue/test-utils'
import UrlProperties from '../../field-properties/url.vue'

const defaultProps = {
  modelValue: {
    type: 'url',
    inputType: 'url',
    title: 'Reference Link',
    defaultValue: '',
    attributes: { systemManagedField: false },
  },
  inProgress: false,
  moduleName: 'request',
}

describe('UrlFieldProperties', () => {
  it('renders without errors', () => {
    expect(shallowMount(UrlProperties, { props: defaultProps }).exists()).toBe(true)
  })

  it('validates the default value with the same rule the form applies', () => {
    const wrapper = shallowMount(UrlProperties, { props: defaultProps })
    expect(wrapper.vm.$.setupState.defaultValueValidationRules).toEqual({
      custom_field_url: true,
      max: 255,
    })
  })

  it('hides the default value input for a system managed field', () => {
    const wrapper = shallowMount(UrlProperties, {
      props: {
        ...defaultProps,
        modelValue: { ...defaultProps.modelValue, attributes: { systemManagedField: true } },
      },
    })
    expect(wrapper.findComponent({ name: 'GenericForm' }).exists()).toBe(true)
    expect(wrapper.html()).not.toContain('default_value')
  })

  it('shows the default value input when the field is not system managed', () => {
    const wrapper = shallowMount(UrlProperties, { props: defaultProps })
    expect(wrapper.html()).toContain('default_value')
  })
})
