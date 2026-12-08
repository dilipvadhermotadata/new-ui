import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import IconTile from '../icon-tile.vue'

const stubs = {
  MIcon: { name: 'MIcon', template: '<i class="stub-MIcon" />', props: ['name', 'size'] },
}

const mountTile = (props = {}, slots = {}) => mount(IconTile, { props, slots, global: { stubs } })

const style = (wrapper) => wrapper.attributes('style') || ''

describe('IconTile', () => {
  it('renders the icon through MIcon at the requested size', () => {
    const wrapper = mountTile({ icon: 'package', iconSize: 'sm' })
    const icon = wrapper.findComponent({ name: 'MIcon' })
    expect(icon.props('name')).toBe('package')
    expect(icon.props('size')).toBe('sm')
  })

  it('renders no icon when the icon prop is omitted and no slot is given', () => {
    expect(mountTile().findComponent({ name: 'MIcon' }).exists()).toBe(false)
  })

  it('renders default slot content instead of MIcon', () => {
    const wrapper = mountTile({ icon: 'package' }, { default: '<svg class="custom" />' })
    expect(wrapper.find('.custom').exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'MIcon' }).exists()).toBe(false)
  })

  describe('box', () => {
    it('defaults to a 28px square with an 8px radius', () => {
      const s = style(mountTile())
      expect(s).toContain('width: 28px')
      expect(s).toContain('height: 28px')
      expect(s).toContain('border-radius: 8px')
    })

    it('takes a numeric size and radius as px', () => {
      const s = style(mountTile({ size: 40, radius: 10 }))
      expect(s).toContain('width: 40px')
      expect(s).toContain('height: 40px')
      expect(s).toContain('border-radius: 10px')
    })

    it('passes a CSS length or var through untouched', () => {
      expect(style(mountTile({ radius: 'var(--sv2-card-radius)' }))).toContain(
        'border-radius: var(--sv2-card-radius)'
      )
    })

    it('renders a circle for radius "full"', () => {
      expect(style(mountTile({ radius: 'full' }))).toContain('border-radius: 9999px')
    })

    it('sets no width/height for size "auto", so the caller\'s padding sizes it', () => {
      const s = style(mountTile({ size: 'auto' }))
      expect(s).not.toContain('width')
      expect(s).not.toContain('height')
      expect(s).toContain('border-radius')
    })
  })

  describe('tones', () => {
    it('defaults to the brand ramp with its flat faded fill', () => {
      const s = style(mountTile())
      expect(s).toContain('color: var(--primary)')
      expect(s).toContain('background: var(--primary-faded-bg)')
    })

    it('tints a semantic tone at 10% of its own accent', () => {
      const s = style(mountTile({ tone: 'success' }))
      expect(s).toContain('color: var(--secondary-green)')
      expect(s).toContain('color-mix(in srgb, var(--secondary-green) 10%, transparent)')
    })

    it('uses a flat token for the neutral ramp rather than a tint', () => {
      const s = style(mountTile({ tone: 'neutral' }))
      expect(s).toContain('color: var(--neutral-regular)')
      expect(s).toContain('background: var(--neutral-lightest)')
      expect(s).not.toContain('color-mix')
    })

    it('falls back to the brand ramp for an unrecognised tone', () => {
      const s = style(mountTile({ tone: 'nope' }))
      expect(s).toContain('color: var(--primary)')
      expect(s).toContain('background: var(--primary-faded-bg)')
    })

    it('sets neither colour nor background for tone "none", leaving them to the caller', () => {
      const s = style(mountTile({ tone: 'none' }))
      expect(s).not.toContain('color')
      expect(s).not.toContain('background')
      expect(s).toContain('border-radius')
    })
  })

  describe('arbitrary colour', () => {
    it('tints the given colour at the default 10% and uses it for the glyph', () => {
      const s = style(mountTile({ color: 'rgb(1, 2, 3)' }))
      expect(s).toContain('color: rgb(1, 2, 3)')
      expect(s).toContain('color-mix(in srgb, rgb(1, 2, 3) 10%, transparent)')
    })

    it('honours a custom alpha', () => {
      expect(style(mountTile({ color: 'var(--secondary-orange)', alpha: 0.16 }))).toContain(
        'color-mix(in srgb, var(--secondary-orange) 16%, transparent)'
      )
    })

    it('overrides the tone', () => {
      const s = style(mountTile({ tone: 'success', color: 'var(--page-link-color)' }))
      expect(s).toContain('color: var(--page-link-color)')
      expect(s).not.toContain('secondary-green')
    })
  })
})
