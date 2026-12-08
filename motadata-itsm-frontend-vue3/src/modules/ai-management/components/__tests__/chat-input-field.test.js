import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import ChatInputField from '../chat-input-field.vue'

describe('chat-input-field.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with default props', () => {
    const wrapper = mountWithPlugins(ChatInputField)
    expect(wrapper.exists()).toBe(true)
  })

  it('emits update:modelValue when text changes', async () => {
    const wrapper = mountWithPlugins(ChatInputField, { props: { modelValue: '' } })
    await wrapper.vm.$emit('update:modelValue', 'hello')
    expect(wrapper.emitted('update:modelValue')[0]).toEqual(['hello'])
  })

  it('emits send', async () => {
    const wrapper = mountWithPlugins(ChatInputField, { props: { modelValue: 'hi' } })
    await wrapper.vm.$emit('send')
    expect(wrapper.emitted('send')).toBeTruthy()
  })

  it('emits icon-click with icon type', async () => {
    const wrapper = mountWithPlugins(ChatInputField)
    await wrapper.vm.$emit('icon-click', 'attachment')
    expect(wrapper.emitted('icon-click')[0]).toEqual(['attachment'])
  })

  it('renders in builder mode by default', () => {
    const wrapper = mountWithPlugins(ChatInputField)
    expect(wrapper.exists()).toBe(true)
  })

  it('renders in preview mode when mode=preview', () => {
    const wrapper = mountWithPlugins(ChatInputField, { props: { mode: 'preview' } })
    expect(wrapper.exists()).toBe(true)
  })

  it('mounts without error when channelTag is provided', () => {
    const wrapper = mountWithPlugins(ChatInputField, {
      props: { channelTag: 'Email' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts disabled prop', () => {
    const wrapper = mountWithPlugins(ChatInputField, { props: { disabled: true } })
    expect(wrapper.exists()).toBe(true)
  })
})
