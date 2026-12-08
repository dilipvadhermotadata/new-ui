import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

const { prefs } = vi.hoisted(() => ({ prefs: {} }))

vi.mock('@/state/preference/helpers', async () => {
  const { ref } = await import('vue')
  prefs.theme = ref(undefined)
  return { usePreferenceComputed: vi.fn(() => prefs) }
})

import DefaultBanner from '../default-banner.vue'

const factory = () => mount(DefaultBanner)

// The two theme variants are distinguished by their gradient ids: L* for the
// light monochrome graph, D* for the dark navy one.
const isLightGraph = (w) => w.html().includes('url(#Lbg)')
const isDarkGraph = (w) => w.html().includes('url(#Dbg)')

describe('DefaultBanner', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Re-created rather than reset, because one case below drops the ref
    // entirely to cover the optional-chaining path.
    prefs.theme = ref(undefined)
  })

  describe('rendering', () => {
    it('mounts without error', () => {
      expect(factory().exists()).toBe(true)
    })

    it('is named DefaultBanner', () => {
      expect(DefaultBanner.name).toBe('DefaultBanner')
    })

    it('renders a single banner root', () => {
      expect(factory().findAll('.default-banner')).toHaveLength(1)
    })

    it('hides the decorative banner from assistive technology', () => {
      expect(factory().find('.default-banner').attributes('aria-hidden')).toBe('true')
    })

    it('renders exactly one graph at a time', () => {
      expect(factory().findAll('.default-banner__svg')).toHaveLength(1)
    })

    it('renders the shared icon symbol sheet alongside the graph', () => {
      expect(factory().find('.default-banner__symbols').exists()).toBe(true)
    })

    it('defines every icon symbol the nodes reference', () => {
      const html = factory().html()
      ;['dbPerson', 'dbIncident', 'dbCheck', 'dbChat', 'dbGear', 'dbTicket', 'dbService'].forEach(
        (id) => expect(html).toContain(`id="${id}"`)
      )
    })

    it('wraps the node graph in a dimmed artwork layer', () => {
      expect(factory().find('.default-banner__art').exists()).toBe(true)
    })
  })

  describe('theme variant', () => {
    it('renders the light monochrome graph when no theme is set', () => {
      prefs.theme.value = undefined
      const wrapper = factory()
      expect(isLightGraph(wrapper)).toBe(true)
      expect(isDarkGraph(wrapper)).toBe(false)
    })

    it('renders the light graph for an explicit light theme', () => {
      prefs.theme.value = 'light_theme'
      expect(isLightGraph(factory())).toBe(true)
    })

    it('renders the dark navy graph for the dark theme', () => {
      prefs.theme.value = 'dark_theme'
      const wrapper = factory()
      expect(isDarkGraph(wrapper)).toBe(true)
      expect(isLightGraph(wrapper)).toBe(false)
    })

    it('treats any other theme value as light', () => {
      prefs.theme.value = 'some_other_theme'
      expect(isLightGraph(factory())).toBe(true)
    })

    it('swaps the graph reactively when the theme changes', async () => {
      const wrapper = factory()
      expect(isLightGraph(wrapper)).toBe(true)
      prefs.theme.value = 'dark_theme'
      await wrapper.vm.$nextTick()
      expect(isDarkGraph(wrapper)).toBe(true)
      expect(isLightGraph(wrapper)).toBe(false)
    })

    it('survives the preference helper returning no theme at all', () => {
      prefs.theme = undefined
      const wrapper = factory()
      expect(wrapper.exists()).toBe(true)
      expect(isLightGraph(wrapper)).toBe(true)
    })
  })

  describe('graph structure', () => {
    it('keeps the same viewBox across both themes', () => {
      prefs.theme.value = 'light_theme'
      expect(factory().find('.default-banner__svg').attributes('viewBox')).toBe('0 0 1440 300')
      prefs.theme.value = 'dark_theme'
      expect(factory().find('.default-banner__svg').attributes('viewBox')).toBe('0 0 1440 300')
    })

    it('slices the graph to fill its container rather than letterboxing it', () => {
      expect(factory().find('.default-banner__svg').attributes('preserveAspectRatio')).toBe(
        'xMidYMid slice'
      )
    })

    it('renders the pulsing centre glow', () => {
      expect(factory().find('.glow-pulse').exists()).toBe(true)
    })

    it('renders twelve distinct animated node groups in each theme', () => {
      ;['light_theme', 'dark_theme'].forEach((theme) => {
        prefs.theme.value = theme
        const html = factory().html()
        for (let i = 1; i <= 12; i++) {
          expect(html).toContain(`class="n${i}"`)
        }
      })
    })
  })
})
