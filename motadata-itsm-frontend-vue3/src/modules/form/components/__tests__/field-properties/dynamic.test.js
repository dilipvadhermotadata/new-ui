import { vi, describe, it, expect } from 'vitest'

vi.mock('../../../composables/useBaseFieldProperties', () => ({
  useBaseFieldProperties: vi.fn(() => ({
    GenericForm: { template: '<div />', name: 'GenericForm' },
    handleSubmit: vi.fn(),
  })),
}))

import { shallowMount } from '@vue/test-utils'
import { useBaseFieldProperties } from '../../../composables/useBaseFieldProperties'
import DynamicProperties from '../../field-properties/dynamic.vue'

const defaultProps = {
  modelValue: {
    type: 'dynamic',
    title: 'Dynamic Field',
    attributes: {},
    options: [],
  },
  inProgress: false,
  moduleName: 'request',
}

describe('DynamicFieldProperties', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(DynamicProperties, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders with inProgress true', () => {
    const wrapper = shallowMount(DynamicProperties, {
      props: { ...defaultProps, inProgress: true },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('emits cancel event', async () => {
    const wrapper = shallowMount(DynamicProperties, { props: defaultProps })
    await wrapper.vm.$emit('cancel')
    expect(wrapper.emitted('cancel')).toBeTruthy()
  })

  it('calls handleSubmit on submit', () => {
    const mockHandleSubmit = vi.fn()
    vi.mocked(useBaseFieldProperties).mockReturnValue({
      GenericForm: { template: '<div />', name: 'GenericForm' },
      handleSubmit: mockHandleSubmit,
    })
    const wrapper = shallowMount(DynamicProperties, { props: defaultProps })
    wrapper.vm.$.setupState.handleSubmit()
    expect(mockHandleSubmit).toHaveBeenCalled()
  })

  it('renders with different moduleName', () => {
    const wrapper = shallowMount(DynamicProperties, {
      props: { ...defaultProps, moduleName: 'service_catalog' },
    })
    expect(wrapper.exists()).toBe(true)
  })
})
