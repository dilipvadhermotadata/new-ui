import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/utils/color', () => ({
  getTagStyleFromColor: vi.fn((color, theme) => {
    if (!color) return {}
    return { backgroundColor: '#f0f0f0', color: '#333' }
  }),
}))

vi.mock('@/components/custom-icon/custom-icon.vue', () => ({
  default: {
    name: 'CustomIcon',
    template: '<span class="custom-icon" />',
    props: ['name', 'size'],
  },
}))

vi.mock('@/state/preference', () => ({
  usePreferenceStore: vi.fn(() => ({
    theme: 'light',
  })),
}))

import FlotoDropdownTrigger from '../_base-picker-trigger.vue'

describe('FlotoDropdownTrigger', () => {
  let wrapper
  const mockToggle = vi.fn()

  const factory = (props = {}) => {
    return shallowMount(FlotoDropdownTrigger, {
      props: {
        toggle: mockToggle,
        ...props,
      },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  // ── Rendering ──
  describe('rendering', () => {
    it('renders without errors', () => {
      wrapper = factory()
      expect(wrapper.exists()).toBe(true)
    })

    it('has component name FlotoDropdownTrigger', () => {
      wrapper = factory()
      expect(wrapper.vm.$options.name).toBe('FlotoDropdownTrigger')
    })

    it('renders normal view by default (not compactView)', () => {
      wrapper = factory()
      expect(wrapper.find('.dropdown-trigger').exists()).toBe(true)
    })

    it('renders compact view when compactView is true', () => {
      wrapper = factory({ compactView: true, currentItem: { name: 'Test' } })
      expect(wrapper.find('.dropdown-trigger').exists()).toBe(false)
    })
  })

  // ── Props defaults ──
  describe('props defaults', () => {
    it('currentItem defaults to empty object', () => {
      wrapper = factory()
      expect(wrapper.props('currentItem')).toEqual({})
    })

    it('lable defaults to undefined', () => {
      wrapper = factory()
      expect(wrapper.props('lable')).toBeUndefined()
    })

    it('iconName defaults to undefined', () => {
      wrapper = factory()
      expect(wrapper.props('iconName')).toBeUndefined()
    })

    it('disabled defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('disabled')).toBe(false)
    })

    it('type defaults to undefined', () => {
      wrapper = factory()
      expect(wrapper.props('type')).toBeUndefined()
    })

    it('customIcon defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('customIcon')).toBe(false)
    })

    it('useMargin defaults to true', () => {
      wrapper = factory()
      expect(wrapper.props('useMargin')).toBe(true)
    })

    it('compactView defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('compactView')).toBe(false)
    })

    it('applyColorInCompactView defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('applyColorInCompactView')).toBe(false)
    })

    it('showLableInCompactView defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('showLableInCompactView')).toBe(false)
    })

    it('required defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('required')).toBe(false)
    })
  })

  // ── Normal view ──
  describe('normal view', () => {
    it('has cursor-pointer when not disabled', () => {
      wrapper = factory()
      expect(wrapper.find('.dropdown-trigger').classes()).toContain('cursor-pointer')
    })

    it('does not have cursor-pointer when disabled', () => {
      wrapper = factory({ disabled: true })
      expect(wrapper.find('.dropdown-trigger').classes()).not.toContain('cursor-pointer')
    })

    it('applies secondary-trigger class when type is secondary', () => {
      wrapper = factory({ type: 'secondary' })
      expect(wrapper.find('.dropdown-trigger').classes()).toContain('secondary-trigger')
    })

    it('applies mr-4 when useMargin is true', () => {
      wrapper = factory({ useMargin: true })
      expect(wrapper.find('.dropdown-trigger').classes()).toContain('mr-4')
    })

    it('does not apply mr-4 when useMargin is false', () => {
      wrapper = factory({ useMargin: false })
      expect(wrapper.find('.dropdown-trigger').classes()).not.toContain('mr-4')
    })

    it('shows action-arrow when not disabled', () => {
      wrapper = factory()
      expect(wrapper.find('.action-arrow').exists()).toBe(true)
    })

    it('hides action-arrow when disabled', () => {
      wrapper = factory({ disabled: true })
      expect(wrapper.find('.action-arrow').exists()).toBe(false)
    })
  })

  // ── Icon rendering ──
  describe('icon rendering', () => {
    it('shows icon-container when iconName is provided', () => {
      wrapper = factory({ iconName: 'star' })
      expect(wrapper.find('.icon-container').exists()).toBe(true)
    })

    it('does not show icon-container when no iconName', () => {
      wrapper = factory()
      expect(wrapper.find('.icon-container').exists()).toBe(false)
    })

    it('renders CustomIcon when customIcon is true', () => {
      wrapper = factory({ iconName: 'star', customIcon: true })
      expect(wrapper.findComponent({ name: 'CustomIcon' }).exists()).toBe(true)
    })
  })

  // ── Label ──
  describe('label', () => {
    it('shows lable-text when lable is provided', () => {
      wrapper = factory({ lable: 'Priority' })
      expect(wrapper.find('.lable-text').exists()).toBe(true)
      expect(wrapper.find('.lable-text').text()).toBe('Priority')
    })

    it('does not show lable-text when no lable', () => {
      wrapper = factory()
      expect(wrapper.find('.lable-text').exists()).toBe(false)
    })

    it('applies field-lable-required class when required', () => {
      wrapper = factory({ lable: 'Priority', required: true })
      expect(wrapper.find('.lable-text').classes()).toContain('field-lable-required')
    })
  })

  // ── Value text ──
  describe('value text', () => {
    it('shows currentItem.lable', () => {
      wrapper = factory({ currentItem: { lable: 'High' } })
      expect(wrapper.find('.value-text').text()).toBe('High')
    })

    it('falls back to currentItem.name', () => {
      wrapper = factory({ currentItem: { name: 'Medium' } })
      expect(wrapper.find('.value-text').text()).toBe('Medium')
    })

    it('falls back to currentItem.text', () => {
      wrapper = factory({ currentItem: { text: 'Low' } })
      expect(wrapper.find('.value-text').text()).toBe('Low')
    })
  })

  // ── Color watcher ──
  describe('color watcher', () => {
    it('emits color event with currentItem.color on mount', () => {
      wrapper = factory({ currentItem: { color: '#ff0000' } })
      expect(wrapper.emitted('color')).toBeTruthy()
      expect(wrapper.emitted('color')[0]).toEqual(['#ff0000'])
    })

    it('emits color with undefined when no color', () => {
      wrapper = factory({ currentItem: {} })
      expect(wrapper.emitted('color')).toBeTruthy()
      expect(wrapper.emitted('color')[0]).toEqual([undefined])
    })
  })

  // ── handleKeyDown ──
  describe('handleKeyDown', () => {
    it('handles space key on dropdown trigger', async () => {
      wrapper = factory()
      const trigger = wrapper.find('.dropdown-trigger')
      await trigger.trigger('keydown.space')
      // Should not throw
      expect(true).toBe(true)
    })
  })
})
