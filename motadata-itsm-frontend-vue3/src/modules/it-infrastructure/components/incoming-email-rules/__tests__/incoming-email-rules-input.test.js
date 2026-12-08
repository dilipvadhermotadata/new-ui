import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))

vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid-123'),
}))

vi.mock('@components/multiple-form-item.vue', () => ({
  default: {
    name: 'MultipleFormItems',
    template: '<div class="multiple-form-items-stub"></div>',
    props: ['modelValue', 'buttonSize', 'showIcon', 'sortable', 'defaultData', 'sortableProps', 'sortKey'],
    emits: ['update:modelValue'],
  },
}))

vi.mock('../incoming-email-rule-item.vue', () => ({
  default: {
    name: 'IncomingEmailRuleItem',
    template: '<div />',
    props: ['item', 'remove', 'moduleName', 'subModuleName', 'qualificationOptions', 'actionOptions'],
  },
}))

import IncomingEmailRulesInput from '../incoming-email-rules-input.vue'

const mountComponent = (props = {}) =>
  mount(IncomingEmailRulesInput, {
    props: {
      modelValue: [],
      qualificationOptions: [],
      actionOptions: [],
      moduleName: 'request',
      ...props,
    },
    global: {
      plugins: [createPinia()],
    },
  })

describe('IncomingEmailRulesInput', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('incomingEmailRules getter returns modelValue', () => {
    const rules = [{ id: 1, guid: 'abc', enabled: true }]
    const wrapper = mountComponent({ modelValue: rules })
    expect(wrapper.vm.incomingEmailRules).toEqual(rules)
  })

  it('incomingEmailRules getter returns empty array when modelValue is undefined', () => {
    const wrapper = mountComponent({ modelValue: undefined })
    expect(wrapper.vm.incomingEmailRules).toEqual([])
  })

  it('incomingEmailRules setter emits update:modelValue', () => {
    const wrapper = mountComponent()
    const newRules = [{ id: 2, guid: 'xyz', enabled: false }]
    wrapper.vm.incomingEmailRules = newRules
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([newRules])
  })

  it('passes qualificationOptions and actionOptions as props', () => {
    const qualificationOptions = [{ text: 'Status', value: 'status' }]
    const actionOptions = [{ text: 'Assign', value: 'assign' }]
    const wrapper = mountComponent({ qualificationOptions, actionOptions })
    expect(wrapper.props('qualificationOptions')).toEqual(qualificationOptions)
    expect(wrapper.props('actionOptions')).toEqual(actionOptions)
  })
})
