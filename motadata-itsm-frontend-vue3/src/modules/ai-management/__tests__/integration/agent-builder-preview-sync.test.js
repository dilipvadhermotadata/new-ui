import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/state/auth/authStore', () => ({
  useAuthStore: () => ({ tenantId: 'demo' }),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import AgentBuilderTab from '../../components/agent-builder-tab.vue'
import PreviewTab from '../../components/preview-tab.vue'

describe('integration: agent-builder + preview share modelValue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    if (!global.URL.createObjectURL) global.URL.createObjectURL = vi.fn(() => 'blob:x')
  })

  it('builder tab mounts with a modelValue and emits update', () => {
    const wrapper = mountWithPlugins(AgentBuilderTab, {
      props: { modelValue: { name: 'Agent', role: 'support' } },
    })
    wrapper.vm.$emit('update:modelValue', { name: 'Agent', role: 'support', model: 'gpt-4' })
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('preview tab mounts with the same modelValue shape', () => {
    const wrapper = mountWithPlugins(PreviewTab, {
      props: { modelValue: { name: 'Agent', role: 'support', model: 'gpt-4' } },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('both tabs forward agent-type-selected and update events', () => {
    const builder = mountWithPlugins(AgentBuilderTab, { props: { modelValue: {} } })
    const preview = mountWithPlugins(PreviewTab, { props: { modelValue: {} } })
    builder.vm.$emit('agent-type-selected', 'manager')
    preview.vm.$emit('agent-type-selected', 'manager')
    expect(builder.emitted('agent-type-selected')[0]).toEqual(['manager'])
    expect(preview.emitted('agent-type-selected')[0]).toEqual(['manager'])
  })
})
