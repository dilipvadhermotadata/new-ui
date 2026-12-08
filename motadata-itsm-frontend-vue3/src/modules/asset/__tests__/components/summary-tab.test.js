/**
 * Test type: Component
 * Covers: modules/asset/components/baseline/summary-tab/summary-tab.vue
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

// vi.hoisted guarantees this initializes before the (also-hoisted) vi.mock
// factory below runs, avoiding a "cannot access before initialization" error.
const { mockVarianceRefresh } = vi.hoisted(() => ({ mockVarianceRefresh: vi.fn() }))

vi.mock('@/modules/asset/components/baseline/summary-tab/baseline-list.vue', () => ({
  default: {
    name: 'BaselineList',
    props: ['resourceId', 'resource', 'disabled'],
    emits: ['refresh', 'navigate-tab'],
    template: '<div class="stub-BaselineList" />',
  },
}))
vi.mock('@/modules/asset/components/baseline/summary-tab/variance-list.vue', () => ({
  default: {
    name: 'VarianceList',
    props: ['resourceId', 'resource', 'disabled'],
    emits: ['refresh', 'navigate-tab'],
    template: '<div class="stub-VarianceList" />',
    methods: { refresh: mockVarianceRefresh },
  },
}))

import SummaryTab from '@/modules/asset/components/baseline/summary-tab/summary-tab.vue'

function mountTab(props = {}) {
  return mount(SummaryTab, {
    props: { resourceId: 1, resource: { id: 1 }, ...props },
  })
}

describe('SummaryTab', () => {
  beforeEach(() => {
    mockVarianceRefresh.mockClear()
  })

  it('defaults disabled to false', () => {
    expect(SummaryTab.props.disabled.default).toBe(false)
  })

  it('forwards resourceId/resource/disabled to both lists', () => {
    const wrapper = mountTab({ resourceId: 7, resource: { id: 7 }, disabled: true })
    const baseline = wrapper.findComponent({ name: 'BaselineList' })
    const variance = wrapper.findComponent({ name: 'VarianceList' })
    expect(baseline.props('resourceId')).toBe(7)
    expect(baseline.props('disabled')).toBe(true)
    expect(variance.props('resourceId')).toBe(7)
    expect(variance.props('disabled')).toBe(true)
  })

  it('refreshes the variance list and re-emits refresh when BaselineList refreshes', () => {
    const wrapper = mountTab()
    wrapper.findComponent({ name: 'BaselineList' }).vm.$emit('refresh')
    expect(wrapper.emitted('refresh')).toHaveLength(1)
    expect(mockVarianceRefresh).toHaveBeenCalledTimes(1)
  })

  it('does not double-refresh the variance list when it emits its own refresh', () => {
    const wrapper = mountTab()
    wrapper.findComponent({ name: 'VarianceList' }).vm.$emit('refresh')
    expect(wrapper.emitted('refresh')).toHaveLength(1)
    expect(mockVarianceRefresh).not.toHaveBeenCalled()
  })

  it('forwards navigate-tab from BaselineList with its tabId/options', () => {
    const wrapper = mountTab()
    wrapper.findComponent({ name: 'BaselineList' }).vm.$emit('navigate-tab', 'relations', { x: 1 })
    expect(wrapper.emitted('navigate-tab')).toEqual([['relations', { x: 1 }]])
  })

  it('forwards navigate-tab from VarianceList with its tabId/options', () => {
    const wrapper = mountTab()
    wrapper.findComponent({ name: 'VarianceList' }).vm.$emit('navigate-tab', 'overview', undefined)
    expect(wrapper.emitted('navigate-tab')).toEqual([['overview', undefined]])
  })

  it('does not throw handleRefresh when the variance list ref has no refresh method', () => {
    const wrapper = mountTab()
    wrapper.vm.$.setupState.varianceListRef.value = {}
    expect(() => wrapper.findComponent({ name: 'BaselineList' }).vm.$emit('refresh')).not.toThrow()
    expect(wrapper.emitted('refresh')).toHaveLength(1)
  })
})
