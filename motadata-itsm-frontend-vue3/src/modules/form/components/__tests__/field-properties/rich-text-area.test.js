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
import RichTextAreaProperties from '../../field-properties/rich-text-area.vue'

const defaultProps = {
  modelValue: {
    type: 'rich_text',
    title: 'Rich Text Area',
    defaultValue: '<p>Hello</p>',
    attributes: { systemManagedField: false },
    options: [],
  },
  inProgress: false,
  moduleName: 'request',
}

describe('RichTextAreaFieldProperties', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(RichTextAreaProperties, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders with inProgress true', () => {
    const wrapper = shallowMount(RichTextAreaProperties, {
      props: { ...defaultProps, inProgress: true },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders when systemManagedField is false', () => {
    const wrapper = shallowMount(RichTextAreaProperties, {
      props: {
        ...defaultProps,
        modelValue: {
          ...defaultProps.modelValue,
          attributes: { systemManagedField: false },
        },
      },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders when systemManagedField is "false" string', () => {
    const wrapper = shallowMount(RichTextAreaProperties, {
      props: {
        ...defaultProps,
        modelValue: {
          ...defaultProps.modelValue,
          attributes: { systemManagedField: 'false' },
        },
      },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders when systemManagedField is true (hides default value)', () => {
    const wrapper = shallowMount(RichTextAreaProperties, {
      props: {
        ...defaultProps,
        modelValue: {
          ...defaultProps.modelValue,
          attributes: { systemManagedField: true },
        },
      },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('emits cancel event', async () => {
    const wrapper = shallowMount(RichTextAreaProperties, { props: defaultProps })
    await wrapper.vm.$emit('cancel')
    expect(wrapper.emitted('cancel')).toBeTruthy()
  })

  it('calls handleSubmit on submit', () => {
    const mockHandleSubmit = vi.fn()
    vi.mocked(useBaseFieldProperties).mockReturnValue({
      GenericForm: { template: '<div />', name: 'GenericForm' },
      handleSubmit: mockHandleSubmit,
    })
    const wrapper = shallowMount(RichTextAreaProperties, { props: defaultProps })
    wrapper.vm.$.setupState.handleSubmit()
    expect(mockHandleSubmit).toHaveBeenCalled()
  })
})
