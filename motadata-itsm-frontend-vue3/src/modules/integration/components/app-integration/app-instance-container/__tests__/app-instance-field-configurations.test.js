import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('./app-instance-fields.vue', () => ({
  default: { name: 'AppInstanceFields', template: '<div />', props: ['modelValue', 'fields'] },
}))

import AppInstanceFieldConfiguration from '../app-instance-field-configurations.vue'

describe('AppInstanceFieldConfiguration', () => {
  const defaultProps = {
    resource: {
      dynamicProperties: [
        { fieldType: 'form_field', name: 'field1', displayName: 'Field 1' },
        { fieldType: 'list_field', name: 'field2', displayName: 'Field 2' },
      ],
    },
    modelValue: { field1: 'value1' },
  }

  function createWrapper(props = {}) {
    return shallowMount(AppInstanceFieldConfiguration, { props: { ...defaultProps, ...props } })
  }

  it('renders without errors', () => {
    expect(createWrapper().exists()).toBe(true)
  })

  it('fields computed filters dynamicProperties by form_field type', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.$.setupState.fields).toHaveLength(1)
    expect(wrapper.vm.$.setupState.fields[0].name).toBe('field1')
  })

  it('instanceData computed returns modelValue', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.$.setupState.instanceData).toEqual({ field1: 'value1' })
  })

  it('instanceData setter emits update:modelValue merging with existing data', () => {
    const wrapper = createWrapper()
    wrapper.vm.$.setupState.instanceData = { field1: 'new-value' }
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    const emitted = wrapper.emitted('update:modelValue')[0][0]
    expect(emitted.field1).toBe('new-value')
  })

  it('fields is empty array when resource has no dynamicProperties', () => {
    const wrapper = createWrapper({ resource: {} })
    expect(wrapper.vm.$.setupState.fields).toHaveLength(0)
  })
})
