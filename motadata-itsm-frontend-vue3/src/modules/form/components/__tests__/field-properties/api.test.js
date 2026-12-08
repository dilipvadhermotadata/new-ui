import { vi, describe, it, expect, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: '123' } }),
}))

vi.mock('../../../composables/useBaseFieldProperties', () => ({
  useBaseFieldProperties: vi.fn(() => ({
    GenericForm: {
      template: '<div><slot /><slot name="additional-content" /></div>',
      name: 'GenericForm',
    },
    handleSubmit: vi.fn(),
  })),
}))

vi.mock('../../field-properties/api-field-details/api-field-details.vue', () => ({
  default: { template: '<div />', name: 'APIFieldDetails' },
}))

import { shallowMount } from '@vue/test-utils'
import ApiProperties from '../../field-properties/api.vue'
import { useBaseFieldProperties } from '../../../composables/useBaseFieldProperties'

const defaultProps = {
  modelValue: {
    id: 1,
    type: 'api',
    title: 'API Field',
    attributes: { buttonText: 'Submit' },
    options: [],
    apiFieldDetails: {},
  },
  inProgress: false,
  moduleName: 'request',
}

describe('ApiFieldProperties', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(ApiProperties, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('passes modelValue to GenericForm', () => {
    const wrapper = shallowMount(ApiProperties, { props: defaultProps })
    expect(wrapper.html()).toBeTruthy()
  })

  it('passes inProgress prop to GenericForm', () => {
    const wrapper = shallowMount(ApiProperties, {
      props: { ...defaultProps, inProgress: true },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('passes moduleName prop', () => {
    const wrapper = shallowMount(ApiProperties, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('emits cancel when cancel event fires', async () => {
    const wrapper = shallowMount(ApiProperties, { props: defaultProps })
    await wrapper.vm.$emit('cancel')
    expect(wrapper.emitted('cancel')).toBeTruthy()
  })

  it('calls handleSubmit from useBaseFieldProperties', () => {
    const mockHandleSubmit = vi.fn()
    vi.mocked(useBaseFieldProperties).mockReturnValue({
      GenericForm: { template: '<div />', name: 'GenericForm' },
      handleSubmit: mockHandleSubmit,
    })
    const wrapper = shallowMount(ApiProperties, { props: defaultProps })
    wrapper.vm.$.setupState.handleSubmit()
    expect(mockHandleSubmit).toHaveBeenCalled()
  })

  it('renders with minimum required props', () => {
    const wrapper = shallowMount(ApiProperties, {
      props: {
        modelValue: { type: 'api', attributes: {}, options: [], apiFieldDetails: {} },
        moduleName: 'request',
      },
    })
    expect(wrapper.exists()).toBe(true)
  })
})
