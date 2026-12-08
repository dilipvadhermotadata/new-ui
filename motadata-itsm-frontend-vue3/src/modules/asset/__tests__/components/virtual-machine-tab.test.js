import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('../property/cpu-allocation.vue', () => ({
  default: { name: 'CPUAllocation', template: '<div />', props: ['resourceId', 'moduleName'] },
}))

vi.mock('../property/memory-allocation.vue', () => ({
  default: { name: 'MemoryAllocation', template: '<div />', props: ['resourceId', 'moduleName'] },
}))

vi.mock('../../components/property/cpu-allocation.vue', () => ({
  default: { name: 'CPUAllocation', template: '<div />', props: ['resourceId', 'moduleName'] },
}))

vi.mock('../../components/property/memory-allocation.vue', () => ({
  default: { name: 'MemoryAllocation', template: '<div />', props: ['resourceId', 'moduleName'] },
}))

import VirtualMachineTab from '../../components/property/virtual-machine-tab.vue'

describe('VirtualMachineTab', () => {
  const defaultProps = {
    resourceId: 42,
    moduleName: 'asset_hardware',
  }

  const createWrapper = (props = {}) =>
    shallowMount(VirtualMachineTab, {
      props: { ...defaultProps, ...props },
    })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(VirtualMachineTab.name).toBe('VirtualMachineTab')
  })

  it('renders the pill switcher instead of a left MTab', () => {
    const wrapper = createWrapper()
    expect(wrapper.findComponent({ name: 'CustomTabs' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'MTab' }).exists()).toBe(false)
  })

  it('currentTab defaults to cpu_allocation', () => {
    const wrapper = createWrapper()
    const state = wrapper.vm.$.setupState
    expect(state.currentTab).toBe('cpu_allocation')
  })

  it('offers the CPU and memory allocation tabs', () => {
    const wrapper = createWrapper()
    const tabs = wrapper.findComponent({ name: 'CustomTabs' }).props('tabs')
    expect(tabs.map((tab) => tab.key)).toEqual(['cpu_allocation', 'memory_allocation'])
  })

  it('accepts resourceId prop', () => {
    const wrapper = createWrapper({ resourceId: 99 })
    expect(wrapper.props('resourceId')).toBe(99)
  })

  it('accepts moduleName prop', () => {
    const wrapper = createWrapper({ moduleName: 'cmdb' })
    expect(wrapper.props('moduleName')).toBe('cmdb')
  })
})

// ---------------------------------------------------------------------------
// v-model wiring — CustomTabs drives currentTab, which in turn gates which
// allocation panel is rendered.
// ---------------------------------------------------------------------------
describe('VirtualMachineTab — tab v-model binding', () => {
  const wrap = (props = {}) =>
    shallowMount(VirtualMachineTab, {
      props: { resourceId: 42, moduleName: 'asset_hardware', ...props },
    })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('passes currentTab to CustomTabs as modelValue', () => {
    const w = wrap()
    expect(w.findComponent({ name: 'CustomTabs' }).props('modelValue')).toBe('cpu_allocation')
  })

  it('renders only the CPU allocation panel by default', () => {
    const w = wrap()
    expect(w.findComponent({ name: 'CPUAllocation' }).exists()).toBe(true)
    expect(w.findComponent({ name: 'MemoryAllocation' }).exists()).toBe(false)
  })

  it('updates currentTab when CustomTabs emits update:modelValue', async () => {
    const w = wrap()
    await w.findComponent({ name: 'CustomTabs' }).vm.$emit('update:modelValue', 'memory_allocation')
    expect(w.vm.$.setupState.currentTab).toBe('memory_allocation')
  })

  it('swaps to the memory allocation panel once the tab changes through v-model', async () => {
    const w = wrap()
    await w.findComponent({ name: 'CustomTabs' }).vm.$emit('update:modelValue', 'memory_allocation')
    expect(w.findComponent({ name: 'MemoryAllocation' }).exists()).toBe(true)
    expect(w.findComponent({ name: 'CPUAllocation' }).exists()).toBe(false)
  })

  it('forwards resourceId and moduleName to the active allocation panel', () => {
    const w = wrap({ resourceId: 7 })
    const cpu = w.findComponent({ name: 'CPUAllocation' })
    expect(cpu.props('resourceId')).toBe(7)
    expect(cpu.props('moduleName')).toBe('asset_hardware')
  })
})
