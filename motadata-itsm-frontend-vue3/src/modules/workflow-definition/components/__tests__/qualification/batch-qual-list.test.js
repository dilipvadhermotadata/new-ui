import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('lodash/findIndex', () => ({
  default: (arr, pred) =>
    arr.findIndex((item) => Object.keys(pred).every((k) => item[k] === pred[k])),
}))

vi.mock('lodash/cloneDeep', () => ({
  // real cloneDeep returns undefined/null as-is; JSON.stringify would throw
  default: (val) => (val === undefined || val === null ? val : JSON.parse(JSON.stringify(val))),
}))

let idCounter = 0
vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => `generated-${++idCounter}`),
}))

vi.mock('../../qualification/qualification-input.vue', () => ({
  default: {
    name: 'QualificationInput',
    template: '<div class="qualification-input" />',
    props: ['modelValue', 'disabled', 'showLabels', 'conditionSize', 'operatorSize', 'valueSize'],
  },
}))

import BatchQualificationList from '../../qualification/batch-qual-list.vue'

const makeGroup = (guid, operandGuids = ['op1']) => ({
  guid,
  operator: 'and',
  operands: operandGuids.map((g) => ({ guid: g })),
})

describe('BatchQualificationList', () => {
  const defaultProps = {
    modelValue: { groups: [makeGroup('g1', ['op1'])], operators: ['and'] },
    operators: ['and'],
  }

  const mountComponent = (props = {}) =>
    shallowMount(BatchQualificationList, { props: { ...defaultProps, ...props } })

  beforeEach(() => {
    vi.clearAllMocks()
    idCounter = 0
  })

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes groups from modelValue.groups when modelValue is object', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.groups).toHaveLength(1)
    expect(state.groups[0].guid).toBe('g1')
  })

  it('initializes groups from array modelValue', () => {
    const wrapper = mountComponent({
      modelValue: [makeGroup('g2', ['op2'])],
    })
    const state = wrapper.vm.$.setupState
    expect(state.groups[0].guid).toBe('g2')
  })

  it('collectQualifications returns groups, operators, qualType', () => {
    const wrapper = mountComponent()
    const result = wrapper.vm.collectQualifications()
    expect(result).toEqual({
      groups: expect.any(Array),
      operators: expect.any(Array),
      qualType: 'batchQual',
    })
  })

  it('exposes collectQualifications via defineExpose', () => {
    const wrapper = mountComponent()
    expect(typeof wrapper.vm.collectQualifications).toBe('function')
  })

  it('handleGroupOperatorChange sets all groupOperators to given value and emits', () => {
    const wrapper = mountComponent({
      modelValue: {
        groups: [makeGroup('g1', ['op1']), makeGroup('g2', ['op2'])],
        operators: ['and'],
      },
    })
    const state = wrapper.vm.$.setupState
    state.handleGroupOperatorChange('or')
    expect(state.groupOperators).toEqual(['or'])
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('handleRemoveQualification removes operand and emits', () => {
    const wrapper = mountComponent({
      modelValue: { groups: [makeGroup('g1', ['op1', 'op2'])], operators: [] },
    })
    const state = wrapper.vm.$.setupState
    state.handleRemoveQualification(0, 'op1')
    expect(state.groups[0].operands).toHaveLength(1)
    expect(state.groups[0].operands[0].guid).toBe('op2')
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('handleRemoveQualification removes group when last operand is removed', () => {
    const wrapper = mountComponent({
      modelValue: {
        groups: [makeGroup('g1', ['op1']), makeGroup('g2', ['op2'])],
        operators: ['and'],
      },
    })
    const state = wrapper.vm.$.setupState
    state.handleRemoveQualification(0, 'op1')
    expect(state.groups).toHaveLength(1)
    expect(state.groups[0].guid).toBe('g2')
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('handleAddConditionToGroup adds operand to group', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.handleAddConditionToGroup(0)
    expect(state.groups[0].operands).toHaveLength(2)
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('handleAddConditionGroup adds a new group', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.handleAddConditionGroup()
    expect(state.groups).toHaveLength(2)
    expect(state.groupOperators).toHaveLength(2)
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('handleAddConditionGroup on empty groups does not push operator', () => {
    const wrapper = mountComponent({
      modelValue: { groups: [], operators: [] },
    })
    const state = wrapper.vm.$.setupState
    state.handleAddConditionGroup()
    expect(state.groups).toHaveLength(1)
    expect(state.groupOperators).toHaveLength(0)
  })

  it('removeAllGroup clears all groups and operators and emits', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.removeAllGroup()
    expect(state.groups).toHaveLength(0)
    expect(state.groupOperators).toHaveLength(0)
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual({
      groups: [],
      operators: [],
      qualType: 'batchQual',
    })
  })

  it('handleChange updates operand at given index and emits', () => {
    const wrapper = mountComponent({
      modelValue: { groups: [makeGroup('g1', ['op1', 'op2'])], operators: [] },
    })
    const state = wrapper.vm.$.setupState
    state.handleChange(0, 'op1', { guid: 'op1', value: 'updated' })
    expect(state.groups[0].operands[0].value).toBe('updated')
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('handleChange is noop when change is falsy', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.handleChange(0, 'op1', null)
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()
  })
})

/**
 * Template wiring (the row/group handlers reached by user clicks) and the two
 * prop watchers that re-sync local state when the parent replaces the value.
 */
describe('BatchQualificationList interactions', () => {
  const stubs = {
    QualificationInput: {
      name: 'QualificationInput',
      props: {
        modelValue: { type: Object, default: () => ({}) },
        disabled: { type: Boolean, default: false },
        showLabels: { type: Boolean, default: false },
        conditionSize: { type: Number, default: 3 },
        operatorSize: { type: Number, default: 3 },
        valueSize: { type: Number, default: 6 },
      },
      emits: ['update:modelValue', 'remove'],
      template: '<div class="qi" />',
    },
    MRadioGroup: {
      name: 'MRadioGroup',
      props: {
        modelValue: { type: null, default: undefined },
        options: { type: Array, default: () => [] },
        disabled: { type: Boolean, default: false },
        asButton: { type: Boolean, default: false },
      },
      emits: ['update:modelValue'],
      template: '<div class="rg" />',
    },
    MButton: {
      name: 'MButton',
      props: {
        disabled: { type: Boolean, default: false },
        variant: { type: String, default: '' },
      },
      template: '<button v-bind="$attrs"><slot /></button>',
    },
    MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
    MDivider: { template: '<div><slot /></div>' },
    MRow: { template: '<div><slot /></div>' },
    MCol: { template: '<div><slot /></div>' },
    MIcon: { template: '<i />' },
  }

  const twoOperandGroup = {
    groups: [makeGroup('g1', ['op1', 'op2'])],
    operators: ['and'],
  }

  const mountList = (props = {}) =>
    shallowMount(BatchQualificationList, {
      props: { modelValue: { groups: [makeGroup('g1', ['op1'])], operators: ['and'] }, ...props },
      global: { stubs },
    })

  const lastEmit = (wrapper) => {
    const e = wrapper.emitted('update:modelValue')
    return e[e.length - 1][0]
  }

  beforeEach(() => {
    vi.clearAllMocks()
    idCounter = 0
  })

  it('renders one input per operand', () => {
    const wrapper = mountList({ modelValue: twoOperandGroup })
    expect(wrapper.findAllComponents({ name: 'QualificationInput' })).toHaveLength(2)
  })

  it('applies the edited row back into its group when an input updates', async () => {
    const wrapper = mountList()
    const edited = { guid: 'op1', qualification: 'name', operator: 'contains', value: 'x' }

    await wrapper
      .findComponent({ name: 'QualificationInput' })
      .vm.$emit('update:modelValue', edited)

    expect(lastEmit(wrapper).groups[0].operands[0]).toEqual(edited)
  })

  it('drops the whole group when its only row is removed', async () => {
    const wrapper = mountList()

    await wrapper.findComponent({ name: 'QualificationInput' }).vm.$emit('remove')

    expect(lastEmit(wrapper).groups).toEqual([])
  })

  it('keeps the group when one of two rows is removed', async () => {
    const wrapper = mountList({ modelValue: twoOperandGroup })

    await wrapper.findAllComponents({ name: 'QualificationInput' })[0].vm.$emit('remove')

    expect(lastEmit(wrapper).groups).toHaveLength(1)
    expect(lastEmit(wrapper).groups[0].operands.map((o) => o.guid)).toEqual(['op2'])
  })

  it('re-emits the collected qualification when the in-group operator changes', async () => {
    const wrapper = mountList({ modelValue: twoOperandGroup })

    await wrapper.findComponent({ name: 'MRadioGroup' }).vm.$emit('update:modelValue', 'or')

    expect(wrapper.emitted('update:modelValue')).toHaveLength(1)
    expect(lastEmit(wrapper)).toEqual({
      groups: twoOperandGroup.groups,
      operators: ['and'],
      qualType: 'batchQual',
    })
  })

  it('offers and/or as the operator choices', () => {
    const wrapper = mountList({ modelValue: twoOperandGroup })
    expect(wrapper.findComponent({ name: 'MRadioGroup' }).props('options')).toEqual([
      { value: 'and', text: 'and' },
      { value: 'or', text: 'or' },
    ])
  })

  it('locks the in-group operator on every row but the first', () => {
    const wrapper = mountList({
      modelValue: { groups: [makeGroup('g1', ['a', 'b', 'c'])], operators: ['and'] },
    })
    const radios = wrapper.findAllComponents({ name: 'MRadioGroup' })
    expect(radios[0].props('disabled')).toBe(false)
    expect(radios[1].props('disabled')).toBe(true)
  })

  it('adds a row to a group from the in-group add button', async () => {
    const wrapper = mountList()

    await wrapper.find('#add-condition-to-group-icon').trigger('click')

    expect(lastEmit(wrapper).groups[0].operands).toHaveLength(2)
  })

  it('adds a new group from the add-group button, with a joining operator', async () => {
    const wrapper = mountList({ modelValue: { groups: [makeGroup('g1')], operators: [] } })

    await wrapper.find('#add-condition-group-btn').trigger('click')

    expect(lastEmit(wrapper).groups).toHaveLength(2)
    expect(lastEmit(wrapper).groups[1].operands).toHaveLength(1)
    // a second group needs an operator joining it to the first
    expect(lastEmit(wrapper).operators).toEqual(['and'])
  })

  it('adds the first group without any joining operator', async () => {
    const wrapper = mountList({ modelValue: { groups: [], operators: [] } })

    await wrapper.find('#add-condition-group-btn').trigger('click')

    expect(lastEmit(wrapper).groups).toHaveLength(1)
    expect(lastEmit(wrapper).operators).toEqual([])
  })

  it('changes the between-group operator from the divider radio', async () => {
    const wrapper = mountList({
      modelValue: { groups: [makeGroup('g1'), makeGroup('g2')], operators: ['and'] },
    })
    const radios = wrapper.findAllComponents({ name: 'MRadioGroup' })

    await radios[radios.length - 1].vm.$emit('update:modelValue', 'or')

    expect(lastEmit(wrapper).operators).toEqual(['or'])
  })

  it('clears everything from the remove-all button', async () => {
    const wrapper = mountList()

    await wrapper.find('#remove-all-condition-btn').trigger('click')

    expect(lastEmit(wrapper)).toEqual({ groups: [], operators: [], qualType: 'batchQual' })
  })

  it('hides the remove-all button when there is nothing to remove', () => {
    const wrapper = mountList({ modelValue: { groups: [], operators: [] } })
    expect(wrapper.find('#remove-all-condition-btn').exists()).toBe(false)
  })

  it('hides both action buttons when the list is read-only', () => {
    const wrapper = mountList({ disabled: true })
    expect(wrapper.find('#add-condition-group-btn').exists()).toBe(false)
    expect(wrapper.find('#remove-all-condition-btn').exists()).toBe(false)
    expect(wrapper.find('#add-condition-to-group-icon').exists()).toBe(false)
  })

  it('stops offering new groups once maxAllowedGroups is reached', () => {
    const atLimit = mountList({
      modelValue: { groups: [makeGroup('g1'), makeGroup('g2')], operators: ['and'] },
      maxAllowedGroups: 2,
    })
    expect(atLimit.find('#add-condition-group-btn').exists()).toBe(false)

    const underLimit = mountList({ maxAllowedGroups: 2 })
    expect(underLimit.find('#add-condition-group-btn').exists()).toBe(true)
  })

  it('treats maxAllowedGroups 0 as unlimited', () => {
    const wrapper = mountList({
      modelValue: { groups: [makeGroup('g1'), makeGroup('g2')], operators: ['and'] },
      maxAllowedGroups: 0,
    })
    expect(wrapper.find('#add-condition-group-btn').exists()).toBe(true)
  })

  it('re-syncs its groups when the parent replaces modelValue', async () => {
    const wrapper = mountList()

    await wrapper.setProps({
      modelValue: { groups: [makeGroup('g9', ['x', 'y'])], operators: ['or'] },
    })

    expect(wrapper.vm.$.setupState.groups[0].guid).toBe('g9')
    expect(wrapper.vm.$.setupState.groupOperators).toEqual(['or'])
    expect(wrapper.findAllComponents({ name: 'QualificationInput' })).toHaveLength(2)
  })

  it('re-syncs from the operators prop when modelValue is a bare array', async () => {
    const wrapper = shallowMount(BatchQualificationList, {
      props: { modelValue: [makeGroup('g1')], operators: ['and'] },
      global: { stubs },
    })

    await wrapper.setProps({ operators: ['or'] })

    expect(wrapper.vm.$.setupState.groupOperators).toEqual(['or'])
  })
})

describe('BatchQualificationList defensive defaults', () => {
  const mountBare = (props) =>
    shallowMount(BatchQualificationList, {
      props,
      global: {
        stubs: {
          QualificationInput: { name: 'QualificationInput', template: '<div class="qi" />' },
          MRadioGroup: { name: 'MRadioGroup', template: '<div />' },
          MButton: { template: '<button v-bind="$attrs"><slot /></button>' },
          MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
          MDivider: { template: '<div><slot /></div>' },
          MRow: { template: '<div><slot /></div>' },
          MCol: { template: '<div><slot /></div>' },
          MIcon: { template: '<i />' },
        },
      },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    idCounter = 0
  })

  it('starts empty when the value object carries neither groups nor operators', () => {
    const state = mountBare({ modelValue: {} }).vm.$.setupState
    expect(state.groups).toEqual([])
    expect(state.groupOperators).toEqual([])
  })

  it('defaults operators to empty for an array value when the prop is omitted', () => {
    const state = mountBare({ modelValue: [makeGroup('g1')] }).vm.$.setupState
    expect(state.groupOperators).toEqual([])
  })

  it('empties its local state when the parent swaps in a value with no groups', async () => {
    const wrapper = mountBare({
      modelValue: { groups: [makeGroup('g1')], operators: ['and'] },
    })

    await wrapper.setProps({ modelValue: {} })

    expect(wrapper.vm.$.setupState.groups).toEqual([])
    expect(wrapper.vm.$.setupState.groupOperators).toEqual([])
  })

  it('re-syncs to empty operators when the operators prop is cleared on an array value', async () => {
    const wrapper = mountBare({ modelValue: [makeGroup('g1')], operators: ['and'] })

    await wrapper.setProps({ operators: undefined })

    expect(wrapper.vm.$.setupState.groupOperators).toEqual([])
  })

  it('renders a group whose operands list is empty', () => {
    const wrapper = mountBare({
      modelValue: { groups: [{ guid: 'g1', operator: 'and', operands: [] }], operators: [] },
    })
    expect(wrapper.findAllComponents({ name: 'QualificationInput' })).toHaveLength(0)
  })

  it('falls back to the "and" operator when adding a row to a group that has none', () => {
    const wrapper = mountBare({
      modelValue: { groups: [{ guid: 'g1', operands: [{ guid: 'op1' }] }], operators: [] },
    })

    wrapper.vm.$.setupState.handleAddConditionToGroup(0)

    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0].groups[0].operator).toBe('and')
  })

  it('reuses the existing joining operator when adding a further group', () => {
    const wrapper = mountBare({
      modelValue: { groups: [makeGroup('g1'), makeGroup('g2')], operators: ['or'] },
    })

    wrapper.vm.$.setupState.handleAddConditionGroup()

    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0].operators).toEqual(['or', 'or'])
  })
})
