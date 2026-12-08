import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'

import DetailSkeleton from '@/components/_base-detail-skeleton.vue'

describe('FlotoDetailSkeleton', () => {
  const wrap = (props = {}) => mount(DetailSkeleton, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('renders sidebar by default', () => {
    const w = wrap()
    // Default showSidebar=true
    expect(w.props('showSidebar')).toBe(true)
    // Sidebar div has fixed width 260px
    expect(w.html()).toContain('260px')
  })

  it('hides sidebar when showSidebar false', () => {
    const w = wrap({ showSidebar: false })
    expect(w.html()).not.toContain('260px')
  })

  it('renders correct default tab count of 7', () => {
    const w = wrap()
    expect(w.props('tabs')).toBe(7)
  })

  it('renders custom tab count', () => {
    const w = wrap({ tabs: 3 })
    expect(w.props('tabs')).toBe(3)
  })

  it('renders fieldCount default of 6', () => {
    const w = wrap()
    expect(w.props('fieldCount')).toBe(6)
  })

  it('renders sidebarFields default of 11', () => {
    const w = wrap()
    expect(w.props('sidebarFields')).toBe(11)
  })

  it('renders tabContentItems default of 4', () => {
    const w = wrap()
    expect(w.props('tabContentItems')).toBe(4)
  })

  it('fieldLabelWidth returns expected widths', () => {
    const w = wrap()
    const state = w.vm.$.setupState
    expect(state.fieldLabelWidth(1)).toBe('40px')
    expect(state.fieldLabelWidth(2)).toBe('44px')
    expect(state.fieldLabelWidth(7)).toBe('40px') // wraps
  })

  it('fieldValueWidth returns expected widths', () => {
    const state = wrap().vm.$.setupState
    expect(state.fieldValueWidth(1)).toBe('36px')
    expect(state.fieldValueWidth(3)).toBe('72px')
  })

  it('tabWidth returns correct class', () => {
    const state = wrap().vm.$.setupState
    expect(state.tabWidth(1)).toBe('w-10')
    expect(state.tabWidth(3)).toBe('w-16')
    expect(state.tabWidth(7)).toBe('w-20')
  })

  it('sidebarLabelWidth returns correct widths', () => {
    const state = wrap().vm.$.setupState
    expect(state.sidebarLabelWidth(1)).toBe('56px')
    expect(state.sidebarLabelWidth(8)).toBe('120px')
  })

  it('sidebarValueWidth returns correct widths', () => {
    const state = wrap().vm.$.setupState
    expect(state.sidebarValueWidth(1)).toBe('44px')
    expect(state.sidebarValueWidth(3)).toBe('100px')
  })

  it('activityNameWidth returns correct widths', () => {
    const state = wrap().vm.$.setupState
    expect(state.activityNameWidth(1)).toBe('64px')
    expect(state.activityNameWidth(2)).toBe('80px')
  })

  it('activityLineWidth returns correct widths per line', () => {
    const state = wrap().vm.$.setupState
    expect(state.activityLineWidth(1, 1)).toBe('90%')
    expect(state.activityLineWidth(1, 2)).toBe('60%')
    expect(state.activityLineWidth(2, 1)).toBe('75%')
  })

  it('renders skeleton bones', () => {
    const w = wrap()
    const bones = w.findAll('.skeleton-bone')
    expect(bones.length).toBeGreaterThan(0)
  })

  it('renders with minimum tabs', () => {
    const w = wrap({ tabs: 1, fieldCount: 1, sidebarFields: 1, tabContentItems: 1 })
    expect(w.exists()).toBe(true)
  })
})
