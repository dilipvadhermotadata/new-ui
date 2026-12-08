import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

const ids = vi.hoisted(() => ({ n: 0 }))

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => `gen-${++ids.n}`) }))
vi.mock('../qualification-input.vue', () => ({
  default: {
    name: 'QualificationInput',
    props: [
      'modelValue',
      'disabled',
      'qualificationOptions',
      'useDescription',
      'showLabels',
      'conditionSize',
      'operatorSize',
      'valueSize',
    ],
    emits: ['update:modelValue', 'remove'],
    template: '<div class="qual-input" />',
  },
}))

import BatchQualList from '../batch-qual-list.vue'

// The add-to-group button sits in MTooltip's named "trigger" slot; the global stub
// renders the default slot only, so it would never appear in the DOM.
const stubs = {
  MTooltip: { name: 'MTooltip', template: '<span><slot name="trigger" /></span>' },
}

const group = (guid = 'g1', operands = [{ guid: 'op1' }]) => ({
  guid,
  operands,
  operator: undefined,
})

const mountComp = (props = {}) =>
  mount(BatchQualList, {
    props: {
      modelValue: { groups: [group()], operators: [] },
      qualificationOptions: [{ key: 'field1', text: 'Field 1' }],
      ...props,
    },
    global: { stubs },
  })

const state = (wrapper) => wrapper.vm.$.setupState

describe('batch-qual-list.vue', () => {
  describe('reading the incoming value', () => {
    it('takes groups and operators off an object value', () => {
      const wrapper = mountComp({
        modelValue: { groups: [group(), group('g2')], operators: ['or'] },
      })
      expect(state(wrapper).groups).toHaveLength(2)
      expect(state(wrapper).groupOperators).toEqual(['or'])
    })

    it('takes an array value as the groups, with operators passed separately', () => {
      const wrapper = mountComp({ modelValue: [group()], operators: ['and'] })
      expect(state(wrapper).groups).toHaveLength(1)
      expect(state(wrapper).groupOperators).toEqual(['and'])
    })

    it('works from a copy, so editing does not mutate the caller value', () => {
      const modelValue = { groups: [group()], operators: [] }
      const wrapper = mountComp({ modelValue })
      state(wrapper).handleAddConditionGroup()
      expect(modelValue.groups).toHaveLength(1)
    })

    it('re-reads when the caller replaces the value', async () => {
      const wrapper = mountComp()
      await wrapper.setProps({ modelValue: { groups: [group(), group('g2')], operators: ['and'] } })
      expect(state(wrapper).groups).toHaveLength(2)
    })
  })

  describe('what it hands back', () => {
    it('marks the collected value as a batch qualification', () => {
      expect(state(mountComp()).collectQualifications()).toEqual({
        groups: [group()],
        operators: [],
        qualType: 'batchQual',
      })
    })

    it('exposes the collector so a parent form can read the value on submit', () => {
      expect(mountComp().vm.collectQualifications().qualType).toBe('batchQual')
    })
  })

  describe('adding conditions', () => {
    it('adds a group with one empty operand', () => {
      const wrapper = mountComp()
      state(wrapper).handleAddConditionGroup()
      expect(state(wrapper).groups).toHaveLength(2)
      expect(state(wrapper).groups[1].operands).toHaveLength(1)
    })

    it('joins a new group with whatever operator the others already use', () => {
      const wrapper = mountComp({
        modelValue: { groups: [group(), group('g2')], operators: ['or'] },
      })
      state(wrapper).handleAddConditionGroup()
      expect(state(wrapper).groupOperators).toEqual(['or', 'or'])
    })

    it('falls back to and when there is no operator to copy', () => {
      const wrapper = mountComp()
      state(wrapper).handleAddConditionGroup()
      expect(state(wrapper).groupOperators).toEqual(['and'])
    })

    it('adds no joining operator when it was the first group', () => {
      const wrapper = mountComp({ modelValue: { groups: [], operators: [] } })
      state(wrapper).handleAddConditionGroup()
      expect(state(wrapper).groupOperators).toEqual([])
    })

    it('adds an operand inside a group', () => {
      const wrapper = mountComp()
      state(wrapper).handleAddConditionToGroup(0)
      expect(state(wrapper).groups[0].operands).toHaveLength(2)
    })

    it('keeps the group operator it already had when growing a group', () => {
      const wrapper = mountComp({
        modelValue: {
          groups: [{ guid: 'g1', operands: [{ guid: 'op1' }], operator: 'or' }],
          operators: [],
        },
      })
      state(wrapper).handleAddConditionToGroup(0)
      expect(state(wrapper).groups[0].operator).toBe('or')
    })

    it('defaults a group with no operator to and once it has two conditions', () => {
      const wrapper = mountComp()
      state(wrapper).handleAddConditionToGroup(0)
      expect(state(wrapper).groups[0].operator).toBe('and')
    })

    it('publishes the new value', () => {
      const wrapper = mountComp()
      state(wrapper).handleAddConditionToGroup(0)
      expect(wrapper.emitted('update:model-value')[0][0].qualType).toBe('batchQual')
    })
  })

  describe('the operator between groups', () => {
    it('applies one choice to every gap, so the whole batch reads the same way', () => {
      const wrapper = mountComp({
        modelValue: { groups: [group(), group('g2'), group('g3')], operators: ['and', 'and'] },
      })
      state(wrapper).handleGroupOperatorChange('or')
      expect(state(wrapper).groupOperators).toEqual(['or', 'or'])
    })

    it('publishes the change', () => {
      const wrapper = mountComp({
        modelValue: { groups: [group(), group('g2')], operators: ['and'] },
      })
      state(wrapper).handleGroupOperatorChange('or')
      expect(wrapper.emitted('update:model-value')[0][0].operators).toEqual(['or'])
    })

    it('has nothing to apply when there is only one group', () => {
      const wrapper = mountComp()
      state(wrapper).handleGroupOperatorChange('or')
      expect(state(wrapper).groupOperators).toEqual([])
    })
  })

  describe('removing conditions', () => {
    it('drops one operand and keeps the group', () => {
      const wrapper = mountComp({
        modelValue: { groups: [group('g1', [{ guid: 'op1' }, { guid: 'op2' }])], operators: [] },
      })
      state(wrapper).handleRemoveQualification(0, 'op1')
      expect(state(wrapper).groups[0].operands).toEqual([{ guid: 'op2' }])
    })

    it('drops the whole group once its last operand goes', () => {
      const wrapper = mountComp()
      state(wrapper).handleRemoveQualification(0, 'op1')
      expect(state(wrapper).groups).toHaveLength(0)
    })

    it('drops the joining operator along with the group', () => {
      const wrapper = mountComp({
        modelValue: { groups: [group(), group('g2')], operators: ['and'] },
      })
      state(wrapper).handleRemoveQualification(1, 'op1')
      expect(state(wrapper).groupOperators).toEqual([])
    })

    it('clears everything when asked to remove all', () => {
      const wrapper = mountComp({
        modelValue: { groups: [group(), group('g2')], operators: ['and'] },
      })
      state(wrapper).removeAllGroup()
      expect(state(wrapper).groups).toEqual([])
      expect(state(wrapper).groupOperators).toEqual([])
    })

    it('removes the condition when the input asks to be removed', async () => {
      const wrapper = mountComp()
      await wrapper.findComponent({ name: 'QualificationInput' }).vm.$emit('remove')
      expect(state(wrapper).groups).toHaveLength(0)
    })
  })

  describe('editing a condition', () => {
    it('replaces the operand in place', () => {
      const wrapper = mountComp()
      state(wrapper).handleChange(0, 'op1', { guid: 'op1', field: 'updated' })
      expect(state(wrapper).groups[0].operands[0]).toEqual({ guid: 'op1', field: 'updated' })
    })

    it('ignores an empty change rather than blanking the operand', () => {
      const wrapper = mountComp()
      state(wrapper).handleChange(0, 'op1', null)
      expect(state(wrapper).groups[0].operands[0]).toEqual({ guid: 'op1' })
      expect(wrapper.emitted('update:model-value')).toBeUndefined()
    })

    it('routes an edit from the input through to the value', async () => {
      const wrapper = mountComp()
      await wrapper
        .findComponent({ name: 'QualificationInput' })
        .vm.$emit('update:modelValue', { guid: 'op1', field: 'from-input' })
      expect(state(wrapper).groups[0].operands[0].field).toBe('from-input')
    })
  })

  describe('rendering', () => {
    it('renders one input per operand, across every group', () => {
      const wrapper = mountComp({
        modelValue: {
          groups: [group('g1', [{ guid: 'op1' }, { guid: 'op2' }]), group('g2')],
          operators: ['and'],
        },
      })
      expect(wrapper.findAllComponents({ name: 'QualificationInput' })).toHaveLength(3)
    })

    it('passes every operand down, unlike the binary list', () => {
      const wrapper = mountComp({
        modelValue: { groups: [group('g1', [{ guid: 'op1' }, { guid: 'op2' }])], operators: [] },
      })
      const inputs = wrapper.findAllComponents({ name: 'QualificationInput' })
      expect(inputs.map((i) => i.props('modelValue').guid)).toEqual(['op1', 'op2'])
    })

    it('offers the add-to-group action on the last operand only', () => {
      const wrapper = mountComp({
        modelValue: { groups: [group('g1', [{ guid: 'op1' }, { guid: 'op2' }])], operators: [] },
      })
      expect(wrapper.findAll('#add-condition-to-group-icon')).toHaveLength(1)
    })

    it('offers both action buttons while editable', () => {
      const wrapper = mountComp()
      expect(wrapper.find('#add-condition-group-btn').exists()).toBe(true)
      expect(wrapper.find('#remove-all-condition-btn').exists()).toBe(true)
    })

    it('hides every action when disabled', () => {
      const wrapper = mountComp({ disabled: true })
      expect(wrapper.find('#add-condition-group-btn').exists()).toBe(false)
      expect(wrapper.find('#remove-all-condition-btn').exists()).toBe(false)
      expect(wrapper.find('#add-condition-to-group-icon').exists()).toBe(false)
    })

    it('stops offering new groups once the cap is reached', () => {
      const wrapper = mountComp({
        modelValue: { groups: [group(), group('g2')], operators: ['and'] },
        maxAllowedGroups: 2,
      })
      expect(wrapper.find('#add-condition-group-btn').exists()).toBe(false)
    })

    it('keeps offering new groups below the cap', () => {
      const wrapper = mountComp({ maxAllowedGroups: 2 })
      expect(wrapper.find('#add-condition-group-btn').exists()).toBe(true)
    })

    it('treats no cap as unlimited', () => {
      const wrapper = mountComp({
        modelValue: { groups: [group(), group('g2'), group('g3')], operators: ['and', 'and'] },
      })
      expect(wrapper.find('#add-condition-group-btn').exists()).toBe(true)
    })

    it('adds a group from the button', async () => {
      const wrapper = mountComp()
      await wrapper.find('#add-condition-group-btn').trigger('click')
      expect(state(wrapper).groups).toHaveLength(2)
    })

    it('clears everything from the button', async () => {
      const wrapper = mountComp()
      await wrapper.find('#remove-all-condition-btn').trigger('click')
      expect(state(wrapper).groups).toHaveLength(0)
    })
  })
})
