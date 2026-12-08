import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { config } from '@vue/test-utils'
import AddressForm from '@components/address-form.vue'

// AddressForm uses $t() in template — provide a global mock
const globalMocks = {
  global: {
    mocks: {
      $t: (key) => key,
    },
  },
}

describe('AddressForm', () => {
  const defaultValue = {
    street: '123 Main St',
    landmark: 'Near Park',
    city: 'Springfield',
    pinCode: '123456',
    state: 'Illinois',
    country: 'USA',
  }

  it('renders without errors', () => {
    const wrapper = mount(AddressForm, {
      props: { modelValue: {} },
      ...globalMocks,
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoFormItem components when not disabled', () => {
    const wrapper = mount(AddressForm, {
      props: { modelValue: defaultValue },
      ...globalMocks,
    })
    const formItems = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    expect(formItems.length).toBeGreaterThan(0)
  })

  it('renders FlotoFormItemReadOnly components when disabled', () => {
    const wrapper = mount(AddressForm, {
      props: { modelValue: defaultValue, disabled: true },
      ...globalMocks,
    })
    const readOnlyItems = wrapper.findAllComponents({ name: 'FlotoFormItemReadOnly' })
    expect(readOnlyItems.length).toBeGreaterThan(0)
  })

  it('displays field values in read-only mode', () => {
    const wrapper = mount(AddressForm, {
      props: { modelValue: defaultValue, disabled: true },
      ...globalMocks,
    })
    expect(wrapper.text()).toContain('123 Main St')
    expect(wrapper.text()).toContain('Near Park')
    expect(wrapper.text()).toContain('Springfield')
  })

  it('shows --- for empty fields in read-only mode', () => {
    const wrapper = mount(AddressForm, {
      props: { modelValue: {}, disabled: true },
      ...globalMocks,
    })
    expect(wrapper.text()).toContain('---')
  })

  it('isRequired returns true for mandatory fields', () => {
    const wrapper = mount(AddressForm, {
      props: {
        modelValue: {},
        mandatoryFields: ['street', 'city'],
      },
      ...globalMocks,
    })
    const isRequired = wrapper.vm.$.setupState.isRequired
    expect(isRequired('street')).toBe(true)
    expect(isRequired('city')).toBe(true)
    expect(isRequired('landmark')).toBe(false)
  })

  it('isRequired returns false when mandatoryFields is empty', () => {
    const wrapper = mount(AddressForm, {
      props: { modelValue: {} },
      ...globalMocks,
    })
    const isRequired = wrapper.vm.$.setupState.isRequired
    expect(isRequired('street')).toBe(false)
    expect(isRequired('city')).toBe(false)
  })

  it('renders with custom type prop without error', () => {
    const wrapper = mount(AddressForm, {
      props: { modelValue: {}, type: 'billing' },
      ...globalMocks,
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders 6 form fields (street, landmark, city, pincode, state, country)', () => {
    const wrapper = mount(AddressForm, {
      props: { modelValue: defaultValue },
      ...globalMocks,
    })
    const formItems = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    expect(formItems).toHaveLength(6)
  })
})
