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

vi.mock('@components/baseline-attribute-component/baseline-attribute-component.vue', () => ({
  default: {
    name: 'BaselineAttributeComponent',
    props: ['modelValue', 'disabled'],
    template: '<div />',
  },
}))

import BaselineHistoryDrawer from '../../components/baseline/baseline-history-tab/baseline-history-drawer.vue'

describe('BaselineHistoryDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(BaselineHistoryDrawer, {
      props: { attributes: [], ...overrides },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(BaselineHistoryDrawer.name).toBe('BaselineHistoryDrawer')
  })

  it('renders FlotoDrawer', () => {
    const wrapper = wrap()
    expect(wrapper.findComponent({ name: 'FlotoDrawer' }).exists()).toBe(true)
  })

  it('initialises isDrawerOpen as false', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.isDrawerOpen).toBe(false)
  })

  it('handleDrawerHide sets isDrawerOpen to false', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.isDrawerOpen = true
    state.handleDrawerHide()
    expect(state.isDrawerOpen).toBe(false)
  })

  it('triggerAttribute emits trigger event', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.triggerAttribute()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('accepts attributes prop', () => {
    const attrs = [{ id: 1 }]
    const wrapper = wrap({ attributes: attrs })
    expect(wrapper.props('attributes')).toEqual(attrs)
  })

  it('accepts item prop', () => {
    const item = { id: 1, name: 'BL-001' }
    const wrapper = wrap({ item })
    expect(wrapper.props('item')).toEqual(item)
  })

  it('defaults attributes to empty array', () => {
    const wrapper = wrap()
    expect(wrapper.props('attributes')).toEqual([])
  })
})
