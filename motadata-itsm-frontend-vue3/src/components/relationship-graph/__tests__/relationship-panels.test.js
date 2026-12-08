import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import RelationshipPanels from '../relationship-panels.vue'

const LEGEND = [
  { id: 'asset', colour: 'var(--relationship-node-asset)', labelKey: 'assets' },
  { id: 'ci', colour: 'var(--relationship-node-ci)', labelKey: 'ci' },
]

// The global MTooltip stub renders only its default slot, which would drop
// every control the component puts in #trigger.
const STUBS = {
  MTooltip: {
    name: 'MTooltip',
    template: '<div class="stub-MTooltip"><slot name="trigger" /><slot /></div>',
  },
  MIcon: { name: 'MIcon', template: '<i />' },
}

const mountPanels = (props = {}) =>
  mount(RelationshipPanels, {
    props: { legend: LEGEND, ...props },
    slots: { minimap: '<div class="fake-minimap" />' },
    global: { stubs: STUBS },
  })

// Reads what v-show actually sets. isVisible() walks ancestors and misreports
// on a tree that was never attached to the document.
const isHidden = (w, selector) =>
  (w.find(selector).attributes('style') || '').includes('display: none')

describe('RelationshipPanels', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mountPanels().exists()).toBe(true)
  })

  it('has the expected component name', () => {
    expect(RelationshipPanels.name).toBe('RelationshipPanels')
  })

  describe('legend', () => {
    it('is closed by default', () => {
      expect(mountPanels().find('.relationship-panels__legend').exists()).toBe(false)
    })

    it('renders one row per legend entry when open', () => {
      expect(mountPanels({ legendOpen: true }).findAll('.relationship-panels__row')).toHaveLength(2)
    })

    it('renders nothing when the legend is empty', () => {
      expect(
        mountPanels({ legendOpen: true, legend: [] }).findAll('.relationship-panels__row')
      ).toHaveLength(0)
    })

    it('translates each label through its key', () => {
      expect(mountPanels({ legendOpen: true }).text()).toContain('assets')
    })

    it('tints both the swatch fill and border from the entry colour token', () => {
      const style = mountPanels({ legendOpen: true })
        .find('.relationship-panels__swatch')
        .attributes('style')
      expect(style).toContain('var(--relationship-node-asset)')
      expect(style).toContain('color-mix')
    })

    it('asks the host to close from its own close key', async () => {
      const w = mountPanels({ legendOpen: true })
      await w.find('.relationship-panels__close').trigger('click')
      expect(w.emitted('update:legendOpen')[0]).toEqual([false])
    })
  })

  describe('tabs', () => {
    it('renders one tab per panel', () => {
      expect(mountPanels().findAll('.relationship-panels__tab')).toHaveLength(2)
    })

    it('marks each open panel', () => {
      expect(mountPanels().findAll('.relationship-panels__tab--on')).toHaveLength(1)
      expect(
        mountPanels({ legendOpen: true, minimapOpen: true }).findAll(
          '.relationship-panels__tab--on'
        )
      ).toHaveLength(2)
    })

    // The host owns both flags so the L / M shortcuts can drive the same state.
    it('emits a toggle for its panel rather than switching on its own', async () => {
      const w = mountPanels({ legendOpen: false, minimapOpen: true })
      const [legendTab, minimapTab] = w.findAll('.relationship-panels__tab')
      await legendTab.trigger('click')
      expect(w.emitted('update:legendOpen')[0]).toEqual([true])
      await minimapTab.trigger('click')
      expect(w.emitted('update:minimapOpen')[0]).toEqual([false])
      expect(w.find('.relationship-panels__legend').exists()).toBe(false)
      expect(isHidden(w, '.relationship-panels__card')).toBe(false)
    })
  })

  describe('minimap card', () => {
    it('is open by default', () => {
      expect(isHidden(mountPanels(), '.relationship-panels__card')).toBe(false)
    })

    it('hides its body when collapsed and reopens on a second click', async () => {
      const w = mountPanels()
      await w.find('.relationship-panels__collapse').trigger('click')
      expect(isHidden(w, '.relationship-panels__body')).toBe(true)
      await w.find('.relationship-panels__collapse').trigger('click')
      expect(isHidden(w, '.relationship-panels__body')).toBe(false)
    })

    it('renders the host-provided minimap', () => {
      expect(mountPanels().find('.fake-minimap').exists()).toBe(true)
    })

    // v-show, not v-if: unmounting the minimap loses the registration Vue Flow
    // needs to track the viewport.
    it('keeps the minimap mounted while its card is closed', () => {
      const w = mountPanels({ minimapOpen: false })
      expect(isHidden(w, '.relationship-panels__card')).toBe(true)
      expect(w.find('.fake-minimap').exists()).toBe(true)
    })

    it('keeps the minimap mounted while the card is collapsed', async () => {
      const w = mountPanels()
      await w.find('.relationship-panels__collapse').trigger('click')
      expect(w.find('.fake-minimap').exists()).toBe(true)
    })
  })
})
