import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import DetailCardHeader from '../detail-card-header.vue'

const MTooltip = {
  props: ['disabled'],
  template: '<div class="stub-tip"><slot name="trigger" /><span class="tip"><slot /></span></div>',
}
const MIcon = { props: ['name', 'size'], template: '<i class="icon" :data-name="name" />' }
const MTag = {
  props: ['variant'],
  template: '<span class="tag" :data-variant="variant"><slot /></span>',
}

const mountHeader = (props = {}) =>
  mount(DetailCardHeader, {
    props,
    global: { stubs: { MTooltip, MIcon, MTag } },
  })

describe('DetailCardHeader', () => {
  it('shows the title and repeats it in a tooltip so a truncated one stays readable', () => {
    const w = mountHeader({ title: 'A very long approval title' })
    expect(w.find('.dc-head__title').text()).toBe('A very long approval title')
    expect(w.find('.tip').text()).toBe('A very long approval title')
    expect(w.findComponent(MTooltip).props('disabled')).toBe(false)
  })

  it('disables the tooltip when there is no title', () => {
    expect(mountHeader().findComponent(MTooltip).props('disabled')).toBe(true)
  })

  it('renders icon, pill, subtitle and count only when provided', () => {
    const bare = mountHeader({ title: 't' })
    for (const cls of [
      '.dc-head__icon',
      '.dc-head__pill',
      '.dc-head__subtitle',
      '.dc-head__count',
      '.dc-head__status',
    ]) {
      expect(bare.find(cls).exists()).toBe(false)
    }
    const full = mountHeader({
      title: 't',
      icon: 'lucide-check',
      pill: 'TA-1',
      subtitle: 'Created by X',
      count: 0,
      status: { text: 'Open', tone: 'success' },
    })
    expect(full.find('.dc-head__icon').attributes('data-name')).toBe('lucide-check')
    expect(full.find('.dc-head__pill').text()).toBe('TA-1')
    expect(full.find('.dc-head__subtitle').text()).toBe('Created by X')
    expect(full.find('.dc-head__count').text()).toBe('0')
    expect(full.find('.dc-head__status').text()).toBe('Open')
    expect(full.find('.dc-head__status').attributes('data-variant')).toBe('success')
  })

  it('stacks the title over the subtitle only for the stacked placement', () => {
    expect(mountHeader({ title: 't' }).find('.dc-head__text').classes()).toContain('items-baseline')
    const stacked = mountHeader({ title: 't', titlePlacement: 'stacked' }).find('.dc-head__text')
    expect(stacked.classes()).toContain('flex-col')
    expect(stacked.classes()).not.toContain('items-baseline')
  })
})
