import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'new-guid'),
}))
vi.mock('../escalation-input.vue', () => ({
  default: { template: '<div />', name: 'EscalationInput' },
}))

import { shallowMount } from '@vue/test-utils'
import EscalationInputList from '../escalation-input-list.vue'

function mount(props = {}) {
  return shallowMount(EscalationInputList, {
    props: {
      max: 5,
      modelValue: [],
      moduleName: 'request',
      actionOptions: [],
      ...props,
    },
  })
}

describe('EscalationInputList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without error', () => {
    expect(mount().exists()).toBe(true)
  })

  it('renders add escalation button when list is below max', () => {
    const wrapper = mount({ modelValue: [], max: 5 })
    expect(wrapper.text()).toContain('add_escalation')
  })

  it('does not render add button when at max', () => {
    const items = Array.from({ length: 5 }, (_, i) => ({
      guid: `g${i}`,
      durationType: 'before',
      timeUnit: 'minutes',
      actions: [],
    }))
    const wrapper = mount({ modelValue: items, max: 5 })
    expect(wrapper.text()).not.toContain('add_escalation')
  })

  it('addEscalation emits update:modelValue with new item appended', () => {
    const wrapper = mount({ modelValue: [] })
    wrapper.vm.addEscalation()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toHaveLength(1)
    expect(emitted[0][0][0].guid).toBe('new-guid')
    expect(emitted[0][0][0].durationType).toBe('before')
    expect(emitted[0][0][0].timeUnit).toBe('minutes')
  })

  it('removeResponseEscalation removes item by guid and emits', () => {
    const items = [
      { guid: 'a', durationType: 'before', timeUnit: 'minutes', actions: [] },
      { guid: 'b', durationType: 'after', timeUnit: 'hours', actions: [] },
    ]
    const wrapper = mount({ modelValue: items })
    wrapper.vm.removeResponseEscalation('a')
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toHaveLength(1)
    expect(emitted[0][0][0].guid).toBe('b')
  })

  it('changeEscalation merges change into item at correct index and emits', () => {
    const items = [
      { guid: 'a', durationType: 'before', timeUnit: 'minutes', actions: [] },
      { guid: 'b', durationType: 'after', timeUnit: 'hours', actions: [] },
    ]
    const wrapper = mount({ modelValue: items })
    wrapper.vm.changeEscalation({ timeUnit: 'days' }, 'a')
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0][0].timeUnit).toBe('days')
    expect(emitted[0][0][1].guid).toBe('b')
  })
})
