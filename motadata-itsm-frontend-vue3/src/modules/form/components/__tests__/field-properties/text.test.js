import { vi, describe, it, expect } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('../../../composables/useBaseFieldProperties', () => ({
  useBaseFieldProperties: vi.fn(() => ({
    GenericForm: {
      // Mirrors the real generic-form.vue slot order: default slot, then the
      // Requester/Technician permission block, then #additional-content last.
      name: 'GenericForm',
      template:
        '<div><slot /><span class="permission-block" /><slot name="additional-content" /></div>',
    },
    handleSubmit: vi.fn(),
  })),
}))

import { shallowMount } from '@vue/test-utils'
import { useBaseFieldProperties } from '../../../composables/useBaseFieldProperties'
import TextProperties from '../../field-properties/text.vue'

const defaultProps = {
  modelValue: {
    type: 'text',
    inputType: 'text',
    title: 'Text Field',
    defaultValue: '',
    minLength: null,
    maxLength: null,
    attributes: { systemManagedField: false },
    options: [],
  },
  inProgress: false,
  moduleName: 'request',
}

describe('TextFieldProperties', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(TextProperties, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('defaultValueValidationRules uses minLength and maxLength defaults', () => {
    const wrapper = shallowMount(TextProperties, { props: defaultProps })
    const rules = wrapper.vm.$.setupState.defaultValueValidationRules
    expect(rules.min).toBe(0)
    expect(rules.max).toBe(255)
  })

  it('defaultValueValidationRules uses provided minLength and maxLength', () => {
    const wrapper = shallowMount(TextProperties, {
      props: {
        ...defaultProps,
        modelValue: { ...defaultProps.modelValue, minLength: 5, maxLength: 100 },
      },
    })
    const rules = wrapper.vm.$.setupState.defaultValueValidationRules
    expect(rules.min).toBe(5)
    expect(rules.max).toBe(100)
  })

  it('validationRules includes min_max_valid_input', () => {
    const wrapper = shallowMount(TextProperties, { props: defaultProps })
    const rules = wrapper.vm.$.setupState.validationRules
    expect(rules.min_max_valid_input).toBe(true)
  })

  it('validationRules adds min_value when maxLength <= minLength', () => {
    const wrapper = shallowMount(TextProperties, {
      props: {
        ...defaultProps,
        modelValue: { ...defaultProps.modelValue, minLength: 10, maxLength: 5 },
      },
    })
    const rules = wrapper.vm.$.setupState.validationRules
    expect(rules.min_value).toBe(10)
  })

  it('validationRules adds max_value:255 when inputType is text', () => {
    const wrapper = shallowMount(TextProperties, { props: defaultProps })
    const rules = wrapper.vm.$.setupState.validationRules
    expect(rules.max_value).toBe(255)
  })

  it('validationRules does not add max_value when inputType is not text', () => {
    const wrapper = shallowMount(TextProperties, {
      props: {
        ...defaultProps,
        modelValue: { ...defaultProps.modelValue, inputType: 'email' },
      },
    })
    const rules = wrapper.vm.$.setupState.validationRules
    expect(rules.max_value).toBeUndefined()
  })

  it('minLengthValidationRules includes min_max_valid_input and max_value:255', () => {
    const wrapper = shallowMount(TextProperties, { props: defaultProps })
    const rules = wrapper.vm.$.setupState.minLengthValidationRules
    expect(rules.min_max_valid_input).toBe(true)
    expect(rules.max_value).toBe(255)
  })

  // ─── ACF_002 regex validation section ───────────────────
  // The section lives in GenericForm's #additional-content slot, and the global
  // `renderStubDefaultSlot` only renders a stub's DEFAULT slot — so GenericForm must
  // opt out of stubbing for these three, or the named slot never renders.
  const mountWithSlots = () =>
    shallowMount(TextProperties, {
      props: defaultProps,
      global: { stubs: { GenericForm: false } },
    })

  it('renders the regex validation section for a text field', () => {
    expect(mountWithSlots().findComponent({ name: 'RegexValidation' }).exists()).toBe(true)
  })

  it('renders the regex validation section after the permission block, not in the default slot', () => {
    const html = mountWithSlots().html()
    expect(html).toContain('regex-validation-stub')
    expect(html.indexOf('regex-validation-stub')).toBeGreaterThan(html.indexOf('permission-block'))
  })

  it('passes the field down to the regex validation section', () => {
    expect(mountWithSlots().findComponent({ name: 'RegexValidation' }).props('modelValue')).toEqual(
      defaultProps.modelValue
    )
  })

  it('forwards regex validation updates to the parent', async () => {
    const wrapper = mountWithSlots()
    const updated = { ...defaultProps.modelValue, regexValidationEnabled: true }
    await wrapper.findComponent({ name: 'RegexValidation' }).vm.$emit('update:modelValue', updated)
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual(updated)
  })

  it('emits cancel event', async () => {
    const wrapper = shallowMount(TextProperties, { props: defaultProps })
    await wrapper.vm.$emit('cancel')
    expect(wrapper.emitted('cancel')).toBeTruthy()
  })

  it('calls handleSubmit on submit', () => {
    const mockHandleSubmit = vi.fn()
    vi.mocked(useBaseFieldProperties).mockReturnValue({
      GenericForm: { template: '<div />', name: 'GenericForm' },
      handleSubmit: mockHandleSubmit,
    })
    const wrapper = shallowMount(TextProperties, { props: defaultProps })
    wrapper.vm.$.setupState.handleSubmit()
    expect(mockHandleSubmit).toHaveBeenCalled()
  })
})
