import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'penalty-new-guid'),
}))
vi.mock('../penalty-input.vue', () => ({
  default: { template: '<div />', name: 'PenaltyInput' },
}))
vi.mock('../breach-penalty-input.vue', () => ({
  default: { template: '<div />', name: 'BreachPenaltyInput' },
}))

import { shallowMount } from '@vue/test-utils'
import PenaltyInputList from '../penalty-input-list.vue'

const fixedItem = {
  guid: 'f-1',
  penaltyType: 'fixed',
  fromUnit: 'hours',
  toUnit: 'hours',
  penaltyPerUnit: 'hours',
  applyFullPenaltyOnEachUnit: false,
}

function mount(props = {}) {
  return shallowMount(PenaltyInputList, {
    props: {
      max: 5,
      value: [],
      moduleName: 'request',
      type: 'response',
      ...props,
    },
  })
}

describe('PenaltyInputList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without error', () => {
    expect(mount().exists()).toBe(true)
  })

  it('slaPenaltyType returns fixed when value is empty', () => {
    const wrapper = mount({ value: [] })
    expect(wrapper.vm.slaPenaltyType).toBe('fixed')
  })

  it('slaPenaltyType returns last item penaltyType', () => {
    const wrapper = mount({
      value: [fixedItem, { ...fixedItem, guid: 'f-2', penaltyType: 'cumulative' }],
    })
    expect(wrapper.vm.slaPenaltyType).toBe('cumulative')
  })

  it('applyFullPenaltyOnEachUnit returns first item value', () => {
    const item = { ...fixedItem, applyFullPenaltyOnEachUnit: true }
    const wrapper = mount({ value: [item] })
    expect(wrapper.vm.applyFullPenaltyOnEachUnit).toBe(true)
  })

  it('applyFullPenaltyOnEachUnit returns false for empty value', () => {
    const wrapper = mount({ value: [] })
    expect(wrapper.vm.applyFullPenaltyOnEachUnit).toBe(false)
  })

  it('setSlaPenaltyType emits change with all items updated to new penaltyType', () => {
    const items = [fixedItem, { ...fixedItem, guid: 'f-2' }]
    const wrapper = mount({ value: items })
    wrapper.vm.setSlaPenaltyType('cumulative')
    const emitted = wrapper.emitted('change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].every((v) => v.penaltyType === 'cumulative')).toBe(true)
  })

  it('setApplyFullPenaltyOnEachUnit emits change with all items updated', () => {
    const items = [fixedItem]
    const wrapper = mount({ value: items })
    wrapper.vm.setApplyFullPenaltyOnEachUnit(true)
    const emitted = wrapper.emitted('change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0][0].applyFullPenaltyOnEachUnit).toBe(true)
  })

  it('addPenalty emits change with new item appended to empty list', () => {
    const wrapper = mount({ value: [] })
    wrapper.vm.addPenalty()
    const emitted = wrapper.emitted('change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toHaveLength(1)
    expect(emitted[0][0][0].guid).toBe('penalty-new-guid')
  })

  it('addPenalty copies fromUnit and currencyId from first item', () => {
    const firstItem = { ...fixedItem, fromUnit: 'days', currencyId: 42 }
    const wrapper = mount({ value: [firstItem] })
    wrapper.vm.addPenalty()
    const emitted = wrapper.emitted('change')
    expect(emitted).toBeTruthy()
    const newItem = emitted[0][0][1]
    expect(newItem.fromUnit).toBe('days')
    expect(newItem.currencyId).toBe(42)
  })

  it('removeResponsePenalty filters by guid and emits', () => {
    const items = [fixedItem, { ...fixedItem, guid: 'f-2' }]
    const wrapper = mount({ value: items })
    wrapper.vm.removeResponsePenalty('f-1')
    const emitted = wrapper.emitted('change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toHaveLength(1)
    expect(emitted[0][0][0].guid).toBe('f-2')
  })

  it('shows add penalty button when fixed type and less than 1 item', () => {
    const wrapper = mount({ value: [] })
    expect(wrapper.text()).toContain('add_penalty')
  })

  it('does not show add button when fixed type and already 1 item', () => {
    const wrapper = mount({ value: [fixedItem] })
    expect(wrapper.text()).not.toContain('add_penalty')
  })
})
