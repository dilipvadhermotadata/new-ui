import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (key) => key }),
}))

vi.mock('@/composables/useConstants', () => ({
  useConstants: () => ({
    SINGLE_COLUMN: 'single_column',
    CMDB: 'cmdb',
  }),
}))

vi.mock('lodash/groupBy', () => ({
  default: (arr, key) => {
    const groups = {}
    arr.forEach((item) => {
      const k = item[key] || 'default'
      if (!groups[k]) groups[k] = []
      groups[k].push(item)
    })
    return groups
  },
}))

vi.mock('./column-mapping-picker.vue', () => ({
  default: { name: 'ColumnMappingPicker', template: '<div />' },
}))

import MappingStep from '../step-2.vue'

describe('MappingStep (step-2)', () => {
  const mountComponent = (props = {}) =>
    shallowMount(MappingStep, {
      props: {
        modelValue: {},
        fileColumns: ['Col A', 'Col B'],
        resourceColumns: [
          { columnKey: 'name', columnName: 'Name', required: true, groupName: 'basic' },
          { columnKey: 'email', columnName: 'Email', required: false, groupName: 'basic' },
        ],
        moduleName: 'user',
        ...props,
      },
    })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('has component name MappingStep', () => {
    expect(mountComponent().vm.$options.name).toBe('MappingStep')
  })

  it('computes columnOptions from fileColumns', () => {
    const wrapper = mountComponent()
    const options = wrapper.vm.$.setupState.columnOptions
    expect(options).toEqual([
      { text: 'Col A', key: 'Col A' },
      { text: 'Col B', key: 'Col B' },
    ])
  })

  it('groups resource columns by groupName', () => {
    const wrapper = mountComponent()
    const groups = wrapper.vm.$.setupState.resourceColumnsGroupBy
    expect(groups.basic).toHaveLength(2)
  })

  it('handleChangeValue merges change and emits update:modelValue', () => {
    const wrapper = mountComponent({ modelValue: { name: 'Col A' } })
    wrapper.vm.$.setupState.handleChangeValue({ email: 'Col B' })
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual({
      name: 'Col A',
      email: 'Col B',
    })
  })

  describe('unique identifier columns', () => {
    const requiredByKey = (props) => {
      const wrapper = shallowMount(MappingStep, {
        props: {
          modelValue: {},
          fileColumns: ['Col A'],
          resourceColumns: [
            { columnKey: 'name', columnName: 'Name', required: true, groupName: 'basic' },
            { columnKey: 'serial', columnName: 'Serial', required: false, groupName: 'basic' },
            { columnKey: 'email', columnName: 'Email', required: false, groupName: 'basic' },
          ],
          moduleName: 'asset',
          ...props,
        },
        global: { renderStubDefaultSlot: true },
      })
      return Object.fromEntries(
        wrapper
          .findAllComponents({ name: 'ColumnMappingPicker' })
          .map((picker) => [picker.props('columnName'), picker.props('required')])
      )
    }

    it('marks only natively required columns as required by default', () => {
      expect(requiredByKey()).toEqual({ Name: true, Serial: false, Email: false })
    })

    it('marks selected unique identifiers as required', () => {
      expect(requiredByKey({ uniqueIdentifiers: ['serial'] })).toEqual({
        Name: true,
        Serial: true,
        Email: false,
      })
    })

    it('keeps a required column required when it is also a unique identifier', () => {
      expect(requiredByKey({ uniqueIdentifiers: ['name'] }).Name).toBe(true)
    })
  })

  it('handleChangeValue also emits change', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.handleChangeValue({ name: 'Col A' })
    expect(wrapper.emitted('change')).toBeTruthy()
  })
})
