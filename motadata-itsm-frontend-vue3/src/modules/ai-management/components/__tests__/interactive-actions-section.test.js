import { describe, it, expect, vi, beforeEach } from 'vitest'

const { mockErrorNotification } = vi.hoisted(() => ({ mockErrorNotification: vi.fn() }))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    successToast: vi.fn(),
    errorToast: vi.fn(),
    errorNotification: mockErrorNotification,
  }),
}))
vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'id-x'),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import InteractiveActionsSection from '../interactive-actions-section.vue'

describe('interactive-actions-section.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with default modelValue', () => {
    const wrapper = mountWithPlugins(InteractiveActionsSection)
    expect(wrapper.exists()).toBe(true)
  })

  it('mounts with welcome message and suggested actions', () => {
    const wrapper = mountWithPlugins(InteractiveActionsSection, {
      props: {
        modelValue: { welcomeMessage: 'Hi', suggestedActions: [{ label: 'A' }] },
      },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('mounts when disabled', () => {
    const wrapper = mountWithPlugins(InteractiveActionsSection, {
      props: { disabled: true },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const wrapper = mountWithPlugins(InteractiveActionsSection)
    wrapper.vm.$emit('update:modelValue', { welcomeMessage: 'New' })
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([{ welcomeMessage: 'New' }])
  })

  describe('slot-rendering interactions', () => {
    const slotStub = (name) => ({
      name,
      emits: ['update:modelValue', 'click'],
      template:
        '<div :data-stub="$attrs.id || \'x\'"><slot name="label" /><slot name="trigger" /><slot /></div>',
    })
    const global = {
      stubs: {
        FlotoFormItem: slotStub('FlotoFormItem'),
        MTooltip: slotStub('MTooltip'),
        FlotoAnchorLink: slotStub('FlotoAnchorLink'),
        MButton: slotStub('MButton'),
      },
    }
    const mountIt = (props = {}) => mountWithPlugins(InteractiveActionsSection, { props, global })
    const lastEmit = (w) => w.emitted('update:modelValue').at(-1)[0]

    it('creates one default empty action and hides delete when single', () => {
      const w = mountIt()
      expect(w.findAllComponents({ name: 'FlotoAnchorLink' })).toHaveLength(0)
      expect(w.text()).toContain('suggested_actions_help')
      expect(w.text()).toContain('welcome_message_help')
    })

    it('adds an action up to 5 and then shows error notification', async () => {
      const w = mountIt({
        modelValue: {
          welcomeMessage: '',
          suggestedActions: [{ actionName: 'a', prompt: 'p' }],
        },
      })
      const btn = w.findComponent({ name: 'MButton' })
      for (let i = 0; i < 4; i++) await btn.vm.$emit('click')
      await w.vm.$nextTick()
      expect(w.findAllComponents({ name: 'FlotoAnchorLink' })).toHaveLength(5)
      await btn.vm.$emit('click')
      expect(mockErrorNotification).toHaveBeenCalledTimes(1)
      expect(mockErrorNotification.mock.calls[0][0].message).toBe('max_actions_message')
    })

    it('updates action fields and emits normalized model value', async () => {
      const w = mountIt({
        modelValue: {
          welcomeMessage: 'hi',
          suggestedActions: [{ guid: 'g1', actionName: 'a', prompt: 'p' }],
        },
      })
      const items = w.findAllComponents({ name: 'FlotoFormItem' })
      const nameItem = items.find((i) => i.attributes('data-stub') === 'action-name-0')
      const promptItem = items.find((i) => i.attributes('data-stub') === 'action-prompt-0')
      nameItem.vm.$emit('update:modelValue', 'renamed')
      promptItem.vm.$emit('update:modelValue', null)
      await w.vm.$nextTick()
      expect(lastEmit(w).suggestedActions).toEqual([
        { guid: 'g1', actionName: 'renamed', prompt: '' },
      ])
      expect(lastEmit(w).welcomeMessage).toBe('hi')
    })

    it('updates the welcome message', async () => {
      const w = mountIt()
      const item = w
        .findAllComponents({ name: 'FlotoFormItem' })
        .find((i) => i.attributes('data-stub') === 'welcome-message-input')
      item.vm.$emit('update:modelValue', 'Hello')
      await w.vm.$nextTick()
      expect(lastEmit(w).welcomeMessage).toBe('Hello')
    })

    it('removes an action and keeps at least one default', async () => {
      const w = mountIt({
        modelValue: {
          welcomeMessage: '',
          suggestedActions: [
            { guid: 'a', actionName: '1', prompt: '' },
            { guid: 'b', actionName: '2', prompt: '' },
          ],
        },
      })
      const links = w.findAllComponents({ name: 'FlotoAnchorLink' })
      expect(links).toHaveLength(2)
      links[0].vm.$emit('click')
      await w.vm.$nextTick()
      expect(lastEmit(w).suggestedActions.map((a) => a.guid)).toEqual(['b'])
      expect(w.findAllComponents({ name: 'FlotoAnchorLink' })).toHaveLength(0)
    })

    it('adds default action when re-enabled after being disabled and empty', async () => {
      const w = mountIt({ disabled: true })
      expect(w.findAllComponents({ name: 'MButton' })).toHaveLength(0)
      expect(w.text()).toContain('no_actions_message')
      await w.setProps({ disabled: false })
      expect(w.findAllComponents({ name: 'MButton' })).toHaveLength(1)
      expect(w.text()).not.toContain('no_actions_message')
    })
  })
})
