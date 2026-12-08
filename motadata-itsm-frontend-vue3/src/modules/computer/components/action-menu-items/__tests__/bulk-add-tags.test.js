/**
 * Test type: Component
 * Covers: components/action-menu-items/bulk-add-tags.vue — drawer-driven bulk
 * "Add tags" action (trigger → drawer, required validation, apply → bulkAddTags,
 * reset on hide, and inline tag-error surfaced from FlotoTagsInput).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))

import BulkAddTags from '../bulk-add-tags.vue'

describe('BulkAddTags', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const createWrapper = (props = {}) =>
    shallowMountWithPlugins(BulkAddTags, {
      props: { selectedItemIds: [101, 102], ...props },
    })

  it('renders without errors', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('starts closed, not processing, with no tags', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.isOpen).toBe(false)
    expect(wrapper.vm.processing).toBe(false)
    expect(wrapper.vm.tags).toEqual([])
  })

  it('open() opens the drawer (called by the parent after the dropdown hides)', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.isOpen).toBe(false)
    wrapper.vm.open()
    expect(wrapper.vm.isOpen).toBe(true)
  })

  it('handleApply does NOT call bulkAddTags and asks the picker to validate when no tag entered', async () => {
    const bulkAddTags = vi.fn().mockResolvedValue({})
    const wrapper = createWrapper({ bulkAddTags })
    const validate = vi.fn().mockResolvedValue({ valid: false, message: 'Tag field is required' })
    wrapper.vm.tagsInputRef = { validate }
    await wrapper.vm.handleApply()
    await flushPromises()
    expect(bulkAddTags).not.toHaveBeenCalled()
    // The message itself is owned by FlotoTagsInput's `required` rule and arrives via @error.
    expect(validate).toHaveBeenCalled()
  })

  // The picker's `required` gates the COLLECTION, so it fails even with text in the box —
  // Apply must stay blocked and say why, not no-op silently.
  it('handleApply blocks with a message when the picker reports an empty collection', async () => {
    const bulkAddTags = vi.fn().mockResolvedValue({})
    const wrapper = createWrapper({ bulkAddTags })
    wrapper.vm.tagsInputRef = {
      validate: vi.fn().mockImplementation(async () => {
        wrapper.vm.onTagError('veevalidaion_messages.required')
        return { valid: false, message: 'veevalidaion_messages.required' }
      }),
    }
    await wrapper.vm.handleApply()
    await flushPromises()
    expect(bulkAddTags).not.toHaveBeenCalled()
    expect(wrapper.vm.tagError).toBe('veevalidaion_messages.required')
  })

  // Apply must never look dead: no picker ref, a picker that answers "valid" on an empty
  // collection, or a rejecting validate() all still put a message on screen.
  it.each([
    ['the picker ref is missing', null],
    ['the picker wrongly reports valid', { validate: vi.fn().mockResolvedValue({ valid: true }) }],
    ['validate() rejects', { validate: vi.fn().mockRejectedValue(new Error('boom')) }],
  ])('handleApply falls back to a required message when %s', async (_label, refValue) => {
    const bulkAddTags = vi.fn().mockResolvedValue({})
    const wrapper = createWrapper({ bulkAddTags })
    wrapper.vm.tagsInputRef = refValue
    await wrapper.vm.handleApply()
    await flushPromises()
    expect(bulkAddTags).not.toHaveBeenCalled()
    expect(wrapper.vm.tagError).toBe('veevalidaion_messages.required')
  })

  it('handleApply calls bulkAddTags with the entered tags, closes the drawer and emits done', async () => {
    const bulkAddTags = vi.fn().mockResolvedValue({})
    const wrapper = createWrapper({ bulkAddTags })
    wrapper.vm.isOpen = true
    wrapper.vm.tags = ['finance', 'vip']
    await wrapper.vm.handleApply()
    await flushPromises()
    expect(bulkAddTags).toHaveBeenCalledWith(['finance', 'vip'])
    expect(wrapper.emitted('done')).toBeTruthy()
    expect(wrapper.vm.isOpen).toBe(false)
    expect(wrapper.vm.tags).toEqual([])
    expect(wrapper.vm.processing).toBe(false)
  })

  it('resets processing even when bulkAddTags rejects, keeping the drawer open', async () => {
    const bulkAddTags = vi.fn().mockRejectedValue(new Error('fail'))
    const wrapper = createWrapper({ bulkAddTags })
    wrapper.vm.isOpen = true
    wrapper.vm.tags = ['finance']
    await wrapper.vm.handleApply()
    await flushPromises()
    expect(wrapper.vm.processing).toBe(false)
    expect(wrapper.vm.isOpen).toBe(true)
  })

  it('handleContentShown clears stale tags on every open (the popover content remounts per open)', () => {
    const wrapper = createWrapper()
    // Simulate a previous session's tags surviving on the kept-alive component instance.
    wrapper.vm.tags = ['finance', 'vip']
    wrapper.vm.onTagError('Tag field is required')
    wrapper.vm.handleContentShown()
    expect(wrapper.vm.isOpen).toBe(true)
    expect(wrapper.vm.tags).toEqual([])
    expect(wrapper.vm.tagError).toBe('')
  })

  it('handleCancel resets tags so a reopened drawer starts empty', () => {
    const wrapper = createWrapper()
    wrapper.vm.tags = ['finance']
    const hide = vi.fn()
    wrapper.vm.handleCancel(hide)
    expect(hide).toHaveBeenCalled()
    expect(wrapper.vm.tags).toEqual([])
  })

  it('handleHide resets tags and processing and closes the drawer', () => {
    const wrapper = createWrapper()
    wrapper.vm.isOpen = true
    wrapper.vm.tags = ['finance']
    wrapper.vm.handleHide()
    expect(wrapper.vm.isOpen).toBe(false)
    expect(wrapper.vm.tags).toEqual([])
    expect(wrapper.vm.processing).toBe(false)
  })

  it('onTagError surfaces the FlotoTagsInput message on tagError', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.tagError).toBe('')
    wrapper.vm.onTagError('Duplicate tag')
    expect(wrapper.vm.tagError).toBe('Duplicate tag')
  })

  it('onTagError clears tagError when called with no/empty message', () => {
    const wrapper = createWrapper()
    wrapper.vm.onTagError('Tag too long')
    expect(wrapper.vm.tagError).toBe('Tag too long')
    wrapper.vm.onTagError()
    expect(wrapper.vm.tagError).toBe('')
  })

  it('handleHide clears a surfaced tagError', () => {
    const wrapper = createWrapper()
    wrapper.vm.onTagError('Duplicate tag')
    wrapper.vm.handleHide()
    expect(wrapper.vm.tagError).toBe('')
  })

  it('handleApply clears tagError on a successful bulkAddTags', async () => {
    const bulkAddTags = vi.fn().mockResolvedValue({})
    const wrapper = createWrapper({ bulkAddTags })
    wrapper.vm.tags = ['finance']
    wrapper.vm.onTagError('Duplicate tag')
    await wrapper.vm.handleApply()
    await flushPromises()
    expect(wrapper.vm.tagError).toBe('')
  })
  describe('v-model bindings', () => {
    // FlotoTagsInput sits in MPopover's scoped #content slot; the global MPopover
    // stub renders only the default slot, so override it locally to expose it.
    const mountWithContent = (props = {}) =>
      shallowMountWithPlugins(BulkAddTags, {
        props: { selectedItemIds: [101, 102], ...props },
        global: {
          stubs: {
            MPopover: {
              template: '<div><slot name="content" :hide="() => {}" /></div>',
            },
            FlotoTagsInput: {
              name: 'FlotoTagsInput',
              props: ['modelValue'],
              emits: ['update:modelValue', 'error'],
              template: '<div class="stub-FlotoTagsInput" />',
            },
          },
        },
      })

    it('FlotoTagsInput: update:modelValue writes tags and reaches the bulkAddTags payload', async () => {
      const bulkAddTags = vi.fn().mockResolvedValue({})
      const wrapper = mountWithContent({ bulkAddTags })
      await wrapper
        .findComponent({ name: 'FlotoTagsInput' })
        .vm.$emit('update:modelValue', ['prod', 'linux'])
      expect(wrapper.vm.tags).toEqual(['prod', 'linux'])
      await wrapper.vm.handleApply(() => {})
      expect(bulkAddTags).toHaveBeenCalledWith(['prod', 'linux'])
    })

    it('FlotoTagsInput: update:modelValue widens the popover as chips accumulate', async () => {
      const wrapper = mountWithContent()
      const narrowWidth = wrapper.vm.overlayStyle.width
      await wrapper
        .findComponent({ name: 'FlotoTagsInput' })
        .vm.$emit('update:modelValue', ['aaaaaaaaaa', 'bbbbbbbbbb', 'cccccccccc', 'dddddddddd'])
      expect(parseInt(wrapper.vm.overlayStyle.width, 10)).toBeGreaterThan(parseInt(narrowWidth, 10))
    })
  })
})
