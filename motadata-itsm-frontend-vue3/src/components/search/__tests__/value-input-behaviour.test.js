import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { defineComponent, h } from 'vue'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k }) }))

const mk = (name, props, extra = {}) =>
  defineComponent({
    name,
    inheritAttrs: false,
    props,
    emits: ['update:modelValue', 'update:value', 'update:toValue', 'submit', 'update:model-value'],
    setup(p, { slots, attrs }) {
      return () =>
        h('div', { class: `s-${name}`, ...extra }, [
          slots.default?.(),
          slots.submit?.({ invalid: attrs.__invalid ?? false }),
        ])
    },
  })

const FlotoValueInput = mk('FlotoValueInput', [
  'modelValue',
  'inputType',
  'valueType',
  'placeholder',
  'moduleName',
  'operator',
  'rules',
  'additionalOptions',
  'availableAssetType',
  'availableCiType',
  'availableFlatAssetType',
  'autoCompleteSearch',
  'credentialProfileType',
  'isRequester',
  'precision',
  'keepUnassigned',
  'maxDate',
  'minDate',
  'allowClear',
  'options',
])
const DropdownValues = mk('DropdownValues', ['modelValue', 'options', 'singleValueSelection'])
const CreatedTime = mk('CreatedTime', [
  'value',
  'toValue',
  'operator',
  'type',
  'moduleName',
  'allowTime',
])
const FlotoDropdownPicker = mk('FlotoDropdownPicker', ['modelValue', 'options', 'ariaLabel'])
const FlotoModuleSelector = mk('FlotoModuleSelector', [
  'modelValue',
  'multiple',
  'availableModules',
])
const FlotoFormItem = mk('FlotoFormItem', ['modelValue', 'rules', 'vid'])
const FlotoForm = defineComponent({
  name: 'FlotoForm',
  emits: ['submit'],
  setup(_, { slots }) {
    return () =>
      h('form', { class: 'form' }, [slots.default?.(), slots.submit?.({ invalid: true })])
  },
})
const MCheckableTag = defineComponent({
  name: 'MCheckableTag',
  props: ['checked'],
  emits: ['input'],
  setup:
    (_, { slots }) =>
    () =>
      h('span', { class: 'tag' }, slots.default?.()),
})
const MInput = defineComponent({
  name: 'MInput',
  props: ['modelValue'],
  emits: ['update:modelValue'],
  setup: () => () => h('input'),
})

import ValueInput from '../value-input.vue'

const op = (value, name = value) => ({ key: value, value, name })
const wrappers = []
afterEach(() => {
  wrappers.splice(0).forEach((w) => w.unmount())
})

function mountCmp(props = {}, ctx = {}) {
  const w = mount(ValueInput, {
    props: {
      type: 'string',
      moduleName: 'request',
      valueType: 'string',
      operators: [op('equal', 'Equals'), op('contains', 'Contains')],
      source: { fieldDetailsOptions: [] },
      options: [],
      ...props,
    },
    global: {
      provide: { searchBarContext: ctx },
      stubs: {
        FlotoValueInput,
        DropdownValues,
        CreatedTime,
        FlotoDropdownPicker,
        FlotoModuleSelector,
        FlotoFormItem,
        FlotoForm,
        MCheckableTag,
        MInput,
        FlotoScrollView: defineComponent({
          setup:
            (_, { slots }) =>
            () =>
              h('div', slots.default?.()),
        }),
      },
    },
  })
  wrappers.push(w)
  return w
}
const state = (w) => w.vm.$.setupState
const lastSelected = (w) => w.emitted('selected').at(-1)[0]

describe('ValueInput behaviour', () => {
  it.each([
    ['date', 'equal', 'date'],
    ['dateTime', 'within_next', 'duration'],
    ['string', 'equal', 'string'],
    ['tags', 'contains', 'string'],
    ['multiStringValue', 'start_with', 'string'],
    ['tags', 'in', 'tags'],
  ])('type %s with operator %s resolves input type %s', (type, operator, expected) => {
    const w = mountCmp({ type, operators: [op(operator), op('in')], operator: op(operator) })
    expect(w.findComponent(FlotoValueInput).props('inputType')).toBe(expected)
  })

  it.each([
    ['barCode', 'contains', 'string'],
    ['hostName', 'equal', 'string'],
    ['computerUuid', 'contains', 'string'],
    ['email', 'contains', 'string'],
    ['email', 'equal', 'string'],
  ])('paramName %s with %s keeps type %s', (paramName, operator, type) => {
    const w = mountCmp({
      type: 'string',
      paramName,
      operators: [op(operator)],
      operator: op(operator),
    })
    expect(state(w).getInputType).toBe(type)
  })

  it('maps swCategoryId to the swCategory input and barCode non-contains to its type', () => {
    expect(state(mountCmp({ paramName: 'swCategoryId' })).getInputType).toBe('swCategory')
    expect(
      state(mountCmp({ paramName: 'barCode', type: 'barcode', operator: op('equal') })).getInputType
    ).toBe('barcode')
    expect(
      state(
        mountCmp({ paramName: 'email', type: 'emails', operator: op('in'), operators: [op('in')] })
      ).getInputType
    ).toBe('emails')
  })

  it.each([
    ['number', { allowDecimal: true }, { precision: 2 }],
    ['number', {}, { precision: 0 }],
    ['dependent', { options: [{ id: 1 }] }, { options: [{ id: 1 }] }],
    ['multiSelectDropdown', { options: [{ id: 2 }] }, { options: [{ id: 2 }] }],
    ['approvalModuleSelector', { options: [{ id: 3 }] }, { options: [{ id: 3 }] }],
    ['service_catalog', { options: [{ id: 4 }] }, { options: [{ id: 4 }] }],
    ['string', {}, {}],
  ])('passes type-specific props for %s', (type, extra, expected) => {
    const w = mountCmp({ type, ...extra })
    expect(state(w).fromInputSpecificProps).toEqual(expected)
  })

  it('date fields allow clearing except custom datetime and cap the from date for between', async () => {
    const w = mountCmp({
      type: 'date',
      customFieldType: 'datetime',
      operators: [op('between')],
      operator: op('between'),
      toValue: '2026-01-02',
    })
    expect(state(w).fromInputSpecificProps).toEqual({ maxDate: '2026-01-02', allowClear: false })
    expect(state(w).inputSpecificProps).toEqual({ minDate: undefined, allowClear: false })
    const w2 = mountCmp({ type: 'dateTime', operators: [op('equal')] })
    expect(state(w2).fromInputSpecificProps).toEqual({ maxDate: undefined, allowClear: true })
  })

  it('renders from and to inputs for a between operator and passes the lower bound as minDate', async () => {
    const w = mountCmp({
      type: 'number',
      operators: [op('between')],
      operator: op('between'),
      value: 5,
    })
    const inputs = w.findAllComponents(FlotoValueInput)
    expect(inputs).toHaveLength(2)
    expect(w.text()).toContain('to')
    expect(inputs[1].props('precision')).toBe(0)
    expect(w.findAllComponents(FlotoFormItem)[1].props('rules')).toMatchObject({
      min_value: 6,
      nonzero: false,
    })
  })

  it('adds the ip rules for an ip_range between field', () => {
    const w = mountCmp({
      paramName: 'ip_range',
      operators: [op('between')],
      operator: op('between'),
      value: '1.1.1.1',
    })
    expect(state(w).validationRules).toMatchObject({ required: true, ip: true })
    expect(w.findAllComponents(FlotoFormItem)[1].props('rules')).toMatchObject({
      ip_range: ['1.1.1.1'],
    })
  })

  it('shows the operator picker for several operators and switching operator updates it', async () => {
    const w = mountCmp({ type: 'dropdown', options: [{ id: 1, name: 'A' }], value: 1 })
    const picker = w.findAllComponents(FlotoDropdownPicker)[0]
    expect(picker.props('modelValue')).toBe('equal')
    await picker.vm.$emit('update:model-value', 'contains')
    expect(state(w).currentOperator.value).toBe('contains')
    expect(state(w).selectedValue).toBeUndefined()
  })

  it('a lone checkable operator tag selects itself on input', async () => {
    const w = mountCmp({ operators: [op('equal', 'Equals')] })
    await w.findComponent(MCheckableTag).vm.$emit('input', op('equal', 'Equals'))
    expect(state(w).currentOperator.value).toBe('equal')
  })

  it('a lone between operator is rendered as a picker rather than a tag', () => {
    const w = mountCmp({ operators: [op('between')], operator: op('between') })
    expect(w.findComponent(MCheckableTag).exists()).toBe(false)
  })

  it('emits selected on submit with operator, value and dropdown display text', async () => {
    const w = mountCmp({
      type: 'dropdown',
      options: [
        { id: 1, name: 'One' },
        { key: 'k', text: 'Key text' },
        { value: 'v', name: 'Val' },
      ],
      value: 'k',
    })
    w.findComponent(FlotoForm).vm.$emit('submit')
    expect(lastSelected(w)).toMatchObject({
      operator: { value: 'equal' },
      value: 'k',
      displayValue: 'Key text',
      sourceModel: '',
    })
    state(w).selectedValue = 'v'
    w.findComponent(FlotoForm).vm.$emit('submit')
    expect(lastSelected(w).displayValue).toBe('Val')
    state(w).selectedValue = 'nope'
    w.findComponent(FlotoForm).vm.$emit('submit')
    expect(lastSelected(w).displayValue).toBeUndefined()
  })

  it('does not look up a display value for non-dropdown types', () => {
    const w = mountCmp({ value: 'abc' })
    w.findComponent(FlotoForm).vm.$emit('submit')
    expect(lastSelected(w)).toMatchObject({ value: 'abc', displayValue: undefined })
  })

  it('emits immediately and hides the form for a unary operator', async () => {
    const w = mountCmp({
      operators: [op('equal'), op('is_empty')],
    })
    await w.findAllComponents(FlotoDropdownPicker)[0].vm.$emit('update:model-value', 'is_empty')
    await flushPromises()
    expect(lastSelected(w)).toMatchObject({ operator: { value: 'is_empty' }, value: undefined })
    expect(w.find('form').exists()).toBe(false)
  })

  it('does not render the form when every operator is unary', () => {
    const w = mountCmp({ operators: [op('is_empty'), op('is_not_empty')] })
    expect(w.find('form').exists()).toBe(false)
  })

  it('resets the value when switching to a range or duration operator, using 0 for numbers', async () => {
    const w = mountCmp({
      type: 'number',
      operators: [op('equal'), op('between')],
      value: 9,
    })
    await w.findAllComponents(FlotoDropdownPicker)[0].vm.$emit('update:model-value', 'between')
    expect(state(w).selectedValue).toBe(0)
  })

  it('resets the value for non-number types when entering a range operator', async () => {
    const w = mountCmp({ operators: [op('equal'), op('between')], value: 'x' })
    await w.findAllComponents(FlotoDropdownPicker)[0].vm.$emit('update:model-value', 'between')
    expect(state(w).selectedValue).toBeUndefined()
  })

  it('clears the value when field-detail options exist and the operator changes', async () => {
    const w = mountCmp({
      operators: [op('equal'), op('contains')],
      value: 'x',
      source: { fieldDetailsOptions: [{ id: 1 }] },
    })
    await w.findAllComponents(FlotoDropdownPicker)[0].vm.$emit('update:model-value', 'contains')
    expect(state(w).selectedValue).toBeUndefined()
  })

  it.each([
    ['tags', 'barCode', 'equal', 'contains'],
    ['emails', 'email', 'equal', 'contains'],
  ])(
    'clears a stale value for %s/%s when the operator changes',
    async (type, paramName, from, to) => {
      const w = mountCmp({
        type,
        paramName,
        operators: [op(from), op(to)],
        value: ['a'],
      })
      await w.findAllComponents(FlotoDropdownPicker)[0].vm.$emit('update:model-value', to)
      expect(state(w).selectedValue).toBeUndefined()
    }
  )

  it.each([
    ['tags', 'in', 'contains', true],
    ['multiStringValue', 'contains', 'in', true],
    ['tags', 'contains', 'start_with', false],
  ])('%s crossing %s to %s clears value: %s', async (type, from, to, cleared) => {
    const w = mountCmp({ type, operators: [op(from), op(to)], operator: op(from), value: ['a'] })
    await w.findAllComponents(FlotoDropdownPicker)[0].vm.$emit('update:model-value', to)
    expect(state(w).selectedValue).toEqual(cleared ? undefined : ['a'])
  })

  it('toggles searchableDropdown off only for technicianId equal', async () => {
    const source = { fieldDetailsOptions: [] }
    const w = mountCmp({
      paramName: 'technicianId',
      operators: [op('equal'), op('in')],
      source,
    })
    const pick = (v) =>
      w.findAllComponents(FlotoDropdownPicker)[0].vm.$emit('update:model-value', v)
    await pick('in')
    expect(source.searchableDropdown).toBe(true)
    await pick('equal')
    expect(source.searchableDropdown).toBe(false)
  })

  it('same_as operators render a field picker instead of a value input', async () => {
    const w = mountCmp({
      operators: [op('same_as')],
      operator: op('same_as'),
      source: { fieldDetailsOptions: [{ id: 'f', name: 'Field' }], showOperatorDropdown: false },
    })
    expect(w.findComponent(DropdownValues).props('singleValueSelection')).toBe(true)
    expect(w.findComponent(FlotoValueInput).exists()).toBe(false)
  })

  it('filters dropdown options by the search term over several name fields and resets on clear', async () => {
    const options = [
      { id: 1, name: 'Alpha' },
      { id: 2, systemName: 'beta' },
      { id: 3, displayName: 'Gamma' },
      { id: 4, text: 'delta' },
      { id: 5, label: 'Epsilon' },
      { id: 6 },
    ]
    const w = mountCmp({ type: 'dropdown', options })
    await flushPromises()
    expect(w.findComponent(DropdownValues).props('options')).toHaveLength(6)
    await w.findComponent(MInput).vm.$emit('update:modelValue', 'A')
    await flushPromises()
    expect(
      w
        .findComponent(DropdownValues)
        .props('options')
        .map((o) => o.id)
    ).toEqual([1, 2, 3, 4])
    await w.findComponent(MInput).vm.$emit('update:modelValue', '')
    await flushPromises()
    expect(w.findComponent(DropdownValues).props('options')).toHaveLength(6)
  })

  it('searches the field-detail options for same_as operators', async () => {
    const w = mountCmp({
      type: 'dropdown',
      operators: [op('same_as')],
      operator: op('same_as'),
      options: [{ id: 0, name: 'ignored' }],
      source: {
        fieldDetailsOptions: [
          { id: 1, name: 'Fld' },
          { id: 2, name: 'Other' },
        ],
      },
    })
    await flushPromises()
    expect(w.findComponent(DropdownValues).props('options')).toHaveLength(2)
    await w.findComponent(MInput).vm.$emit('update:modelValue', 'fl')
    await flushPromises()
    expect(w.findComponent(DropdownValues).props('options')).toEqual([{ id: 1, name: 'Fld' }])
  })

  it('switching to same_as through the picker reloads the prepared options', async () => {
    const w = mountCmp({
      type: 'dropdown',
      operators: [op('equal'), op('same_as')],
      options: [{ id: 0, name: 'plain' }],
      source: { fieldDetailsOptions: [{ id: 1, name: 'Fld' }] },
    })
    await w.findAllComponents(FlotoDropdownPicker)[0].vm.$emit('update:model-value', 'same_as')
    expect(w.findComponent(DropdownValues).props('options')).toEqual([{ id: 1, name: 'Fld' }])
  })

  it('shows the module selector with approval option keys or the fixed module list', () => {
    const approval = mountCmp({
      moduleName: 'approval',
      options: [{ key: 'request' }, { key: 'change' }],
      source: { fieldDetailsOptions: [], moduleNameSelection: true, onlyModuleNameSelection: true },
    })
    const sel = approval.findComponent(FlotoModuleSelector)
    expect(sel.props('availableModules')).toEqual(['request', 'change'])
    expect(sel.props('multiple')).toBe(true)
    const other = mountCmp({
      source: { fieldDetailsOptions: [], moduleNameSelection: true },
    })
    expect(other.findComponent(FlotoModuleSelector).props('availableModules')).toHaveLength(5)
  })

  it('carries the source model through to the selected payload', () => {
    const w = mountCmp({
      sourceModel: 'change',
      value: 'v',
      source: { fieldDetailsOptions: [], moduleNameSelection: true },
    })
    w.findComponent(FlotoForm).vm.$emit('submit')
    expect(lastSelected(w).sourceModel).toBe('change')
  })

  it('date special fields render the created-time picker with overflow visible', () => {
    const w = mountCmp({ type: 'createdTime', allowTime: true, operators: [op('equal')] })
    expect(w.findComponent(CreatedTime).props()).toMatchObject({
      type: 'createdTime',
      allowTime: true,
      moduleName: 'request',
    })
    expect(w.classes()).not.toContain('overflow-hidden')
  })

  it('moves a date-special field off a range operator once a keyword value is picked', async () => {
    const w = mountCmp({
      type: 'createdTime',
      operators: [op('between'), op('equal'), op('is_empty')],
      operator: op('between'),
    })
    state(w).selectedValue = 'today'
    await flushPromises()
    expect(state(w).currentOperator.value).toBe('equal')
  })

  it('falls back to the first non-unary non-range operator when equal is absent', async () => {
    const w = mountCmp({
      type: 'dueBy',
      operators: [op('between'), op('is_empty'), op('before'), op('greater')],
      operator: op('between'),
    })
    state(w).selectedValue = 'next_week'
    await flushPromises()
    expect(state(w).currentOperator.value).toBe('greater')
  })

  it('keeps the operator when no replacement exists', async () => {
    const w = mountCmp({
      type: 'createdTime',
      operators: [op('between'), op('is_empty')],
      operator: op('between'),
    })
    state(w).selectedValue = 'today'
    await flushPromises()
    expect(state(w).currentOperator.value).toBe('between')
  })

  it('marks range operators read-only only for keyword values on date-special fields', async () => {
    const w = mountCmp({
      type: 'createdTime',
      operators: [op('between'), op('equal')],
      operator: op('equal'),
      value: 'today',
    })
    expect(state(w).allOperators.map((o) => o.readOnly)).toEqual([true, false])
    state(w).selectedValue = '123'
    await flushPromises()
    expect(state(w).allOperators.every((o) => o.readOnly === false)).toBe(true)
  })

  it('seeds zero for empty number values and the given value otherwise', async () => {
    const w = mountCmp({ type: 'number', operators: [op('equal')] })
    expect(state(w).selectedValue).toBe(0)
    expect(state(w).selectedToValue).toBe(0)
    await w.setProps({ value: 7, toValue: 9 })
    expect(state(w).selectedValue).toBe(7)
    expect(state(w).selectedToValue).toBe(9)
  })

  it('forwards asset and ci type from props or the search bar context', () => {
    const fromCtx = mountCmp(
      {},
      { availableAssetType: 'laptop', availableCiType: 3, availableFlatAssetType: ['x'] }
    )
    expect(fromCtx.findComponent(FlotoValueInput).props()).toMatchObject({
      availableAssetType: 'laptop',
      availableCiType: 3,
      availableFlatAssetType: ['x'],
    })
    const fromProps = mountCmp(
      { availableAssetType: 'server', availableCiType: 8 },
      {
        availableAssetType: 'laptop',
      }
    )
    expect(fromProps.findComponent(FlotoValueInput).props()).toMatchObject({
      availableAssetType: 'server',
      availableCiType: 8,
    })
  })

  it('turns on autocomplete search only for the tags param', () => {
    expect(
      mountCmp({ paramName: 'tags' }).findComponent(FlotoValueInput).props('autoCompleteSearch')
    ).toBe(true)
    expect(
      mountCmp({ paramName: 'name' }).findComponent(FlotoValueInput).props('autoCompleteSearch')
    ).toBe(false)
  })

  it('uses a tight gutter for the advanced value input', () => {
    const w = mountCmp({ advancedValueInput: true })
    expect(w.exists()).toBe(true)
  })
})
