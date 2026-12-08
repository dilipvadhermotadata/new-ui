import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (key) => key, tc: (key) => key }),
}))

vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({ theme: ref('light') }),
}))

vi.mock('@/utils/color', () => ({
  colors: {
    success: '#0a0',
    error: '#a00',
    warning: '#aa0',
    primary: '#00a',
    'neutral-light': '#999',
  },
  getTagStyleFromColor: (color) => ({ backgroundColor: color }),
}))

import SignatureStatusIcon from '../signature-status-icon.vue'

const mountIcon = (props = {}) =>
  mount(SignatureStatusIcon, { props: { status: 'pending', ...props } })

describe('SignatureStatusIcon', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('rendering', () => {
    it('renders without errors', () => {
      const wrapper = mountIcon()
      expect(wrapper.exists()).toBe(true)
    })

    it('renders MTag (non-dot variant) by default', () => {
      const wrapper = mountIcon()
      expect(wrapper.findComponent({ name: 'MTag' }).exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'FlotoDot' }).exists()).toBe(false)
    })

    it('renders FlotoDot when dot prop is true', () => {
      const wrapper = mountIcon({ dot: true })
      expect(wrapper.findComponent({ name: 'FlotoDot' }).exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'MTag' }).exists()).toBe(false)
    })

    it('shows status text inside the tag', () => {
      const wrapper = mountIcon({ status: 'signed' })
      expect(wrapper.text()).toContain('signed')
    })

    it('renders prefix-text slot in non-dot mode', () => {
      const wrapper = mount(SignatureStatusIcon, {
        props: { status: 'pending' },
        slots: { 'prefix-text': '<span class="prefix">PRE</span>' },
      })
      expect(wrapper.find('.prefix').exists()).toBe(true)
      expect(wrapper.text()).toContain('PRE')
    })
  })

  describe('color mapping by status', () => {
    // The color is bound to FlotoDot via :bg in dot mode — assert via the resolved attr.
    const dotBg = (status) =>
      mountIcon({ status, dot: true }).findComponent({ name: 'FlotoDot' }).attributes('bg')

    it('signed → success color', () => {
      expect(dotBg('signed')).toBe('#0a0')
    })

    it('declined / failed → error color', () => {
      expect(dotBg('declined')).toBe('#a00')
      expect(dotBg('failed')).toBe('#a00')
    })

    it('pending / sent / viewed → warning color', () => {
      expect(dotBg('pending')).toBe('#aa0')
      expect(dotBg('sent')).toBe('#aa0')
      expect(dotBg('viewed')).toBe('#aa0')
    })

    it('ignored / reassigned → neutral-light color', () => {
      expect(dotBg('ignored')).toBe('#999')
      expect(dotBg('reassigned')).toBe('#999')
    })

    it('unknown status falls back to primary', () => {
      expect(dotBg('something_else')).toBe('#00a')
    })
  })

  describe('props', () => {
    it('accepts size prop', () => {
      const wrapper = mountIcon({ size: '4x' })
      expect(wrapper.props('size')).toBe('4x')
    })

    it('size defaults to 2x', () => {
      const wrapper = mountIcon()
      expect(wrapper.props('size')).toBe('2x')
    })

    it('dot defaults to false', () => {
      const wrapper = mountIcon()
      expect(wrapper.props('dot')).toBe(false)
    })
  })
})
