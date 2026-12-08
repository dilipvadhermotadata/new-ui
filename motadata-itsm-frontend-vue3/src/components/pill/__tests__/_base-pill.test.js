import { describe, it, expect } from 'vitest'
import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import BasePill from '../_base-pill.vue'

describe('BasePill (_base-pill.vue)', () => {
  it('renders its label as a neutral chip by default', () => {
    const w = mountWithPlugins(BasePill, { props: { label: 'Draft' } })
    expect(w.text()).toContain('Draft')
    expect(w.find('.floto-pill--neutral').exists()).toBe(true)
  })

  it('shows an accent dot only for a neutral pill with dot + colour', () => {
    const without = mountWithPlugins(BasePill, { props: { label: 'X', dot: true } })
    expect(without.find('.floto-pill__dot').exists()).toBe(false)

    const withDot = mountWithPlugins(BasePill, {
      props: { label: 'X', dot: true, color: '#3d8bd0' },
    })
    const dot = withDot.find('.floto-pill__dot')
    expect(dot.exists()).toBe(true)
    expect(dot.attributes('style')).toContain('background-color')
  })

  it('background pill paints an inline colour over a tinted background', () => {
    const w = mountWithPlugins(BasePill, {
      props: { label: 'Is True', background: true, color: '#16a34a' },
    })
    expect(w.find('.floto-pill--filled').exists()).toBe(true)
    const style = w.find('.floto-pill').attributes('style') || ''
    expect(style).toContain('color')
    expect(style).toContain('linear-gradient')
  })

  it('applies the selected and truncate modifiers', () => {
    const w = mountWithPlugins(BasePill, { props: { label: 'X', selected: true, truncate: true } })
    expect(w.find('.floto-pill--selected').exists()).toBe(true)
    expect(w.find('.floto-pill--truncate').exists()).toBe(true)
  })

  it('applies the accent variant only on a neutral pill', () => {
    const neutral = mountWithPlugins(BasePill, { props: { label: 'Planning', accent: true } })
    expect(neutral.find('.floto-pill--accent').exists()).toBe(true)

    const filled = mountWithPlugins(BasePill, {
      props: { label: 'Planning', accent: true, background: true, color: '#16a34a' },
    })
    expect(filled.find('.floto-pill--accent').exists()).toBe(false)
  })

  it('renders slot content over the label prop', () => {
    const w = mountWithPlugins(BasePill, {
      props: { label: 'fallback' },
      slots: { default: 'slotted' },
    })
    expect(w.text()).toContain('slotted')
    expect(w.text()).not.toContain('fallback')
  })
})
