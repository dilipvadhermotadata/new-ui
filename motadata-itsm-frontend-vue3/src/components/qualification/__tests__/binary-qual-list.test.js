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
    template: '<div class="qual-input"><slot name="actions" /></div>',
  },
}))

import BinaryQualList from '../binary-qual-list.vue'

// The add-to-group action sits in MTooltip's named "trigger" slot; the global stub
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
  mount(BinaryQualList, {
    props: {
      modelValue: { groups: [group()], operators: [] },
      qualificationOptions: [{ key: 'field1', text: 'Field 1' }],
      ...props,
    },
    global: { stubs },
  })

const state = (wrapper) => wrapper.vm.$.setupState

describe('binary-qual-list.vue', () => {
  describe('reading the incoming value', () => {
    it('takes groups and operators off an object value', () => {
      const wrapper = mountComp({
        modelValue: { groups: [group(), group('g2')], operators: ['and'] },
      })
      expect(state(wrapper).groups).toHaveLength(2)
      expect(state(wrapper).groupOperators).toEqual(['and'])
    })

    it('takes an array value as the groups, with operators passed separately', () => {
      const wrapper = mountComp({ modelValue: [group()], operators: ['or'] })
      expect(state(wrapper).groups).toHaveLength(1)
      expect(state(wrapper).groupOperators).toEqual(['or'])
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

    it('re-reads when the caller replaces the operators of an array value', async () => {
      const wrapper = mountComp({ modelValue: [group()], operators: [] })
      await wrapper.setProps({ operators: ['or'] })
      expect(state(wrapper).groupOperators).toEqual(['or'])
    })
  })

  describe('what it hands back', () => {
    it('collects the groups, operators and its own qualification type', () => {
      expect(state(mountComp()).collectQualifications()).toEqual({
        groups: [group()],
        operators: [],
        qualType: 'binaryQual',
      })
    })

    it('exposes the collector so a parent form can read the value on submit', () => {
      expect(mountComp().vm.collectQualifications().qualType).toBe('binaryQual')
    })
  })

  describe('adding conditions', () => {
    it('adds a group with one empty operand', () => {
      const wrapper = mountComp()
      state(wrapper).handleAddConditionGroup()
      const groups = state(wrapper).groups
      expect(groups).toHaveLength(2)
      expect(groups[1].operands).toHaveLength(1)
      expect(groups[1].operator).toBeUndefined()
    })

    it('joins the new group to the previous one with and', () => {
      const wrapper = mountComp()
      state(wrapper).handleAddConditionGroup()
      expect(state(wrapper).groupOperators).toEqual(['and'])
    })

    it('adds no joining operator when it was the first group', () => {
      const wrapper = mountComp({ modelValue: { groups: [], operators: [] } })
      state(wrapper).handleAddConditionGroup()
      expect(state(wrapper).groupOperators).toEqual([])
    })

    it('publishes the new value', () => {
      const wrapper = mountComp()
      state(wrapper).handleAddConditionGroup()
      expect(wrapper.emitted('update:model-value')[0][0].groups).toHaveLength(2)
    })

    it('adds a second operand inside a group, joined by and', () => {
      const wrapper = mountComp()
      state(wrapper).handleAddConditionToGroup(0)
      expect(state(wrapper).groups[0].operands).toHaveLength(2)
      expect(state(wrapper).groups[0].operator).toBe('and')
    })

    it('offers the add-to-group action only while the group has room for one more', async () => {
      const wrapper = mountComp()
      expect(wrapper.find('#add-condition-to-group-icon').exists()).toBe(true)
      state(wrapper).handleAddConditionToGroup(0)
      await wrapper.vm.$nextTick()
      expect(wrapper.find('#add-condition-to-group-icon').exists()).toBe(false)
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
      expect(state(wrapper).groups).toHaveLength(1)
      expect(state(wrapper).groupOperators).toEqual([])
    })

    it('publishes the value after a removal', () => {
      const wrapper = mountComp()
      state(wrapper).handleRemoveQualification(0, 'op1')
      expect(wrapper.emitted('update:model-value')[0][0].groups).toHaveLength(0)
    })

    it('clears everything when asked to remove all', () => {
      const wrapper = mountComp({
        modelValue: { groups: [group(), group('g2')], operators: ['and'] },
      })
      state(wrapper).removeAllGroup()
      expect(state(wrapper).groups).toEqual([])
      expect(state(wrapper).groupOperators).toEqual([])
      expect(wrapper.emitted('update:model-value')).toBeTruthy()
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

    it('leaves the other operands of the group untouched', () => {
      const wrapper = mountComp({
        modelValue: { groups: [group('g1', [{ guid: 'op1' }, { guid: 'op2' }])], operators: [] },
      })
      state(wrapper).handleChange(0, 'op2', { guid: 'op2', field: 'updated' })
      expect(state(wrapper).groups[0].operands[0]).toEqual({ guid: 'op1' })
    })

    it('ignores an empty change rather than blanking the operand', () => {
      const wrapper = mountComp()
      state(wrapper).handleChange(0, 'op1', null)
      expect(state(wrapper).groups[0].operands[0]).toEqual({ guid: 'op1' })
      expect(wrapper.emitted('update:model-value')).toBeUndefined()
    })

    it('publishes the edit', () => {
      const wrapper = mountComp()
      state(wrapper).handleChange(0, 'op1', { guid: 'op1', field: 'updated' })
      expect(wrapper.emitted('update:model-value')[0][0].qualType).toBe('binaryQual')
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
    it('renders one input per group', () => {
      const wrapper = mountComp({
        modelValue: { groups: [group(), group('g2')], operators: ['and'] },
      })
      expect(wrapper.findAllComponents({ name: 'QualificationInput' })).toHaveLength(2)
    })

    it('passes the layout sizes down to each input', () => {
      const wrapper = mountComp({ conditionSize: 4, operatorSize: 2, valueSize: 6 })
      const input = wrapper.findComponent({ name: 'QualificationInput' })
      expect(input.props('conditionSize')).toBe(4)
      expect(input.props('operatorSize')).toBe(2)
      expect(input.props('valueSize')).toBe(6)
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

    it('offers nothing to remove when there are no groups', () => {
      const wrapper = mountComp({ modelValue: { groups: [], operators: [] } })
      expect(wrapper.find('#remove-all-condition-btn').exists()).toBe(false)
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

    // binary-qual-list.vue:56 binds the second operand with :value instead of
    // :model-value, so it arrives as a stray attribute and the required modelValue prop
    // is undefined. Pinned as-is.
    it('does not pass the second operand of a group to its input', async () => {
      const wrapper = mountComp({
        modelValue: { groups: [group('g1', [{ guid: 'op1' }, { guid: 'op2' }])], operators: [] },
      })
      const inputs = wrapper.findAllComponents({ name: 'QualificationInput' })
      expect(inputs).toHaveLength(2)
      expect(inputs[1].props('modelValue')).toBeUndefined()
    })
  })
})
