import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/components/inline-edit/inline-edit.vue', () => ({
  default: {
    name: 'InlineEdit',
    props: ['field', 'modelValue', 'inputSize', 'disabled', 'canDelete'],
    emits: ['update:modelValue'],
    template:
      '<div class="stub-InlineEdit"><slot name="item-renderer" :item="modelValue" :edit="onEdit" /></div>',
    setup() {
      return { onEdit: vi.fn() }
    },
  },
}))

import Subdomain from '../subdomain.vue'
import InlineEdit from '@/components/inline-edit/inline-edit.vue'

const factory = (props = {}, attrs = {}) => mount(Subdomain, { props, attrs })
const inlineOf = (w) => w.findComponent(InlineEdit)
const row = (w) => w.find('.stub-InlineEdit > div')

describe('Subdomain', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('rendering', () => {
    it('mounts without error', () => {
      expect(factory().exists()).toBe(true)
    })

    it('is named Subdomain', () => {
      expect(Subdomain.name).toBe('Subdomain')
    })

    it('renders an inline edit', () => {
      expect(inlineOf(factory()).exists()).toBe(true)
    })

    it('falls back to the subdomain translation key for the field label', () => {
      expect(inlineOf(factory()).props('field')).toBe('subdomain')
    })

    it('prefers an explicit field label', () => {
      expect(inlineOf(factory({ field: 'custom_label' })).props('field')).toBe('custom_label')
    })

    it('forwards the model value, size, disabled and canDelete down', () => {
      const inline = inlineOf(
        factory({
          modelValue: 'support',
          inputSize: 'small',
          disabled: true,
          canDelete: true,
        })
      )
      expect(inline.props('modelValue')).toBe('support')
      expect(inline.props('inputSize')).toBe('small')
      expect(inline.props('disabled')).toBe(true)
      expect(inline.props('canDelete')).toBe(true)
    })

    it('defaults disabled and canDelete to false', () => {
      const inline = inlineOf(factory())
      expect(inline.props('disabled')).toBe(false)
      expect(inline.props('canDelete')).toBe(false)
    })
  })

  describe('item renderer', () => {
    it('shows the current value', () => {
      expect(factory({ modelValue: 'support' }).text()).toContain('support')
    })

    it('shows a dash placeholder when there is no value', () => {
      expect(factory().text()).toContain('---')
    })

    it('shows a dash placeholder for an empty string', () => {
      expect(factory({ modelValue: '' }).text()).toContain('---')
    })
  })

  describe('edit affordance visibility', () => {
    it('is hidden until the row is hovered', () => {
      expect(factory({ modelValue: 'support' }).find('.action').exists()).toBe(false)
    })

    it('appears on mouse enter', async () => {
      const wrapper = factory({ modelValue: 'support' })
      await row(wrapper).trigger('mouseenter')
      expect(wrapper.find('.action').exists()).toBe(true)
      expect(wrapper.text()).toContain('edit')
    })

    it('disappears again on mouse leave', async () => {
      const wrapper = factory({ modelValue: 'support' })
      await row(wrapper).trigger('mouseenter')
      await row(wrapper).trigger('mouseleave')
      expect(wrapper.find('.action').exists()).toBe(false)
    })

    it('stays hidden on hover when disabled', async () => {
      const wrapper = factory({ modelValue: 'support', disabled: true })
      await row(wrapper).trigger('mouseenter')
      expect(wrapper.find('.action').exists()).toBe(false)
    })

    it('keeps the hover flag set on mouse leave while disabled, but stays hidden', async () => {
      const wrapper = factory({ modelValue: 'support', disabled: true })
      await row(wrapper).trigger('mouseenter')
      await row(wrapper).trigger('mouseleave')
      expect(wrapper.find('.action').exists()).toBe(false)
    })
  })

  describe('events', () => {
    it('emits both update:modelValue and change on edit', async () => {
      const wrapper = factory()
      inlineOf(wrapper).vm.$emit('update:modelValue', 'helpdesk')
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('update:modelValue')[0]).toEqual(['helpdesk'])
      expect(wrapper.emitted('change')[0]).toEqual(['helpdesk'])
    })

    it('forwards a cleared value unchanged', async () => {
      const wrapper = factory({ modelValue: 'support' })
      inlineOf(wrapper).vm.$emit('update:modelValue', '')
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('update:modelValue')[0]).toEqual([''])
      expect(wrapper.emitted('change')[0]).toEqual([''])
    })
  })
})
