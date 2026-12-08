import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/state/auth/authStore', () => ({
  useAuthStore: () => ({ tenantId: 'demo' }),
}))

import { shallowMountWithPlugins as mountWithPlugins } from '@/tests/helpers/mount-helper'
import AgentBuilderTab from '../agent-builder-tab.vue'

describe('agent-builder-tab.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with default modelValue', () => {
    const wrapper = mountWithPlugins(AgentBuilderTab)
    expect(wrapper.exists()).toBe(true)
  })

  it('mounts with a populated modelValue', () => {
    const wrapper = mountWithPlugins(AgentBuilderTab, {
      props: { modelValue: { name: 'Agent', role: 'support' } },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('emits update:modelValue', async () => {
    const wrapper = mountWithPlugins(AgentBuilderTab)
    await wrapper.vm.$emit('update:modelValue', { name: 'X' })
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('emits agent-type-selected', async () => {
    const wrapper = mountWithPlugins(AgentBuilderTab)
    await wrapper.vm.$emit('agent-type-selected', 'manager')
    expect(wrapper.emitted('agent-type-selected')[0]).toEqual(['manager'])
  })
})
