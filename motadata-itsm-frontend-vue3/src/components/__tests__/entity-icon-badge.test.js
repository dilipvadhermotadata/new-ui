import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import EntityIconBadge from '../entity-icon-badge.vue'

const FlotoDot = {
  props: ['bg', 'size'],
  template: '<i class="dot" :data-bg="bg" :data-size="size" />',
}
const CustomIcon = {
  props: ['name', 'size'],
  template: '<b class="icon" :data-name="name" :data-size="size" />',
}

const mountBadge = (props = {}, slots = {}) =>
  mount(EntityIconBadge, {
    props,
    slots,
    global: { stubs: { FlotoDot: false, CustomIcon: false }, components: { FlotoDot } },
  })

describe('EntityIconBadge', () => {
  it('defaults to the large 40px tile', () => {
    expect(mountBadge().classes()).toEqual(expect.arrayContaining(['w-10', 'h-10']))
  })

  it.each([
    ['md', 'w-7'],
    ['sm', 'w-6'],
  ])('sizes the %s tile', (size, cls) => {
    expect(mountBadge({ size }).classes()).toContain(cls)
  })

  it('falls back to the large tile for an unknown size', () => {
    expect(mountBadge({ size: 'xl' }).classes()).toContain('w-10')
  })

  it('renders the icon at the tile size unless iconSize overrides it', () => {
    const w = mountBadge({ icon: 'windows', size: 'md' })
    const icon = w.findComponent({ name: 'CustomIcon' })
    expect(icon.props('name')).toBe('windows')
    expect(icon.props('size')).toBe('md')
    const sized = mountBadge({ icon: 'windows', size: 'lg', iconSize: 'sm' })
    expect(sized.findComponent({ name: 'CustomIcon' }).props('size')).toBe('sm')
  })

  it('lets the default slot replace the icon', () => {
    const w = mountBadge({ icon: 'windows' }, { default: '<em class="custom" />' })
    expect(w.find('.custom').exists()).toBe(true)
    expect(w.findComponent({ name: 'CustomIcon' }).exists()).toBe(false)
  })

  it('shows the status dot at 10px by default only when a colour is given', () => {
    expect(mountBadge().findComponent(FlotoDot).exists()).toBe(false)
    const dot = mountBadge({ statusColor: 'red' }).findComponent(FlotoDot)
    expect(dot.props('bg')).toBe('red')
    expect(dot.props('size')).toBe(10)
    expect(
      mountBadge({ statusColor: 'red', dotSize: 14 }).findComponent(FlotoDot).props('size')
    ).toBe(14)
  })
})
