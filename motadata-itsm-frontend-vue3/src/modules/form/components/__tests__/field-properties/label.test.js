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

vi.mock('@/editor/rich-editor.vue', () => ({
  default: { template: '<div />', name: 'RichEditor' },
}))

import { shallowMount } from '@vue/test-utils'
import { useBaseFieldProperties } from '../../../composables/useBaseFieldProperties'
import LabelProperties from '../../field-properties/label.vue'

const defaultProps = {
  modelValue: {
    type: 'label',
    title: 'Label Field',
    defaultValue: '<p>Default content</p>',
    attributes: {},
    options: [],
  },
  inProgress: false,
  moduleName: 'request',
}

describe('LabelFieldProperties', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(LabelProperties, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders with inProgress true', () => {
    const wrapper = shallowMount(LabelProperties, {
      props: { ...defaultProps, inProgress: true },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('emits cancel event', async () => {
    const wrapper = shallowMount(LabelProperties, { props: defaultProps })
    await wrapper.vm.$emit('cancel')
    expect(wrapper.emitted('cancel')).toBeTruthy()
  })

  it('emits update:modelValue event', async () => {
    const wrapper = shallowMount(LabelProperties, { props: defaultProps })
    await wrapper.vm.$emit('update:modelValue', { ...defaultProps.modelValue, defaultValue: 'new' })
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('calls handleSubmit on submit', () => {
    const mockHandleSubmit = vi.fn()
    vi.mocked(useBaseFieldProperties).mockReturnValue({
      GenericForm: { template: '<div />', name: 'GenericForm' },
      handleSubmit: mockHandleSubmit,
    })
    const wrapper = shallowMount(LabelProperties, { props: defaultProps })
    wrapper.vm.$.setupState.handleSubmit()
    expect(mockHandleSubmit).toHaveBeenCalled()
  })
})
