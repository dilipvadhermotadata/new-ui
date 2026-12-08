import { describe, it, expect } from 'vitest'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import AnalyticsCard from '../analytics-card.vue'

describe('analytics-tab/analytics-card.vue', () => {
  const factory = (props = {}, slots = {}) =>
    shallowMountWithPlugins(AnalyticsCard, {
      props: { icon: 'chart', title: 'Success', ...props },
      slots,
    })

  it('renders the title prop', () => {
    const wrapper = factory({ title: 'Global Summary' })
    expect(wrapper.text()).toContain('Global Summary')
  })

  it('renders default slot content (used to render the count/body)', () => {
    const wrapper = factory({}, { default: '<span class="count">42</span>' })
    expect(wrapper.find('.count').text()).toBe('42')
  })

  it('passes the icon prop through to the IconTile', () => {
    const wrapper = factory({ icon: 'server' })
    expect(wrapper.findComponent({ name: 'IconTile' }).props('icon')).toBe('server')
  })

  it('does not render FlotoAnchorLink when viewMoreTab is not provided', () => {
    const wrapper = factory()
    expect(wrapper.findComponent({ name: 'FlotoAnchorLink' }).exists()).toBe(false)
  })

  it('renders FlotoAnchorLink when viewMoreTab is provided', () => {
    const wrapper = factory({ viewMoreTab: 'summary' })
    expect(wrapper.findComponent({ name: 'FlotoAnchorLink' }).exists()).toBe(true)
  })

  it('emits view-more when the FlotoAnchorLink is clicked', async () => {
    const wrapper = factory({ viewMoreTab: 'summary' })
    const link = wrapper.findComponent({ name: 'FlotoAnchorLink' })
    await link.trigger('click')
    expect(wrapper.emitted('view-more')).toHaveLength(1)
  })

  it('sets the aria-label on the FlotoAnchorLink to the title', () => {
    const wrapper = factory({ title: 'Platform Summary', viewMoreTab: 'summary' })
    const link = wrapper.findComponent({ name: 'FlotoAnchorLink' })
    expect(link.attributes('aria-label')).toBe('Platform Summary')
  })

  it('renders the "view_more" label text (t mock returns the key)', () => {
    const wrapper = factory({ viewMoreTab: 'summary' })
    expect(wrapper.text()).toContain('view_more')
  })

  it('applies the icon accent color to the icon chip background/text', () => {
    const wrapper = factory({ color: 'rgb(1, 2, 3)' })
    expect(wrapper.findComponent({ name: 'IconTile' }).props('color')).toBe('rgb(1, 2, 3)')
  })

  it('defaults to the section card heading for titleSize "sm"', () => {
    const wrapper = factory()
    const titleEl = wrapper.findAll('span').find((el) => el.text() === 'Success')
    expect(titleEl.classes()).toContain('detail-title')
  })

  it('draws the header as a band above a padded body', () => {
    const wrapper = factory({}, { default: '<span class="count">42</span>' })
    const head = wrapper.find('.flex.items-center')
    // The band inset is the shared token, so it moves with every other section card.
    expect(head.classes()).toEqual(
      expect.arrayContaining(['border-b', 'p-[var(--detail-card-head-padding)]'])
    )
    expect(head.find('.count').exists()).toBe(false)
    expect(wrapper.find('.count').element.parentElement.classList.contains('pb-5')).toBe(true)
  })

  // One heading ramp across every banded card; "lg" no longer bumps the size.
  it('keeps the section card heading for titleSize "lg"', () => {
    const wrapper = factory({ titleSize: 'lg' })
    const titleEl = wrapper.findAll('span').find((el) => el.text() === 'Success')
    expect(titleEl.classes()).toContain('detail-title')
    expect(titleEl.classes()).not.toContain('text-title')
  })

  it('drops the header gradient and hairline when banded is off, keeping the inset', () => {
    const head = (props) => factory(props).find('.flex.items-center')
    expect(head({}).classes()).toEqual(
      expect.arrayContaining(['border-b', 'bg-[image:var(--detail-card-head-bg)]'])
    )
    const plain = head({ banded: false })
    expect(plain.classes()).not.toContain('bg-[image:var(--detail-card-head-bg)]')
    expect(plain.classes()).not.toContain('border-b')
    expect(plain.classes()).toContain('p-[var(--detail-card-head-padding)]')
  })

  // A `none` body carries its own top margin, so it gets the smaller inset.
  it('pads the body fully only when a headSpacing is asked for', () => {
    const bodyClasses = (props) =>
      factory(props, { default: '<span class="count">42</span>' }).find('.count').element
        .parentElement.classList
    expect(bodyClasses({ headSpacing: 'md' }).contains('pt-5')).toBe(true)
    expect(bodyClasses({}).contains('pt-2')).toBe(true)
    expect(factory({ headSpacing: 'md' }).find('.flex.items-center').classes()).not.toContain(
      'mb-4'
    )
  })
})
