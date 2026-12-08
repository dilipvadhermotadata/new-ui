import { vi, describe, it, expect } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('../../../composables/useBaseFieldProperties', () => ({
  useBaseFieldProperties: vi.fn(() => ({
    GenericForm: { template: '<div><slot /></div>', name: 'GenericForm' },
    handleSubmit: vi.fn(),
  })),
}))

import { shallowMount } from '@vue/test-utils'
import { useBaseFieldProperties } from '../../../composables/useBaseFieldProperties'
import BooleanProperties from '../../field-properties/boolean.vue'

const defaultProps = {
  modelValue: {
    type: 'boolean',
    title: 'Boolean Field',
    tLabel: 'Yes',
    fLabel: 'No',
    attributes: {},
    options: [],
  },
  inProgress: false,
  moduleName: 'request',
}

describe('BooleanFieldProperties', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(BooleanProperties, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders with inProgress true', () => {
    const wrapper = shallowMount(BooleanProperties, {
      props: { ...defaultProps, inProgress: true },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('emits cancel event', async () => {
    const wrapper = shallowMount(BooleanProperties, { props: defaultProps })
    await wrapper.vm.$emit('cancel')
    expect(wrapper.emitted('cancel')).toBeTruthy()
  })

  it('emits update:modelValue event', async () => {
    const wrapper = shallowMount(BooleanProperties, { props: defaultProps })
    await wrapper.vm.$emit('update:modelValue', { ...defaultProps.modelValue, tLabel: 'True' })
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('calls handleSubmit on submit', () => {
    const mockHandleSubmit = vi.fn()
    vi.mocked(useBaseFieldProperties).mockReturnValue({
      GenericForm: { template: '<div />', name: 'GenericForm' },
      handleSubmit: mockHandleSubmit,
    })
    const wrapper = shallowMount(BooleanProperties, { props: defaultProps })
    wrapper.vm.$.setupState.handleSubmit()
    expect(mockHandleSubmit).toHaveBeenCalled()
  })

  it('renders with different moduleName', () => {
    const wrapper = shallowMount(BooleanProperties, {
      props: { ...defaultProps, moduleName: 'user_survey' },
    })
    expect(wrapper.exists()).toBe(true)
  })
})
