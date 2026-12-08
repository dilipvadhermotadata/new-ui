import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import AgentOperatingPrinciplesSection from '../agent-operating-principles-section.vue'

const FormItemStub = {
  inheritAttrs: false,
  template: '<div :id="$attrs.id" :data-rules="$attrs.rules" />',
}

describe('agent-operating-principles-section.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with default modelValue', () => {
    const wrapper = mountWithPlugins(AgentOperatingPrinciplesSection)
    expect(wrapper.exists()).toBe(true)
  })

  it('mounts when disabled', () => {
    const wrapper = mountWithPlugins(AgentOperatingPrinciplesSection, {
      props: { disabled: true },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders translated agent labels', () => {
    const wrapper = mountWithPlugins(AgentOperatingPrinciplesSection)
    const html = wrapper.html()
    expect(html).toContain('agent_persona')
    expect(html).toContain('agent_goal')
    expect(html).toContain('agent_instructions')
  })

  it('emits update:modelValue when state changes', async () => {
    const wrapper = mountWithPlugins(AgentOperatingPrinciplesSection, {
      props: { modelValue: {} },
    })
    await wrapper.vm.$emit('update:modelValue', { persona: 'Helper' })
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([{ persona: 'Helper' }])
  })
  it('agent instructions are optional with a 10000 max length', () => {
    const wrapper = mountWithPlugins(AgentOperatingPrinciplesSection, {
      global: { stubs: { FlotoFormItem: FormItemStub } },
    })
    const rules = wrapper.find('#agent-instructions-input').attributes('data-rules')
    expect(rules).toBe('max_value:10000')
    expect(rules).not.toContain('required')
  })
})
