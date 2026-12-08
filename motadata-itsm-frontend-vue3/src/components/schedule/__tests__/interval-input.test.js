import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((v) => `formatted-${v}`),
}))

vi.mock('moment', () => {
  const fn = vi.fn(() => ({ valueOf: () => 1000 }))
  fn.default = fn
  return { default: fn }
})

vi.mock('../utils', () => ({
  getValidationRulesForIntervalTime: vi.fn((unit) => {
    if (unit === 'hours') return { min_value: 1, max_value: 23 }
    if (unit === 'days') return { min_value: 1, max_value: 365 }
    return {}
  }),
}))

import IntervalInput from '../interval-input.vue'

const mountComp = (props = {}) =>
  mount(IntervalInput, {
    props: {
      modelValue: { startAt: 100, timeInterval: 5, timeIntervalUnit: 'hours' },
      ...props,
    },
  })

describe('IntervalInput', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('schedule computed returns modelValue', () => {
    const mv = { startAt: 200, timeInterval: 10, timeIntervalUnit: 'days' }
    const wrapper = mountComp({ modelValue: mv })
    const state = wrapper.vm.$.setupState
    expect(state.schedule).toEqual(mv)
  })

  it('schedule setter emits update:modelValue', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.schedule = { startAt: 300 }
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('validationRules include rules from getValidationRulesForIntervalTime', () => {
    const wrapper = mountComp({
      modelValue: { startAt: 0, timeInterval: 5, timeIntervalUnit: 'hours' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.validationRules).toEqual({
      required: true,
      nonzero: true,
      min_value: 1,
      max_value: 23,
    })
  })

  it('defaults allowedUnits to ["hours", "days"]', () => {
    const wrapper = mountComp()
    expect(wrapper.props('allowedUnits')).toEqual(['hours', 'days'])
  })

  it('formatDatetime returns formatted string', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.formatDatetime(42)).toBe('formatted-42')
  })

  it('defaults validation prop to {}', () => {
    const wrapper = mountComp()
    expect(wrapper.props('validation')).toEqual({})
  })

  describe('validationRules — validation prop', () => {
    it('applies unit-specific min_value when unit matches validation key', () => {
      const wrapper = mountComp({
        modelValue: { startAt: 0, timeInterval: 20, timeIntervalUnit: 'minutes' },
        validation: { minutes: { min: 15 } },
      })
      expect(wrapper.vm.$.setupState.validationRules).toMatchObject({
        required: true,
        nonzero: true,
        min_value: 15,
      })
    })

    it('does not add max_value when only min is provided', () => {
      const wrapper = mountComp({
        modelValue: { startAt: 0, timeInterval: 20, timeIntervalUnit: 'minutes' },
        validation: { minutes: { min: 15 } },
      })
      expect(wrapper.vm.$.setupState.validationRules).not.toHaveProperty('max_value')
    })

    it('applies both min_value and max_value when both are specified', () => {
      const wrapper = mountComp({
        modelValue: { startAt: 0, timeInterval: 20, timeIntervalUnit: 'minutes' },
        validation: { minutes: { min: 15, max: 60 } },
      })
      const rules = wrapper.vm.$.setupState.validationRules
      expect(rules.min_value).toBe(15)
      expect(rules.max_value).toBe(60)
    })

    it('does not apply unit-specific validation when unit does not match', () => {
      const wrapper = mountComp({
        modelValue: { startAt: 0, timeInterval: 5, timeIntervalUnit: 'hours' },
        validation: { minutes: { min: 15 } },
      })
      // hours unit — minutes restriction does not apply; base rules take over
      const rules = wrapper.vm.$.setupState.validationRules
      expect(rules.min_value).toBe(1)
      expect(rules.max_value).toBe(23)
    })

    it('applies flat validation (no unit key) to any unit', () => {
      const wrapper = mountComp({
        modelValue: { startAt: 0, timeInterval: 20, timeIntervalUnit: 'minutes' },
        validation: { min: 10 },
      })
      expect(wrapper.vm.$.setupState.validationRules).toMatchObject({ min_value: 10 })
    })

    it('base rules are preserved when validation prop is empty', () => {
      const wrapper = mountComp({
        modelValue: { startAt: 0, timeInterval: 5, timeIntervalUnit: 'days' },
        validation: {},
      })
      expect(wrapper.vm.$.setupState.validationRules).toEqual({
        required: true,
        nonzero: true,
        min_value: 1,
        max_value: 365,
      })
    })
  })
})
