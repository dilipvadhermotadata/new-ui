import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@components/password-input.vue', () => ({
  default: { name: 'PasswordInput', template: '<div />', props: ['modelValue'] },
}))

import AppInstanceFields from '../app-instance-fields.vue'

describe('AppInstanceFields', () => {
  const defaultProps = {
    modelValue: { username: 'admin', active: true },
    fields: [
      { name: 'username', displayName: 'Username', fieldDataType: 'string' },
      { name: 'active', displayName: 'Active', fieldDataType: 'boolean' },
    ],
  }

  function createWrapper(props = {}) {
    return shallowMount(AppInstanceFields, { props: { ...defaultProps, ...props } })
  }

  it('renders without errors', () => {
    expect(createWrapper().exists()).toBe(true)
  })

  it('getValue returns correct field value from modelValue', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.$.setupState.getValue({ name: 'username' })).toBe('admin')
  })

  it('getValue returns undefined for missing field', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.$.setupState.getValue({ name: 'missing' })).toBeUndefined()
  })

  it('handleChange emits update:modelValue with field name key', () => {
    const wrapper = createWrapper()
    wrapper.vm.$.setupState.handleChange('new-value', { name: 'username' })
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual({ username: 'new-value' })
  })

  it('fieldRules returns show:true when no conditions', () => {
    const wrapper = createWrapper()
    const rule = wrapper.vm.$.setupState.fieldRules({ name: 'username' })
    expect(rule.show).toBe(true)
  })

  it('fieldRules evaluates show condition correctly', () => {
    const wrapper = createWrapper({
      modelValue: { type: 'A' },
      fields: [{ name: 'field1', displayName: 'F', fieldDataType: 'string' }],
    })
    const rule = wrapper.vm.$.setupState.fieldRules({
      name: 'field1',
      conditions: [{ action: 'show', fieldName: 'type', fieldValue: 'B' }],
    })
    expect(rule.show).toBe(false)
  })

  it('fieldRules shows field when condition matches', () => {
    const wrapper = createWrapper({
      modelValue: { type: 'B' },
      fields: [{ name: 'field1', displayName: 'F', fieldDataType: 'string' }],
    })
    const rule = wrapper.vm.$.setupState.fieldRules({
      name: 'field1',
      conditions: [{ action: 'show', fieldName: 'type', fieldValue: 'B' }],
    })
    expect(rule.show).toBe(true)
  })

  it('validationRules returns required from field.requires', () => {
    const wrapper = createWrapper()
    const rules = wrapper.vm.$.setupState.validationRules({ name: 'username', requires: true })
    expect(rules.required).toBe(true)
  })

  it('fieldRules required condition matches and mandate=true', () => {
    const wrapper = createWrapper({
      modelValue: { type: 'X' },
      fields: [{ name: 'f', displayName: 'F', fieldDataType: 'string' }],
    })
    const rule = wrapper.vm.$.setupState.fieldRules({
      name: 'f',
      conditions: [{ action: 'required', fieldName: 'type', fieldValue: 'X' }],
    })
    expect(rule.mandate).toBe(true)
  })

  it('fieldRules required condition no match: mandate=false', () => {
    const wrapper = createWrapper({
      modelValue: { type: 'X' },
      fields: [{ name: 'f', displayName: 'F', fieldDataType: 'string' }],
    })
    const rule = wrapper.vm.$.setupState.fieldRules({
      name: 'f',
      conditions: [{ action: 'required', fieldName: 'type', fieldValue: 'Y' }],
    })
    expect(rule.mandate).toBe(false)
  })

  it('fieldRules disable condition matches: disable=true', () => {
    const wrapper = createWrapper({
      modelValue: { type: 'X' },
      fields: [{ name: 'f', displayName: 'F', fieldDataType: 'string' }],
    })
    const rule = wrapper.vm.$.setupState.fieldRules({
      name: 'f',
      conditions: [{ action: 'disable', fieldName: 'type', fieldValue: 'X' }],
    })
    expect(rule.disable).toBe(true)
  })

  it('fieldRules disable condition no match: disable=false', () => {
    const wrapper = createWrapper({
      modelValue: { type: 'X' },
      fields: [{ name: 'f', displayName: 'F', fieldDataType: 'string' }],
    })
    const rule = wrapper.vm.$.setupState.fieldRules({
      name: 'f',
      conditions: [{ action: 'disable', fieldName: 'type', fieldValue: 'NO' }],
    })
    expect(rule.disable).toBe(false)
  })

  it('validationRules uses mandate from conditions when no requires', () => {
    const wrapper = createWrapper({
      modelValue: { type: 'X' },
      fields: [{ name: 'f' }],
    })
    const rules = wrapper.vm.$.setupState.validationRules({
      name: 'f',
      conditions: [{ action: 'required', fieldName: 'type', fieldValue: 'X' }],
    })
    expect(rules.required).toBe(true)
  })

  it('renders list field', () => {
    const wrapper = createWrapper({
      modelValue: { sel: 'a' },
      fields: [
        {
          name: 'sel',
          displayName: 'Sel',
          fieldDataType: 'list',
          possibleValues: ['a', 'b'],
        },
      ],
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders radio field', () => {
    const wrapper = createWrapper({
      modelValue: { r: 'x' },
      fields: [
        {
          name: 'r',
          displayName: 'Rad',
          fieldDataType: 'radio',
          optionList: ['x', 'y'],
        },
      ],
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders password field', () => {
    const wrapper = createWrapper({
      modelValue: { p: 'secret' },
      fields: [{ name: 'p', displayName: 'P', fieldDataType: 'password' }],
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders textarea field', () => {
    const wrapper = createWrapper({
      modelValue: { t: 'a' },
      fields: [{ name: 't', displayName: 'T', fieldDataType: 'textarea' }],
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('multiple conditions stack', () => {
    const wrapper = createWrapper({
      modelValue: { a: '1', b: '2' },
      fields: [{ name: 'f' }],
    })
    const rule = wrapper.vm.$.setupState.fieldRules({
      name: 'f',
      conditions: [
        { action: 'show', fieldName: 'a', fieldValue: '1' },
        { action: 'required', fieldName: 'b', fieldValue: '2' },
        { action: 'disable', fieldName: 'a', fieldValue: '1' },
      ],
    })
    expect(rule.show).toBe(true)
    expect(rule.mandate).toBe(true)
    expect(rule.disable).toBe(true)
  })
})
