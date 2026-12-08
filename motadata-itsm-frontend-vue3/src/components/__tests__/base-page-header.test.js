import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import FlotoPageHeader from '../_base-page-header.vue'

describe('FlotoPageHeader', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const factory = (props = {}, slots = {}) =>
    shallowMount(FlotoPageHeader, { props, slots })

  it('renders without errors', () => {
    const wrapper = factory()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = factory()
    expect(wrapper.props('backLink')).toBeUndefined()
    expect(wrapper.props('title')).toBeUndefined()
    expect(wrapper.props('useDivider')).toBe(false)
    expect(wrapper.props('isAdditionalInfoExpanded')).toBe(false)
    expect(wrapper.props('usePadding')).toBe(true)
  })

  it('shows title text', () => {
    const wrapper = factory({ title: 'My Page Title' })
    expect(wrapper.text()).toContain('My Page Title')
  })

  it('trimmedTitle truncates title longer than 100 characters', () => {
    const longTitle = 'A'.repeat(150)
    const wrapper = factory({ title: longTitle })
    expect(wrapper.vm.trimmedTitle).toBe('A'.repeat(100) + '...')
  })

  it('trimmedTitle passes short title through unchanged', () => {
    const wrapper = factory({ title: 'Short Title' })
    expect(wrapper.vm.trimmedTitle).toBe('Short Title')
  })

  it('trimmedTitle handles undefined title', () => {
    const wrapper = factory()
    expect(wrapper.vm.trimmedTitle).toBeUndefined()
  })

  it('shows FlotoBackButton when backLink is provided', () => {
    const wrapper = factory({ backLink: '/dashboard' })
    expect(wrapper.find('.stub-FlotoBackButton').exists()).toBe(true)
  })

  it('does not show FlotoBackButton when backLink is not provided', () => {
    const wrapper = factory()
    expect(wrapper.find('.stub-FlotoBackButton').exists()).toBe(false)
  })

  it('shows MDivider when useDivider is true', () => {
    const wrapper = factory({ useDivider: true })
    expect(wrapper.find('.stub-MDivider').exists()).toBe(true)
  })

  it('does not show MDivider when useDivider is false', () => {
    const wrapper = factory({ useDivider: false })
    expect(wrapper.find('.stub-MDivider').exists()).toBe(false)
  })

  it('applies px-0 class when usePadding is false', () => {
    const wrapper = factory({ usePadding: false })
    const col = wrapper.find('.p-3')
    expect(col.classes()).toContain('px-0')
  })

  it('does not apply px-0 class when usePadding is true', () => {
    const wrapper = factory({ usePadding: true })
    const col = wrapper.find('.p-3')
    expect(col.classes()).not.toContain('px-0')
  })

  it('hasDefaultSlot is true when default slot is provided', () => {
    const wrapper = factory({}, { default: '<p>Content</p>' })
    expect(wrapper.vm.hasDefaultSlot).toBe(true)
  })

  it('hasDefaultSlot is false when no default slot is provided', () => {
    const wrapper = factory()
    expect(wrapper.vm.hasDefaultSlot).toBe(false)
  })

  it('renders default slot content', () => {
    const wrapper = factory({}, { default: '<p>Slot Content</p>' })
    expect(wrapper.text()).toContain('Slot Content')
  })

  it('renders before-title slot', () => {
    const wrapper = factory({}, { 'before-title': '<span>Before</span>' })
    expect(wrapper.text()).toContain('Before')
  })

  it('renders title-append slot', () => {
    const wrapper = factory({}, { 'title-append': '<span>Appended</span>' })
    expect(wrapper.text()).toContain('Appended')
  })

  it('renders after-title slot', () => {
    const wrapper = factory({}, { 'after-title': '<span>After</span>' })
    expect(wrapper.text()).toContain('After')
  })
})
