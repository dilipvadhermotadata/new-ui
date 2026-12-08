import { describe, it, expect, vi, beforeEach } from 'vitest'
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

vi.mock('../../components/baseline/summary-tab/baseline-list.vue', () => ({
  default: {
    name: 'BaselineList',
    props: ['resourceId', 'resource', 'disabled'],
    template: '<div />',
  },
}))

vi.mock('../../components/baseline/summary-tab/variance-list.vue', () => ({
  default: {
    name: 'VarianceList',
    props: ['resourceId', 'resource', 'disabled'],
    template: '<div />',
    methods: { refresh: vi.fn() },
  },
}))

import SummaryTab from '../../components/baseline/summary-tab/summary-tab.vue'

describe('SummaryTab', () => {
  const defaultProps = {
    resourceId: 10,
    resource: { id: 10, name: 'TestAsset' },
    disabled: false,
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(SummaryTab, { props: { ...defaultProps, ...overrides } })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(SummaryTab.name).toBe('SummaryTab')
  })

  it('renders BaselineList component', () => {
    const wrapper = wrap()
    expect(wrapper.findComponent({ name: 'BaselineList' }).exists()).toBe(true)
  })

  it('renders VarianceList component', () => {
    const wrapper = wrap()
    expect(wrapper.findComponent({ name: 'VarianceList' }).exists()).toBe(true)
  })

  it('passes resourceId to BaselineList', () => {
    const wrapper = wrap({ resourceId: 55 })
    const list = wrapper.findComponent({ name: 'BaselineList' })
    expect(list.props('resourceId')).toBe(55)
  })

  it('passes resource to VarianceList', () => {
    const resource = { id: 99, name: 'Asset99' }
    const wrapper = wrap({ resource })
    const list = wrapper.findComponent({ name: 'VarianceList' })
    expect(list.props('resource')).toEqual(resource)
  })

  it('passes disabled to both child components', () => {
    const wrapper = wrap({ disabled: true })
    expect(wrapper.findComponent({ name: 'BaselineList' }).props('disabled')).toBe(true)
    expect(wrapper.findComponent({ name: 'VarianceList' }).props('disabled')).toBe(true)
  })

  it('emits refresh when BaselineList emits refresh', async () => {
    const wrapper = wrap()
    await wrapper.findComponent({ name: 'BaselineList' }).vm.$emit('refresh')
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  it('emits refresh when VarianceList emits refresh', async () => {
    const wrapper = wrap()
    await wrapper.findComponent({ name: 'VarianceList' }).vm.$emit('refresh')
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  it('initialises varianceListRef', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.varianceListRef).toBeDefined()
  })

  it('handleRefresh emits refresh and calls variance refresh', async () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const mockRefresh = vi.fn()
    state.varianceListRef = { refresh: mockRefresh }
    state.handleRefresh()
    expect(wrapper.emitted('refresh')).toBeTruthy()
    expect(mockRefresh).toHaveBeenCalled()
  })
})
