import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'test-guid-123'),
}))

import { shallowMount } from '@vue/test-utils'
import BreachPenaltyInput from '../breach-penalty-input.vue'

function mount(props = {}) {
  return shallowMount(BreachPenaltyInput, {
    props: {
      type: 'response',
      applyFullPenaltyOnEachUnit: false,
      value: [],
      ...props,
    },
  })
}

describe('BreachPenaltyInput', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without error', () => {
    expect(mount().exists()).toBe(true)
  })

  it('applyBreachPenalty is false when value has no fixed penalty type', () => {
    const wrapper = mount({ value: [{ penaltyType: 'cumulative' }] })
    expect(wrapper.vm.applyBreachPenalty).toBe(false)
  })

  it('applyBreachPenalty is true when value contains a fixed penalty type', () => {
    const wrapper = mount({
      value: [
        { penaltyType: 'fixed', fromUnit: 'hours', toUnit: 'hours', penaltyPerUnit: 'hours' },
      ],
    })
    expect(wrapper.vm.applyBreachPenalty).toBe(true)
  })

  it('applyBreachPenalty is false when value is empty', () => {
    const wrapper = mount({ value: [] })
    expect(wrapper.vm.applyBreachPenalty).toBe(false)
  })

  it('emits applyBreachPenalty-change on mount when value has no fixed penalty', () => {
    const wrapper = mount({ value: [{ penaltyType: 'cumulative' }] })
    expect(wrapper.emitted('applyBreachPenalty-change')).toBeTruthy()
    expect(wrapper.emitted('applyBreachPenalty-change')[0]).toEqual([false])
  })

  it('emits applyBreachPenalty-change with true when fixed penalty exists', () => {
    const wrapper = mount({
      value: [
        { penaltyType: 'fixed', fromUnit: 'hours', toUnit: 'hours', penaltyPerUnit: 'hours' },
      ],
    })
    expect(wrapper.emitted('applyBreachPenalty-change')[0]).toEqual([true])
  })

  it('setApplyBreachPenalty emits breach-penalty-toggle with new fixed item prepended when val is true', () => {
    const value = [
      { penaltyType: 'cumulative', fromUnit: 'hours', toUnit: 'hours', penaltyPerUnit: 'hours' },
    ]
    const wrapper = mount({ value })
    wrapper.vm.setApplyBreachPenalty(true)
    const emitted = wrapper.emitted('breach-penalty-toggle')
    expect(emitted).toBeTruthy()
    const newList = emitted[0][0]
    expect(newList[0].penaltyType).toBe('fixed')
    expect(newList).toHaveLength(2)
  })

  it('setApplyBreachPenalty emits breach-penalty-toggle filtering fixed items when val is false', () => {
    const value = [
      { penaltyType: 'fixed', fromUnit: 'hours', toUnit: 'hours', penaltyPerUnit: 'hours' },
      { penaltyType: 'cumulative', fromUnit: 'hours', toUnit: 'hours', penaltyPerUnit: 'hours' },
    ]
    const wrapper = mount({ value })
    wrapper.vm.setApplyBreachPenalty(false)
    const emitted = wrapper.emitted('breach-penalty-toggle')
    expect(emitted).toBeTruthy()
    const filtered = emitted[0][0]
    expect(filtered.every((v) => v.penaltyType !== 'fixed')).toBe(true)
  })
})
