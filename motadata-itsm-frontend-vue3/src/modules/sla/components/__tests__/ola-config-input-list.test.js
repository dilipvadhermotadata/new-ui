import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'ola-new-guid'),
}))
vi.mock('../ola-config-input.vue', () => ({
  default: { template: '<div />', name: 'OlaConfigInput' },
}))

import { shallowMount } from '@vue/test-utils'
import OlaConfigInputList from '../ola-config-input-list.vue'

function mount(props = {}) {
  return shallowMount(OlaConfigInputList, {
    props: {
      max: 5,
      modelValue: [],
      moduleName: 'request',
      ...props,
    },
  })
}

describe('OlaConfigInputList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without error', () => {
    expect(mount().exists()).toBe(true)
  })

  it('shows add button when list is below max', () => {
    const wrapper = mount({ modelValue: [], max: 5 })
    expect(wrapper.text()).toContain('add_operational_level_agreement')
  })

  it('does not show add button when at max', () => {
    const items = Array.from({ length: 5 }, (_, i) => ({
      guid: `g${i}`,
      timeUnit: 'minutes',
      groupId: [],
    }))
    const wrapper = mount({ modelValue: items, max: 5 })
    expect(wrapper.text()).not.toContain('add_operational_level_agreement')
  })

  it('addOla emits update:modelValue with new item appended', () => {
    const wrapper = mount({ modelValue: [] })
    wrapper.vm.addOla()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toHaveLength(1)
    expect(emitted[0][0][0].guid).toBe('ola-new-guid')
    expect(emitted[0][0][0].timeUnit).toBe('minutes')
  })

  it('removeResponseOla removes item by guid and emits', () => {
    const items = [
      { guid: 'a', timeUnit: 'minutes', groupId: [] },
      { guid: 'b', timeUnit: 'hours', groupId: [] },
    ]
    const wrapper = mount({ modelValue: items })
    wrapper.vm.removeResponseOla('a')
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toHaveLength(1)
    expect(emitted[0][0][0].guid).toBe('b')
  })

  it('changeOla merges changes into correct item by guid and emits', () => {
    const items = [
      { guid: 'a', timeUnit: 'minutes', groupId: [] },
      { guid: 'b', timeUnit: 'hours', groupId: [] },
    ]
    const wrapper = mount({ modelValue: items })
    wrapper.vm.changeOla({ timeUnit: 'days' }, 'b')
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0][1].timeUnit).toBe('days')
    expect(emitted[0][0][0].guid).toBe('a')
  })
})
