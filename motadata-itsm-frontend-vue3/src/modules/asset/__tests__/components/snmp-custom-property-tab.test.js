import { describe, it, expect, vi, beforeEach, beforeAll, afterAll } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware', id: '1' },
    query: {},
    meta: {},
    name: 'asset',
  }),
}))

vi.mock('../../components/snmp-custom-property/scalar-property-value-tab.vue', () => ({
  default: { name: 'ScalarValuePropertyTab', template: '<div />' },
}))

vi.mock('../../components/snmp-custom-property/tabular-property-value-tab.vue', () => ({
  default: { name: 'TabularPropertyValueTab', template: '<div />' },
}))

import SnmpCustomPropertyTab from '../../components/snmp-custom-property/snmp-custom-property-tab.vue'

describe('SnmpCustomPropertyTab', () => {
  const defaultProps = {
    resourceId: 1,
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  // The source component uses `tc` as a free variable in data() which is a bug,
  // but in production it works because tc is globally available. We need to mock it.
  beforeAll(() => {
    globalThis.tc = (k) => k
  })

  afterAll(() => {
    delete globalThis.tc
  })

  const wrap = (overrides = {}) =>
    shallowMount(SnmpCustomPropertyTab, {
      props: { ...defaultProps, ...overrides },
      global: {
        mocks: {
          $t: (k) => k,
          $tc: (k) => k,
        },
      },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    const wrapper = wrap()
    expect(wrapper.vm.$options.name).toBe('SnmpCustomPropertyTab')
  })

  it('accepts resourceId prop', () => {
    const wrapper = wrap()
    expect(wrapper.props('resourceId')).toBe(1)
  })

  it('initializes currentTab as scalar', () => {
    const wrapper = wrap()
    expect(wrapper.vm.currentTab).toBe('scalar')
  })

  it('has tabs data with scalar and tabular', () => {
    const wrapper = wrap()
    expect(wrapper.vm.tabs).toHaveLength(2)
    expect(wrapper.vm.tabs[0].key).toBe('scalar')
    expect(wrapper.vm.tabs[1].key).toBe('tabular')
  })

  it('tabs have label properties for each tab', () => {
    const wrapper = wrap()
    expect(wrapper.vm.tabs[0].label).toBeDefined()
    expect(wrapper.vm.tabs[1].label).toBeDefined()
  })

  it('renders the pill switcher instead of a left MTab', () => {
    const wrapper = wrap()
    expect(wrapper.findComponent({ name: 'CustomTabs' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'MTab' }).exists()).toBe(false)
  })
})

describe('SnmpCustomPropertyTab - currentTab handler', () => {
  beforeAll(() => {
    globalThis.tc = (k) => k
  })
  afterAll(() => {
    delete globalThis.tc
  })

  it('swaps to the tabular pane when CustomTabs emits update:modelValue', async () => {
    const wrapper = shallowMount(SnmpCustomPropertyTab, {
      props: { resourceId: 1 },
      global: { mocks: { $t: (k) => k, $tc: (k) => k } },
    })
    expect(wrapper.findComponent({ name: 'ScalarValuePropertyTab' }).exists()).toBe(true)
    await wrapper.findComponent({ name: 'CustomTabs' }).vm.$emit('update:modelValue', 'tabular')
    expect(wrapper.vm.currentTab).toBe('tabular')
    expect(wrapper.findComponent({ name: 'TabularPropertyValueTab' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'ScalarValuePropertyTab' }).exists()).toBe(false)
  })
})
