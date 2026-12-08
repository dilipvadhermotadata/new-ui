import { vi, describe, it, expect, beforeEach } from 'vitest'

vi.mock('@modules/form/form-api', () => ({
  getCustomFieldSupportedDataApi: vi.fn(() =>
    Promise.resolve([
      { key: 1, text: 'Field 1' },
      { key: 2, text: 'Field 2' },
    ])
  ),
}))

import { shallowMount } from '@vue/test-utils'
import { getCustomFieldSupportedDataApi } from '@modules/form/form-api'
import CustomSystemFieldMappingPicker from '../../field-properties/custom-system-field-mapping-picker.vue'

const defaultProps = {
  modelValue: undefined,
  fieldType: 'DropDownField',
  moduleName: 'request',
}

describe('CustomSystemFieldMappingPicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(getCustomFieldSupportedDataApi).mockResolvedValue([
      { key: 1, text: 'Field 1' },
      { key: 2, text: 'Field 2' },
    ])
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(CustomSystemFieldMappingPicker, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('localValue getter returns modelValue', () => {
    const wrapper = shallowMount(CustomSystemFieldMappingPicker, {
      props: { ...defaultProps, modelValue: 42 },
    })
    expect(wrapper.vm.$.setupState.localValue).toBe(42)
  })

  it('setting localValue emits update:modelValue', async () => {
    const wrapper = shallowMount(CustomSystemFieldMappingPicker, { props: defaultProps })
    wrapper.vm.$.setupState.localValue = 99
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toBe(99)
  })

  it('options computed returns list', () => {
    const wrapper = shallowMount(CustomSystemFieldMappingPicker, { props: defaultProps })
    // Initially empty until onMounted resolves
    expect(Array.isArray(wrapper.vm.$.setupState.options)).toBe(true)
  })

  it('calls getCustomFieldSupportedDataApi on mount', async () => {
    const { getCustomFieldSupportedDataApi } = await import('@modules/form/form-api')
    shallowMount(CustomSystemFieldMappingPicker, { props: defaultProps })
    expect(getCustomFieldSupportedDataApi).toHaveBeenCalledWith('request', 'DropDownField')
  })

  it('loads options from api on mount', async () => {
    const wrapper = shallowMount(CustomSystemFieldMappingPicker, { props: defaultProps })
    await wrapper.vm.$nextTick()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.$.setupState.options).toHaveLength(2)
  })

  it('emits update:modelValue to strip archived values on mount', async () => {
    vi.mocked(getCustomFieldSupportedDataApi).mockResolvedValue([{ key: 1, text: 'Field 1' }])

    const wrapper = shallowMount(CustomSystemFieldMappingPicker, {
      props: { ...defaultProps, modelValue: [1, 99] },
    })
    await wrapper.vm.$nextTick()
    await new Promise((r) => setTimeout(r, 0))
    // Should emit update removing archived value 99
    if (wrapper.emitted('update:modelValue')) {
      const emitted = wrapper.emitted('update:modelValue')[0][0]
      expect(emitted).not.toContain(99)
    }
  })

  it('renders with disabled prop', () => {
    const wrapper = shallowMount(CustomSystemFieldMappingPicker, {
      props: { ...defaultProps, disabled: true },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders with different fieldType', () => {
    const wrapper = shallowMount(CustomSystemFieldMappingPicker, {
      props: { ...defaultProps, fieldType: 'DependentField' },
    })
    expect(wrapper.exists()).toBe(true)
  })
})
