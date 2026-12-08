import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'

import SectionCard from '../section-card.vue'

// The global MCard stub renders only the default slot, which would hide the
// header this component builds.
const MCard = {
  name: 'MCard',
  props: ['bordered'],
  template: '<div class="card"><div class="head"><slot name="header" /></div><slot /></div>',
}

const mountCard = (props = {}, slots = {}) =>
  mount(SectionCard, { props, slots, global: { stubs: { MCard } } })

describe('SectionCard — header', () => {
  it('renders no header when there is nothing to put in it', () => {
    expect(mountCard().find('.head').text()).toBe('')
  })

  it('renders the title', () => {
    expect(mountCard({ title: 'Notifications' }).text()).toContain('Notifications')
  })

  it('renders the description', () => {
    expect(mountCard({ description: 'How you are notified' }).text()).toContain(
      'How you are notified'
    )
  })

  it('renders title and description together', () => {
    const w = mountCard({ title: 'Notifications', description: 'How you are notified' })
    expect(w.text()).toContain('Notifications')
    expect(w.text()).toContain('How you are notified')
  })

  it('omits the description line when only a title is given', () => {
    const w = mountCard({ title: 'Notifications' })
    expect(w.find('.text-neutral-light').exists()).toBe(false)
  })

  it('omits the title line when only a description is given', () => {
    const w = mountCard({ description: 'Only this' })
    expect(w.find('.font-medium').exists()).toBe(false)
  })

  it('renders a header for a header-action alone, with no title or description', () => {
    const w = mountCard({}, { 'header-action': '<button class="act">Edit</button>' })
    expect(w.find('.act').exists()).toBe(true)
  })

  it('renders the header-action alongside a title', () => {
    const w = mountCard({ title: 'Notifications' }, { 'header-action': '<button class="act" />' })
    expect(w.text()).toContain('Notifications')
    expect(w.find('.act').exists()).toBe(true)
  })

  it('leaves the action slot out when the parent supplies none', () => {
    expect(mountCard({ title: 'Notifications' }).find('.shrink-0').exists()).toBe(false)
  })
})

describe('SectionCard — body', () => {
  it('renders the default slot', () => {
    expect(
      mountCard({}, { default: '<p class="content">body</p>' }).find('.content').exists()
    ).toBe(true)
  })

  it('wraps the body so the row-rhythm styles can target it', () => {
    expect(mountCard({}, { default: '<p />' }).find('.section-body').exists()).toBe(true)
  })

  it('renders a body even with no header', () => {
    const w = mountCard({}, { default: '<p class="content">body</p>' })
    expect(w.find('.content').exists()).toBe(true)
    expect(w.find('.head').text()).toBe('')
  })
})

describe('SectionCard — surface', () => {
  it('is borderless by default', () => {
    expect(mountCard().findComponent(MCard).props('bordered')).toBe(false)
  })

  it('takes a border when asked', () => {
    expect(mountCard({ bordered: true }).findComponent(MCard).props('bordered')).toBe(true)
  })

  it('sets no inline background, leaving the tinted default to css', () => {
    expect(mountCard().attributes('style')).toBeUndefined()
  })

  it('overrides the surface through a css variable when given a colour', () => {
    const w = mountCard({ backgroundColor: 'rgb(255, 0, 0)' })
    expect(w.attributes('style')).toContain('--section-card-bg')
    expect(w.attributes('style')).toContain('rgb(255, 0, 0)')
  })
})
