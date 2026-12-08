import { vi, describe, it, expect } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('moment', () => {
  const m = vi.fn(() => ({
    subtract: vi.fn().mockReturnThis(),
    startOf: vi.fn().mockReturnThis(),
    unix: vi.fn(() => 1000),
  }))
  m.fn = {}
  return { default: m }
})

vi.mock('@components/multiple-form-item.vue', () => ({
  default: { name: 'MultipleFormItems', template: '<div />' },
}))

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'test-guid-123'),
}))

vi.mock('./outgoing-email-rule-item.vue', () => ({
  default: { name: 'OutgoingEmailRuleItem', template: '<div />' },
}))

import { shallowMount } from '@vue/test-utils'
import OutgoingEmailRulesInput from '../outgoing-email-rules-input.vue'

const defaultProps = {
  modelValue: [],
  qualificationOptions: [],
  moduleName: 'request',
  subModuleName: undefined,
}

const globalStubs = {
  MultipleFormItems: { name: 'MultipleFormItems', template: '<div />' },
  OutgoingEmailRuleItem: { name: 'OutgoingEmailRuleItem', template: '<div />' },
}

describe('OutgoingEmailRulesInput', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(OutgoingEmailRulesInput, {
      props: defaultProps,
      global: { stubs: globalStubs },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('outgoingMailRules getter returns modelValue', () => {
    const rules = [{ id: 1, enabled: true }]
    const wrapper = shallowMount(OutgoingEmailRulesInput, {
      props: { ...defaultProps, modelValue: rules },
      global: { stubs: globalStubs },
    })
    expect(wrapper.vm.outgoingMailRules).toEqual(rules)
  })

  it('outgoingMailRules getter returns empty array when modelValue is null', () => {
    const wrapper = shallowMount(OutgoingEmailRulesInput, {
      props: { ...defaultProps, modelValue: null },
      global: { stubs: globalStubs },
    })
    expect(wrapper.vm.outgoingMailRules).toEqual([])
  })

  it('outgoingMailRules setter emits update:modelValue', () => {
    const wrapper = shallowMount(OutgoingEmailRulesInput, {
      props: defaultProps,
      global: { stubs: globalStubs },
    })
    const newRules = [{ id: 2, enabled: false }]
    wrapper.vm.outgoingMailRules = newRules
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual(newRules)
  })
})
