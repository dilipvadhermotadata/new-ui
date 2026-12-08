import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/components/inline-edit/inline-edit.vue', () => ({
  default: {
    name: 'InlineEdit',
    props: ['field', 'modelValue', 'inputSize', 'rules'],
    emits: ['update:modelValue'],
    template:
      '<div class="stub-InlineEdit"><slot name="item-renderer" :item="modelValue" :edit="onEdit" /></div>',
    setup() {
      return { onEdit: vi.fn() }
    },
  },
}))

import Version from '../version.vue'
import InlineEdit from '@/components/inline-edit/inline-edit.vue'

const factory = (props = {}, attrs = {}) => mount(Version, { props, attrs })
const inlineOf = (w) => w.findComponent(InlineEdit)

describe('Version', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('rendering', () => {
    it('mounts without error', () => {
      expect(factory().exists()).toBe(true)
    })

    it('is named Version and does not inherit attrs on the root', () => {
      expect(Version.name).toBe('Version')
      expect(Version.inheritAttrs).toBe(false)
    })

    it('renders an inline edit', () => {
      expect(inlineOf(factory()).exists()).toBe(true)
    })

    it('labels the field with the version translation key', () => {
      expect(inlineOf(factory()).props('field')).toBe('version')
    })

    it('forwards the model value down', () => {
      expect(inlineOf(factory({ modelValue: '1.2.3' })).props('modelValue')).toBe('1.2.3')
    })

    it('passes the input size through', () => {
      expect(inlineOf(factory({ inputSize: 'small' })).props('inputSize')).toBe('small')
    })

    it('marks the field optional and short text', () => {
      expect(inlineOf(factory()).props('rules')).toEqual({
        required: false,
        short_text: true,
      })
    })

    it('forwards extra attributes onto the inline edit', () => {
      expect(inlineOf(factory({}, { 'data-testid': 'v' })).attributes('data-testid')).toBe('v')
    })
  })

  describe('item renderer', () => {
    it('shows the current value', () => {
      expect(factory({ modelValue: '2.0.0' }).text()).toContain('2.0.0')
    })

    it('shows a dash placeholder when there is no value', () => {
      expect(factory().text()).toContain('---')
    })

    it('shows a dash placeholder for an empty string', () => {
      expect(factory({ modelValue: '' }).text()).toContain('---')
    })

    it('renders the edit affordance by default', () => {
      const wrapper = factory({ modelValue: '1.0.0' })
      expect(wrapper.find('.action').exists()).toBe(true)
      expect(wrapper.text()).toContain('edit')
    })

    it('hides the edit affordance when disabled', () => {
      expect(factory({ modelValue: '1.0.0', disabled: true }).find('.action').exists()).toBe(false)
    })
  })

  describe('events', () => {
    it('emits both update:modelValue and change on edit', async () => {
      const wrapper = factory()
      inlineOf(wrapper).vm.$emit('update:modelValue', '3.0.0')
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('update:modelValue')[0]).toEqual(['3.0.0'])
      expect(wrapper.emitted('change')[0]).toEqual(['3.0.0'])
    })

    it('forwards a cleared value unchanged', async () => {
      const wrapper = factory({ modelValue: '1.0.0' })
      inlineOf(wrapper).vm.$emit('update:modelValue', '')
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('update:modelValue')[0]).toEqual([''])
      expect(wrapper.emitted('change')[0]).toEqual([''])
    })
  })
})
