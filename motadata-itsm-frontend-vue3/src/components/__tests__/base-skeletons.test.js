import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'

import CardSkeleton from '../_base-card-skeleton.vue'
import FormSkeleton from '../_base-form-skeleton.vue'

const stubs = {
  MRow: { name: 'MRow', template: '<div><slot /></div>' },
  MCol: { name: 'MCol', props: ['size'], template: '<div :data-size="size"><slot /></div>' },
}

// ── FlotoCardSkeleton ────────────────────────────────────────────────────────

const mountCard = (props = {}) => mount(CardSkeleton, { props, global: { stubs } })
const cards = (w) => w.findAll('.bordered')
const st = (w) => w.vm.$.setupState

describe('FlotoCardSkeleton — placeholder count', () => {
  it('draws nine cards by default', () => {
    expect(cards(mountCard())).toHaveLength(9)
  })

  it('draws exactly the number asked for', () => {
    expect(cards(mountCard({ cardCount: 3 }))).toHaveLength(3)
  })

  it('draws nothing for a zero count', () => {
    expect(cards(mountCard({ cardCount: 0 }))).toHaveLength(0)
  })

  it('lays cards out three to a row by default', () => {
    const inner = mountCard().findAllComponents({ name: 'MCol' }).slice(1)
    expect(inner[0].props('size')).toBe(4)
  })

  it('honours an explicit column size', () => {
    const inner = mountCard({ colSize: 6 }).findAllComponents({ name: 'MCol' }).slice(1)
    expect(inner[0].props('size')).toBe(6)
  })
})

describe('FlotoCardSkeleton — varied bone widths', () => {
  it('varies the title width so rows do not look mechanical', () => {
    const w = mountCard({ cardCount: 3 })
    const widths = w.findAll('.h-4').map((d) => d.attributes('style'))
    expect(new Set(widths).size).toBeGreaterThan(1)
  })

  it('walks the title widths in order', () => {
    const w = mountCard()
    expect(st(w).titleWidth(1)).toBe('70%')
    expect(st(w).titleWidth(2)).toBe('55%')
    expect(st(w).titleWidth(9)).toBe('58%')
  })

  it('wraps the title widths once past the ninth card', () => {
    const w = mountCard()
    expect(st(w).titleWidth(10)).toBe(st(w).titleWidth(1))
    expect(st(w).titleWidth(19)).toBe(st(w).titleWidth(1))
  })

  it('walks and wraps the subtitle widths the same way', () => {
    const w = mountCard()
    expect(st(w).subtitleWidth(1)).toBe('30px')
    expect(st(w).subtitleWidth(10)).toBe('30px')
  })

  it('gives every card an icon bone and three text bones', () => {
    const w = mountCard({ cardCount: 1 })
    expect(w.findAll('.skeleton-bone')).toHaveLength(4)
  })
})

// ── FlotoFormSkeleton ────────────────────────────────────────────────────────

const mountForm = (props = {}) => mount(FormSkeleton, { props })

describe('FlotoFormSkeleton — field layout', () => {
  it('mirrors a real form: full-width, half-width and textarea fields', () => {
    const w = mountForm()
    expect(st(w).fields.filter((f) => f.type === 'full')).toHaveLength(2)
    expect(st(w).fields.filter((f) => f.type === 'half')).toHaveLength(8)
    expect(st(w).fields.filter((f) => f.type === 'textarea')).toHaveLength(2)
  })

  it('renders one block per declared field', () => {
    const w = mountForm()
    expect(w.findAll('.mb-5')).toHaveLength(st(w).fields.length)
  })

  it('gives half-width fields a half-width container', () => {
    expect(mountForm().findAll('.w-1\\/2')).toHaveLength(8)
  })

  it('sizes each textarea from its own height', () => {
    const w = mountForm()
    const heights = st(w)
      .fields.filter((f) => f.type === 'textarea')
      .map((f) => f.height)
    expect(heights).toEqual(['120px', '64px'])
  })

  it('gives every field a label bone and an input bone', () => {
    const w = mountForm()
    expect(w.findAll('.h-3').length).toBeGreaterThanOrEqual(st(w).fields.length)
  })
})

describe('FlotoFormSkeleton — optional regions', () => {
  it('hides the link-asset row unless asked for', () => {
    expect(mountForm().find('.w-32').exists()).toBe(false)
  })

  it('shows two link placeholders when asked for', () => {
    expect(mountForm({ showLinkFields: true }).findAll('.w-32')).toHaveLength(2)
  })

  it('hides the suggestions panel unless asked for', () => {
    expect(mountForm().find('.border-l').exists()).toBe(false)
  })

  it('shows three suggestion rows when the panel is on', () => {
    const w = mountForm({ showRightPanel: true })
    expect(w.find('.border-l').exists()).toBe(true)
    expect(w.findAll('.h-2\\.5')).toHaveLength(3)
  })

  it('varies the suggestion widths and wraps them', () => {
    const w = mountForm({ showRightPanel: true })
    expect(st(w).suggestionWidth(1)).toBe('70%')
    expect(st(w).suggestionWidth(3)).toBe('60%')
    expect(st(w).suggestionWidth(4)).toBe('70%')
  })

  it('can show both optional regions at once', () => {
    const w = mountForm({ showLinkFields: true, showRightPanel: true })
    expect(w.findAll('.w-32')).toHaveLength(2)
    expect(w.find('.border-l').exists()).toBe(true)
  })
})
