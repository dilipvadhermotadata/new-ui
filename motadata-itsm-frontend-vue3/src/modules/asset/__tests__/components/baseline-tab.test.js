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

vi.mock('../../components/propery-component-list/property-component-provider.vue', () => ({
  default: { name: 'PropertyComponentProvider', template: '<div><slot /></div>' },
}))

vi.mock('../../components/baseline/summary-tab/summary-tab.vue', () => ({
  default: {
    name: 'SummaryTab',
    props: ['resourceId', 'resource', 'disabled'],
    template: '<div />',
  },
}))

import BaselineTab from '../../components/baseline/baseline-tab.vue'

describe('BaselineTab', () => {
  const defaultProps = {
    resourceId: 10,
    resource: { id: 10, name: 'TestAsset' },
    disabled: false,
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(BaselineTab, {
      props: { ...defaultProps, ...overrides },
      global: { renderStubDefaultSlot: true },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(BaselineTab.name).toBe('BaselineTab')
  })

  it('renders PropertyComponentProvider', () => {
    const wrapper = wrap()
    expect(wrapper.findComponent({ name: 'PropertyComponentProvider' }).exists()).toBe(true)
  })

  it('renders SummaryTab component', () => {
    const wrapper = wrap()
    expect(wrapper.findComponent({ name: 'SummaryTab' }).exists()).toBe(true)
  })

  it('renders no sub-tab rail', () => {
    const wrapper = wrap()
    expect(wrapper.findComponent({ name: 'MTab' }).exists()).toBe(false)
  })

  it('passes resourceId to SummaryTab', () => {
    const wrapper = wrap({ resourceId: 42 })
    expect(wrapper.findComponent({ name: 'SummaryTab' }).props('resourceId')).toBe(42)
  })

  it('passes resource to SummaryTab', () => {
    const resource = { id: 99, name: 'Asset99' }
    const wrapper = wrap({ resource })
    expect(wrapper.findComponent({ name: 'SummaryTab' }).props('resource')).toEqual(resource)
  })

  it('passes disabled to SummaryTab', () => {
    const wrapper = wrap({ disabled: true })
    expect(wrapper.findComponent({ name: 'SummaryTab' }).props('disabled')).toBe(true)
  })

  it('emits refresh when SummaryTab emits refresh', async () => {
    const wrapper = wrap()
    await wrapper.findComponent({ name: 'SummaryTab' }).vm.$emit('refresh')
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  it('forwards navigate-tab emitted by SummaryTab with tabId and options', async () => {
    const wrapper = wrap()
    await wrapper
      .findComponent({ name: 'SummaryTab' })
      .vm.$emit('navigate-tab', 'history', { type: 'variance' })
    expect(wrapper.emitted('navigate-tab')).toBeTruthy()
    expect(wrapper.emitted('navigate-tab')[0]).toEqual(['history', { type: 'variance' }])
  })
})
