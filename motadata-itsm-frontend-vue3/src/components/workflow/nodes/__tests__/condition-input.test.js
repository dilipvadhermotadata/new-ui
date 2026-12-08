import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'

vi.mock('@constants', () => ({
  default: {
    ASSET: 'asset',
    CMDB: 'cmdb',
    TASK: 'task',
    APPROVER: 'approver',
    CHANGE: 'change',
    PROJECT: 'project',
  },
}))
vi.mock('@/constants', () => ({
  default: {
    ASSET: 'asset',
    CMDB: 'cmdb',
    TASK: 'task',
    APPROVER: 'approver',
    CHANGE: 'change',
    PROJECT: 'project',
  },
}))

vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'test-guid') }))

vi.mock('@utils/value', () => ({
  convertValueForDescription: vi.fn((type, val) => String(val || '')),
}))

vi.mock('@data/operator', () => ({
  unaryOperators: ['is_empty', 'is_not_empty', 'is_blank', 'is_not_blank'],
  durationOperators: [
    'before',
    'after',
    'within_next',
    'within_last',
    'between_next',
    'between_last',
  ],
  betweenOperators: ['between', 'between_next', 'between_last'],
  onlyDaysdurationOperators: ['exactly_next', 'exactly_last'],
  fieldValueOperators: ['same_as', 'not_same_as'],
  availableOperators: { contains: 'contains' },
}))

vi.mock('../if_else/asset-qualification-dropdown.vue', () => ({
  default: { name: 'AssetQualificationDropdown', template: '<div />' },
}))
vi.mock('../reference-field-selector.vue', () => ({
  default: { name: 'ReferenceFieldSelector', template: '<div />' },
}))
vi.mock('../selector-combo.vue', () => ({
  default: { name: 'SelectorCombo', template: '<div />' },
}))
vi.mock('../helpers/description-format', () => ({
  formatReferenceForDescription: vi.fn((r) => String(r || '')),
  convertExpressionToDisplay: vi.fn((e) => String(e || '')),
}))

import ConditionInput from '../if_else/condition-input.vue'

const sinceStatusOpenQualification = {
  value: 'status_open_since',
  label: 'Since Status is Open',
  inputType: 'duration',
  max: 525600,
  operators: [{ key: 'less_than' }, { key: 'greater_than' }],
  options: [],
}

const statusDropdownQualification = {
  value: 'status',
  label: 'Status',
  inputType: 'dropdown',
  operators: [{ key: 'equal' }, { key: 'not_equal' }, { key: 'in' }],
  options: [{ key: 'open', text: 'Open' }],
}

const createdOnDateQualification = {
  value: 'created_on',
  label: 'Created On',
  inputType: 'date',
  operators: [{ key: 'within_last' }, { key: 'between_next' }, { key: 'before' }],
  options: [],
}

const priorityNumberQualification = {
  value: 'priority',
  label: 'Priority',
  inputType: 'number',
  min: 1,
  max: 5,
  operators: [{ key: 'less_than' }, { key: 'greater_than' }],
  options: [],
}

const emailQualification = {
  value: 'subject',
  label: 'Email',
  inputType: 'email',
  operators: [{ key: 'equal' }],
  options: [],
}

const ipRangeQualification = {
  value: 'ip',
  label: 'IP',
  inputType: 'ip_range',
  operators: [{ key: 'equal' }],
  options: [],
}

const customFieldDropdownQualification = {
  value: 'custom1',
  label: 'Custom',
  inputType: 'dropdown',
  customFieldType: 'dropdown',
  operandType: 'customField',
  operators: [{ key: 'equal' }],
  options: [],
}

const qualificationOptions = [
  sinceStatusOpenQualification,
  statusDropdownQualification,
  createdOnDateQualification,
  priorityNumberQualification,
  emailQualification,
  ipRangeQualification,
  customFieldDropdownQualification,
]

const defaultProps = {
  useDescription: false,
  showLabels: false,
  conditionSize: 4,
  operatorSize: 3,
  valueSize: 5,
}

const mountComp = (modelValue, overrides = {}) =>
  mount(ConditionInput, {
    props: {
      modelValue,
      qualificationOptions,
      ...defaultProps,
      ...overrides,
    },
    global: { provide: { canvasContext: {} } },
  })

const stateOf = (wrapper) => wrapper.vm.$.setupState

describe('ConditionInput — rendering & initialization', () => {
  it('renders without errors', () => {
    const wrapper = mountComp({ qualification: 'status', operator: 'equal', value: 'open' })
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes internalFormData from modelValue', () => {
    const wrapper = mountComp({ qualification: 'status', operator: 'equal', value: 'open' })
    const state = stateOf(wrapper)
    expect(state.formData.qualification).toBe('status')
    expect(state.formData.operator).toBe('equal')
    expect(state.formData.value).toBe('open')
  })

  it('infers valueOriginType=reference when value contains $.ReferenceValueRest.', () => {
    const wrapper = mountComp({
      qualification: 'status',
      operator: 'equal',
      value: '$.ReferenceValueRest.node1.id',
    })
    const state = stateOf(wrapper)
    expect(state.formData.valueOriginType).toBe('reference')
  })

  it('infers valueOriginType=expression when value is an expression object', () => {
    const wrapper = mountComp({
      qualification: 'status',
      operator: 'equal',
      value: { expression: '1 + 1' },
    })
    const state = stateOf(wrapper)
    expect(state.formData.valueOriginType).toBe('expression')
  })
})

describe('ConditionInput — selectedQualification computed', () => {
  it('returns the qualification matching internalFormData.qualification', () => {
    const wrapper = mountComp({ qualification: 'status', operator: 'equal' })
    const state = stateOf(wrapper)
    expect(state.selectedQualification.label).toBe('Status')
  })

  it('returns empty object when qualification key is unknown', () => {
    const wrapper = mountComp({ qualification: 'nonexistent', operator: undefined })
    const state = stateOf(wrapper)
    expect(state.selectedQualification).toEqual({})
  })
})

describe('ConditionInput — inputType computed', () => {
  it('returns "duration" when operator is a duration operator', () => {
    const wrapper = mountComp({ qualification: 'created_on', operator: 'within_last', value: 0 })
    const state = stateOf(wrapper)
    expect(state.inputType).toBe('duration')
  })

  it('returns qualification.inputType when operator is non-duration', () => {
    const wrapper = mountComp({ qualification: 'status', operator: 'equal' })
    const state = stateOf(wrapper)
    expect(state.inputType).toBe('dropdown')
  })

  it('returns "text" when operator is contains', () => {
    const wrapper = mountComp({ qualification: 'status', operator: 'contains' })
    const state = stateOf(wrapper)
    expect(state.inputType).toBe('text')
  })
})

describe('ConditionInput — isMultipleValue computed', () => {
  it('returns true for in / not_in / members-style operators', () => {
    const wrapper = mountComp({ qualification: 'status', operator: 'in' })
    const state = stateOf(wrapper)
    expect(state.isMultipleValue).toBe(true)
  })

  it('returns false for scalar operators', () => {
    const wrapper = mountComp({ qualification: 'status', operator: 'equal' })
    const state = stateOf(wrapper)
    expect(state.isMultipleValue).toBe(false)
  })
})

describe('ConditionInput — valueRules (regression + branches)', () => {
  // Bug repro: since-based duration qualification + less_than + value
  it('emits max_timestamp as an Array for duration qualification with .max', () => {
    const wrapper = mountComp({
      qualification: 'status_open_since',
      operator: 'less_than',
      value: 18000000,
    })
    const rule = stateOf(wrapper).valueRules.max_timestamp
    expect(Array.isArray(rule)).toBe(true)
    expect(rule.length).toBe(2)
  })

  it('max_timestamp params are iterable (VeeValidate array destructuring safe)', () => {
    const wrapper = mountComp({
      qualification: 'status_open_since',
      operator: 'less_than',
      value: 18000000,
    })
    const params = stateOf(wrapper).valueRules.max_timestamp
    expect(() => {
      const [a, b] = params
      void a
      void b
    }).not.toThrow()
  })

  it('emits max_timestamp as Array on date+toValue branch (between range)', () => {
    const wrapper = mountComp({
      qualification: 'created_on',
      operator: 'within_last',
      value: 18000000,
      toValue: 36000000,
    })
    const rule = stateOf(wrapper).valueRules.max_timestamp
    expect(Array.isArray(rule)).toBe(true)
    expect(rule.length).toBe(2)
  })

  it('does not add max_timestamp when qualification has no .max', () => {
    const noMaxQual = {
      value: 'q1',
      label: 'Q1',
      inputType: 'duration',
      operators: [{ key: 'less_than' }],
      options: [],
    }
    const wrapper = mount(ConditionInput, {
      props: {
        modelValue: { qualification: 'q1', operator: 'less_than', value: 18000000 },
        qualificationOptions: [noMaxQual],
        ...defaultProps,
      },
      global: { provide: { canvasContext: {} } },
    })
    expect(stateOf(wrapper).valueRules.max_timestamp).toBeUndefined()
  })

  it('valueRules.required is true by default', () => {
    const wrapper = mountComp({ qualification: 'status', operator: 'equal' })
    expect(stateOf(wrapper).valueRules.required).toBe(true)
  })

  it('adds rules.email for email qualification', () => {
    const wrapper = mountComp({ qualification: 'subject', operator: 'equal', value: 'a@b.com' })
    expect(stateOf(wrapper).valueRules.email).toBe(true)
  })

  it('adds rules.ip for ip_range qualification', () => {
    const wrapper = mountComp({ qualification: 'ip', operator: 'equal', value: '1.1.1.1' })
    expect(stateOf(wrapper).valueRules.ip).toBe(true)
  })

  it('adds rules.nonzero for date qualification', () => {
    const wrapper = mountComp({ qualification: 'created_on', operator: 'before', value: 1000 })
    expect(stateOf(wrapper).valueRules.nonzero).toBe(true)
  })

  it('adds min_value and max_value for number qualification', () => {
    const wrapper = mountComp({ qualification: 'priority', operator: 'less_than', value: 2 })
    const rules = stateOf(wrapper).valueRules
    expect(rules.max_value).toBe(5)
    expect(rules.nonzero).toBe(false)
  })

  it('swaps required → required_list_with_none for custom dropdown field', () => {
    const wrapper = mountComp({ qualification: 'custom1', operator: 'equal', value: 'x' })
    const rules = stateOf(wrapper).valueRules
    expect(rules.required).toBe(false)
    expect(rules.required_list_with_none).toBe(true)
  })

  it('skips rules when valueOriginType is expression', () => {
    const wrapper = mountComp({
      qualification: 'status_open_since',
      operator: 'less_than',
      value: { expression: '1+1' },
    })
    const rules = stateOf(wrapper).valueRules
    expect(rules.required).toBe(true)
    expect(rules.max_timestamp).toBeUndefined()
  })

  it('skips rules for request.id / problem.id / change.id / release.id references', () => {
    const refQual = {
      value: 'request.id',
      label: 'Request',
      inputType: 'requestId',
      operators: [{ key: 'equal' }],
      options: [],
    }
    const wrapper = mount(ConditionInput, {
      props: {
        modelValue: { qualification: 'request.id', operator: 'equal', value: 1 },
        qualificationOptions: [refQual],
        ...defaultProps,
      },
      global: { provide: { canvasContext: {} } },
    })
    const rules = stateOf(wrapper).valueRules
    expect(rules.required).toBe(true)
    expect(rules.email).toBeUndefined()
  })
})

describe('ConditionInput — toValueRules (branches)', () => {
  it('emits min_timestamp as Array on date+duration-operator toValue branch', () => {
    // Regression: condition-input.vue:700 must pass rules.min_timestamp as
    // [minutes, description] — same shape as the max_timestamp paths.
    // Previously it was an object { value, minLimit, minLimitText } which
    // broke vee-validate's min_timestamp rule.
    const wrapper = mountComp({
      qualification: 'created_on',
      operator: 'within_last',
      value: 60000,
      toValue: 120000,
    })
    const rules = stateOf(wrapper).toValueRules
    expect(Array.isArray(rules.min_timestamp)).toBe(true)
    expect(rules.min_timestamp).toHaveLength(2)
    expect(typeof rules.min_timestamp[0]).toBe('number')
    expect(rules.nonzero).toBe(true)
  })

  it('adds nonzero on duration qualification toValueRules', () => {
    const wrapper = mountComp({
      qualification: 'status_open_since',
      operator: 'less_than',
      value: 18000000,
      toValue: 36000000,
    })
    expect(stateOf(wrapper).toValueRules.nonzero).toBe(true)
  })

  it('adds rules.ip on ip_range toValueRules', () => {
    const wrapper = mountComp({
      qualification: 'ip',
      operator: 'equal',
      value: '1.1.1.1',
      toValue: '2.2.2.2',
    })
    expect(stateOf(wrapper).toValueRules.ip).toBe(true)
  })
})

describe('ConditionInput — getAllowedUnits computed', () => {
  it('returns all four units for exactly_next operator', () => {
    const qual = {
      value: 'q',
      label: 'Q',
      inputType: 'date',
      operators: [{ key: 'exactly_next' }],
      options: [],
    }
    const wrapper = mount(ConditionInput, {
      props: {
        modelValue: { qualification: 'q', operator: 'exactly_next', value: 1 },
        qualificationOptions: [qual],
        ...defaultProps,
      },
      global: { provide: { canvasContext: {} } },
    })
    expect(stateOf(wrapper).getAllowedUnits).toEqual(['days', 'hours', 'minutes', 'months'])
  })

  it('returns days+hours+minutes+months for within_last operator', () => {
    const wrapper = mountComp({ qualification: 'created_on', operator: 'within_last', value: 0 })
    expect(stateOf(wrapper).getAllowedUnits).toEqual(['days', 'hours', 'minutes', 'months'])
  })

  it('returns all four units for other operators', () => {
    const wrapper = mountComp({
      qualification: 'status_open_since',
      operator: 'less_than',
      value: 0,
    })
    expect(stateOf(wrapper).getAllowedUnits).toEqual(['days', 'hours', 'minutes', 'months'])
  })
})

describe('ConditionInput — clearValue method', () => {
  it('resets operator and value then emits update:modelValue', async () => {
    const wrapper = mountComp({ qualification: 'status', operator: 'equal', value: 'open' })
    stateOf(wrapper).clearValue()
    await nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const last = emitted[emitted.length - 1][0]
    expect(last.operator).toBeUndefined()
    expect(last.value).toBeUndefined()
  })
})

describe('ConditionInput — handleDescriptionValueChange', () => {
  it('updates internal descriptionValue ref', () => {
    const wrapper = mountComp({
      qualification: 'status_open_since',
      operator: 'less_than',
      value: 18000000,
    })
    const state = stateOf(wrapper)
    state.handleDescriptionValueChange('5 Hours')
    expect(state.descriptionValue).toBe('5 Hours')
  })
})

describe('ConditionInput — qualification change watcher', () => {
  it('resets operator + value when qualification changes', async () => {
    const wrapper = mountComp({ qualification: 'status', operator: 'equal', value: 'open' })
    const state = stateOf(wrapper)
    state.internalFormData.qualification = 'priority'
    await nextTick()
    await nextTick()
    expect(state.internalFormData.operator).toBe('less_than')
  })
})

describe('ConditionInput — fromValueAttrs computed', () => {
  it('includes qualification label', () => {
    const wrapper = mountComp({ qualification: 'status', operator: 'equal', value: 'open' })
    expect(stateOf(wrapper).fromValueAttrs.label).toBe('Status')
  })

  it('adds max-date when date qualification has toValue', () => {
    const wrapper = mountComp({
      qualification: 'created_on',
      operator: 'before',
      value: 1000,
      toValue: 2000,
    })
    expect(stateOf(wrapper).fromValueAttrs['max-date']).toBe(2000)
  })
})

describe('ConditionInput — range toValue', () => {
  // Regression: the "to" box was bound with v-model="formData.toValue", which mutates the
  // local reactive without emitting — the parent never got the end of the range, so it was
  // lost on remount (reopening the node).
  it('emits update:modelValue carrying toValue when the end of the range is set', async () => {
    const wrapper = mountComp({
      qualification: 'ip',
      operator: 'between',
      value: '172.16.11.120',
    })
    stateOf(wrapper).formDataToValue = '172.16.11.130'
    await nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[emitted.length - 1][0].toValue).toBe('172.16.11.130')
    expect(emitted[emitted.length - 1][0].value).toBe('172.16.11.120')
  })
})
