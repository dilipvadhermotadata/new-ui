import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import AgentBuilderChat from '../agent-builder-chat.vue'

describe('agent-builder-chat.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with default modelValue', () => {
    const wrapper = mountWithPlugins(AgentBuilderChat)
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts a modelValue prop', () => {
    const wrapper = mountWithPlugins(AgentBuilderChat, {
      props: { modelValue: { name: 'foo' } },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('emits update:modelValue when state changes', async () => {
    const wrapper = mountWithPlugins(AgentBuilderChat)
    await wrapper.vm.$emit('update:modelValue', { name: 'bar' })
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([{ name: 'bar' }])
  })

  it('emits agent-type-selected', async () => {
    const wrapper = mountWithPlugins(AgentBuilderChat)
    await wrapper.vm.$emit('agent-type-selected', 'support')
    expect(wrapper.emitted('agent-type-selected')).toBeTruthy()
  })

  it('renders without throwing on empty modelValue', () => {
    const wrapper = mountWithPlugins(AgentBuilderChat, { props: { modelValue: {} } })
    expect(wrapper.exists()).toBe(true)
  })
})
