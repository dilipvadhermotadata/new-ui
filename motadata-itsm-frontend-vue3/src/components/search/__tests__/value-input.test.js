import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('@data/operator', () => ({
  unaryOperators: ['is_empty', 'is_not_empty'],
  betweenOperators: ['between'],
  durationOperators: ['older_than', 'within'],
  fieldValueOperators: ['field_value'],
  stringMatchOperators: ['contains', 'start_with', 'end_with'],
}))

vi.mock('@constants', () => ({
  default: {
    APPROVAL: 'approval',
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    PROJECT: 'project',
  },
}))

vi.mock('../value-picker/dropdown-values.vue', () => ({
  default: { name: 'DropdownValues', template: '<div />' },
}))

vi.mock('../value-picker/created-time.vue', () => ({
  default: { name: 'CreatedTime', template: '<div />' },
}))

import ValueInput from '../value-input.vue'

const baseSource = {
  fieldDetailsOptions: [],
  searchableDropdown: true,
}

const mountComp = (props = {}) =>
  mount(ValueInput, {
    props: {
      type: 'string',
      moduleName: 'request',
      valueType: 'string',
      operators: [{ key: 'equal', value: 'equal', name: 'equals' }],
      source: { ...baseSource },
      options: [],
      ...props,
    },
    global: {
      provide: {
        searchBarContext: {
          availableAssetType: undefined,
          availableCiType: undefined,
          availableFlatAssetType: undefined,
        },
      },
      stubs: {
        FlotoForm: { template: '<form><slot /></form>' },
        FlotoFormItem: { template: '<div><slot /></div>' },
        FlotoDropdownPicker: { template: '<div />' },
        FlotoModuleSelector: { template: '<div />' },
        FlotoScrollView: { template: '<div><slot /></div>' },
        FlotoValueInput: {
          inheritAttrs: false,
          template:
            '<div class="fvi-stub" :data-auto-focus="String(\'auto-focus\' in $attrs || \'autoFocus\' in $attrs)" />',
        },
        MRow: { template: '<div><slot /></div>' },
        MCol: { template: '<div><slot /></div>' },
        MCheckableTag: { template: '<span><slot /></span>' },
        MInput: { template: '<input />' },
        MIcon: { template: '<i />' },
        MDivider: { template: '<hr />' },
        MButton: { template: '<button><slot /></button>' },
      },
    },
  })

describe('ValueInput', () => {
  it('renders without errors', () => {
    expect(mountComp().exists()).toBe(true)
  })

  it('renders the lone operator as a dropdown when the source asks for one', () => {
    // the tag branch prints the operator name inline; the dropdown stub renders nothing
    expect(mountComp().text()).toContain('equals')

    const asDropdown = mountComp({ source: { ...baseSource, showOperatorDropdown: true } })
    expect(asDropdown.text()).not.toContain('equals')
  })

  it('defaults currentOperator from operators when no operator prop', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    expect(state.currentOperator.value).toBe('equal')
  })

  it('isAllUnary when all operators are unary', () => {
    const w = mountComp({
      operators: [{ key: 'is_empty', value: 'is_empty', name: 'Is Empty' }],
    })
    const state = w.vm.$.setupState
    expect(state.isAllUnary).toBe(true)
  })

  it('isDateField returns true for date type', () => {
    const w = mountComp({ type: 'date' })
    const state = w.vm.$.setupState
    expect(state.isDateField).toBe(true)
  })

  it('isDateField returns true for createdTime type', () => {
    const w = mountComp({ type: 'createdTime' })
    const state = w.vm.$.setupState
    expect(state.isDateField).toBe(true)
  })

  it('isDropdown true for dropdown type', () => {
    const w = mountComp({ type: 'dropdown' })
    const state = w.vm.$.setupState
    expect(state.isDropdown).toBe(true)
  })

  it('isDropdown true for requester with equal operator', () => {
    const w = mountComp({
      type: 'requester',
      operators: [{ key: 'equal', value: 'equal', name: 'equals' }],
    })
    const state = w.vm.$.setupState
    expect(state.isDropdown).toBe(true)
  })

  it('validationRules has required for non-boolean', () => {
    const w = mountComp({ type: 'string' })
    const state = w.vm.$.setupState
    expect(state.validationRules).toMatchObject({ required: true })
  })

  it('validationRules excludes required for boolean', () => {
    const w = mountComp({ type: 'boolean' })
    const state = w.vm.$.setupState
    expect(state.validationRules.required).toBeUndefined()
  })

  it('validationRules adds nonzero for date type', () => {
    const w = mountComp({ type: 'date' })
    const state = w.vm.$.setupState
    expect(state.validationRules.nonzero).toBe(true)
  })

  it('dropdownValuesValidation has default required true', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    expect(state.dropdownValuesValidation.required).toBe(true)
  })

  it('dropdownValuesValidation handles dropdown customFieldType', () => {
    const w = mountComp({ customFieldType: 'dropdown' })
    const state = w.vm.$.setupState
    expect(state.dropdownValuesValidation.required).toBe(false)
    expect(state.dropdownValuesValidation.required_list_with_none).toBe(true)
  })

  it('valueInputValidationRules require for tags', () => {
    const w = mountComp({ type: 'tags' })
    const state = w.vm.$.setupState
    expect(state.valueInputValidationRules.required).toBe(true)
  })

  it('fromInputSpecificProps for used_by_users keeps unassigned', () => {
    const w = mountComp({ paramName: 'used_by_users' })
    const state = w.vm.$.setupState
    expect(state.fromInputSpecificProps.keepUnassigned).toBe(true)
  })

  it('fromInputSpecificProps for date type returns maxDate properties', () => {
    const w = mountComp({ type: 'date' })
    const state = w.vm.$.setupState
    expect(state.fromInputSpecificProps).toHaveProperty('allowClear')
  })

  it('fromInputSpecificProps for number type returns precision', () => {
    const w = mountComp({ type: 'number', allowDecimal: true })
    const state = w.vm.$.setupState
    expect(state.fromInputSpecificProps.precision).toBe(2)
  })

  it('getInputType returns duration for date+older_than', () => {
    const w = mountComp({
      type: 'date',
      operators: [{ key: 'older_than', value: 'older_than', name: 'Older' }],
    })
    const state = w.vm.$.setupState
    expect(state.getInputType).toBe('duration')
  })

  it('getInputType returns string for barCode contains', () => {
    const w = mountComp({
      type: 'tags',
      paramName: 'barCode',
      operators: [{ key: 'contains', value: 'contains', name: 'contains' }],
    })
    const state = w.vm.$.setupState
    expect(state.getInputType).toBe('string')
  })

  it('getInputType collapses tags to string for version field with contains', () => {
    const w = mountComp({
      type: 'tags',
      paramName: 'osVersion',
      operators: [{ key: 'contains', value: 'contains', name: 'contains' }],
    })
    const state = w.vm.$.setupState
    expect(state.getInputType).toBe('string')
  })

  it('getInputType collapses tags to string for version field with start_with', () => {
    const w = mountComp({
      type: 'tags',
      paramName: 'pollerVersion',
      operators: [{ key: 'start_with', value: 'start_with', name: 'starts with' }],
    })
    const state = w.vm.$.setupState
    expect(state.getInputType).toBe('string')
  })

  it('getInputType collapses tags to string for version field with end_with', () => {
    const w = mountComp({
      type: 'tags',
      paramName: 'version',
      operators: [{ key: 'end_with', value: 'end_with', name: 'ends with' }],
    })
    const state = w.vm.$.setupState
    expect(state.getInputType).toBe('string')
  })

  it('getInputType keeps tags for version field with in operator', () => {
    const w = mountComp({
      type: 'tags',
      paramName: 'osVersion',
      operators: [{ key: 'in', value: 'in', name: 'in' }],
    })
    const state = w.vm.$.setupState
    expect(state.getInputType).toBe('tags')
  })

  it('currentOperator watch clears value when crossing list/string-match boundary', async () => {
    const w = mountComp({
      type: 'tags',
      paramName: 'osVersion',
      operators: [
        { key: 'in', value: 'in', name: 'in' },
        { key: 'contains', value: 'contains', name: 'contains' },
      ],
    })
    const state = w.vm.$.setupState
    state.selectedValue = ['24.04']
    state.currentOperator = { value: 'contains', name: 'contains' }
    await new Promise((r) => setTimeout(r))
    expect(state.selectedValue).toBeUndefined()
  })

  it('keeps an operator when a preset value is picked on a date field without equal', async () => {
    const w = mountComp({
      type: 'createdTime',
      operator: { key: 'within', value: 'within', name: 'within last' },
      operators: [
        { key: 'greater_than', value: 'greater_than', name: 'gt' },
        { key: 'within', value: 'within', name: 'within last' },
      ],
    })
    const state = w.vm.$.setupState
    state.selectedValue = 'today'
    await new Promise((r) => setTimeout(r))
    expect(state.currentOperator).toBeTruthy()
    expect(state.currentOperator.value).toBe('greater_than')
  })

  it('keeps the current operator when no operator accepts a preset value', async () => {
    const w = mountComp({
      type: 'createdTime',
      operator: { key: 'within', value: 'within', name: 'within last' },
      operators: [
        { key: 'within', value: 'within', name: 'within last' },
        { key: 'older_than', value: 'older_than', name: 'older than' },
      ],
    })
    const state = w.vm.$.setupState
    state.selectedValue = 'today'
    await new Promise((r) => setTimeout(r))
    expect(state.currentOperator).toBeTruthy()
    expect(state.currentOperator.value).toBe('within')
  })

  it('getInputType returns swCategory for swCategoryId paramName', () => {
    const w = mountComp({ paramName: 'swCategoryId' })
    const state = w.vm.$.setupState
    expect(state.getInputType).toBe('swCategory')
  })

  it('allOperators returns props.operators for non-date fields', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    expect(state.allOperators).toEqual([{ key: 'equal', value: 'equal', name: 'equals' }])
  })

  it('isSearchAllowed returns true', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    expect(state.isSearchAllowed).toBe(true)
  })

  it('handleChange updates operator and preparedValueOptions', () => {
    const ops = [
      { key: 'equal', value: 'equal', name: 'eq' },
      { key: 'gt', value: 'gt', name: 'gt' },
    ]
    const w = mountComp({ operators: ops, options: [{ key: 1, text: 'A' }] })
    const state = w.vm.$.setupState
    state.handleChange('gt')
    expect(state.currentOperator.value).toBe('gt')
  })

  it('formSubmitted emits selected event', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    state.selectedValue = 'foo'
    state.formSubmitted()
    const e = w.emitted('selected')
    expect(e).toBeTruthy()
    expect(e[0][0].value).toBe('foo')
  })

  it('formSubmitted resolves displayValue for dropdown', () => {
    const w = mountComp({
      type: 'dropdown',
      options: [{ id: 'open', text: 'Open' }],
    })
    const state = w.vm.$.setupState
    state.selectedValue = 'open'
    state.formSubmitted()
    const e = w.emitted('selected')
    expect(e[0][0].displayValue).toBe('Open')
  })

  it('getPopupContainer returns document.body when no panel ancestor', () => {
    const w = mountComp()
    const state = w.vm.$.setupState
    expect(state.getPopupContainer()).toBe(document.body)
  })

  it('searchTerm watch filters options on input', async () => {
    const w = mountComp({ options: [{ name: 'apple' }, { name: 'banana' }] })
    const state = w.vm.$.setupState
    state.searchTerm = 'ap'
    await new Promise((r) => setTimeout(r))
    expect(state.preparedValueOptions.length).toBe(1)
  })

  it('value watcher sets selectedValue from props.value', async () => {
    const w = mountComp({ value: 'hello' })
    const state = w.vm.$.setupState
    expect(state.selectedValue).toBe('hello')
  })

  it('value watcher resets selectedValue to 0 for number with no value', () => {
    const w = mountComp({ type: 'number', value: undefined })
    const state = w.vm.$.setupState
    expect(state.selectedValue).toBe(0)
  })

  it('toValue watcher applies toValue', () => {
    const w = mountComp({ toValue: 'goodbye' })
    const state = w.vm.$.setupState
    expect(state.selectedToValue).toBe('goodbye')
  })

  it('currentOperator watch emits selected on unary operator switch', async () => {
    const w = mountComp({
      operators: [
        { key: 'equal', value: 'equal', name: 'eq' },
        { key: 'is_empty', value: 'is_empty', name: 'is_empty' },
      ],
    })
    const state = w.vm.$.setupState
    state.currentOperator = { value: 'is_empty', name: 'is_empty' }
    await new Promise((r) => setTimeout(r))
    expect(w.emitted('selected')).toBeTruthy()
  })

  it('inputSpecificProps returns precision for number', () => {
    const w = mountComp({ type: 'number', allowDecimal: false })
    const state = w.vm.$.setupState
    expect(state.inputSpecificProps.precision).toBe(0)
  })

  it('inputSpecificProps returns date config for date type', () => {
    const w = mountComp({ type: 'date' })
    const state = w.vm.$.setupState
    expect(state.inputSpecificProps).toHaveProperty('allowClear')
  })

  it('isDateSpecialField true for dueBy', () => {
    const w = mountComp({ type: 'dueBy' })
    const state = w.vm.$.setupState
    expect(state.isDateSpecialField).toBe(true)
  })

  it('isDateField false for plain string', () => {
    const w = mountComp({ type: 'string' })
    const state = w.vm.$.setupState
    expect(state.isDateField).toBe(false)
  })

  it('getDropdownValueOptions returns prepared options when search allowed', () => {
    const w = mountComp({ options: [{ name: 'foo' }] })
    const state = w.vm.$.setupState
    expect(Array.isArray(state.getDropdownValueOptions)).toBe(true)
  })
  it('only the first between input auto-focuses, not the "to" input', () => {
    const w = mountComp({
      operators: [{ key: 'between', value: 'between', name: 'between' }],
      operator: 'between',
    })
    const inputs = w.findAll('.fvi-stub')
    expect(inputs.length).toBe(2)
    expect(inputs[0].attributes('data-auto-focus')).toBe('true')
    expect(inputs[1].attributes('data-auto-focus')).toBe('false')
  })
})
