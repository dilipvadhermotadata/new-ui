import { vi, describe, it, expect } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@components/multiple-form-item.vue', () => ({
  default: {
    template:
      '<div><slot name="add-item" :add="() => {}" /><slot :item="{}" :remove="() => {}" :update="() => {}" /></div>',
    name: 'MultipleFormItems',
  },
}))

vi.mock('../../request-field-mapping/field-mapping-item.vue', () => ({
  default: { template: '<div />', name: 'FieldMappingItem' },
}))

import { shallowMount } from '@vue/test-utils'
import FieldMapping from '../../request-field-mapping/field-mapping.vue'

describe('FieldMapping', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(FieldMapping)
    expect(wrapper.exists()).toBe(true)
  })

  it('has default modelValue of empty array', () => {
    const wrapper = shallowMount(FieldMapping)
    expect(wrapper.props('modelValue')).toEqual([])
  })

  it('fieldMapping computed getter returns modelValue', () => {
    const wrapper = shallowMount(FieldMapping, {
      props: { modelValue: [{ guid: 'a1', userField: 'u1', requestField: 'r1' }] },
    })
    expect(wrapper.vm.$.setupState.fieldMapping).toEqual([
      { guid: 'a1', userField: 'u1', requestField: 'r1' },
    ])
  })

  it('fieldMapping computed setter emits update:modelValue', async () => {
    const wrapper = shallowMount(FieldMapping, {
      props: { modelValue: [] },
    })
    const newVal = [{ guid: 'b1', userField: 'u2', requestField: 'r2' }]
    wrapper.vm.$.setupState.fieldMapping = newVal
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([newVal])
  })

  it('fieldMapping computed setter emits change event', async () => {
    const wrapper = shallowMount(FieldMapping, {
      props: { modelValue: [] },
    })
    const newVal = [{ guid: 'c1', userField: 'u3', requestField: 'r3' }]
    wrapper.vm.$.setupState.fieldMapping = newVal
    expect(wrapper.emitted('change')).toBeTruthy()
    expect(wrapper.emitted('change')[0]).toEqual([newVal])
  })

  it('fieldMapping returns empty array when modelValue is null', () => {
    const wrapper = shallowMount(FieldMapping, {
      props: { modelValue: null },
    })
    expect(wrapper.vm.$.setupState.fieldMapping).toEqual([])
  })

  it('accepts canAdd prop', () => {
    const wrapper = shallowMount(FieldMapping, {
      props: { canAdd: false },
    })
    expect(wrapper.props('canAdd')).toBe(false)
  })

  it('accepts disabled prop', () => {
    const wrapper = shallowMount(FieldMapping, {
      props: { disabled: true },
    })
    expect(wrapper.props('disabled')).toBe(true)
  })

  it('accepts userFieldOptions and requestFieldOptions props', () => {
    const userFieldOptions = [{ key: 'u1', text: 'User 1', inputType: 'text' }]
    const requestFieldOptions = [{ key: 'r1', text: 'Request 1', inputType: 'text' }]
    const wrapper = shallowMount(FieldMapping, {
      props: { userFieldOptions, requestFieldOptions },
    })
    expect(wrapper.props('userFieldOptions')).toEqual(userFieldOptions)
    expect(wrapper.props('requestFieldOptions')).toEqual(requestFieldOptions)
  })
})
