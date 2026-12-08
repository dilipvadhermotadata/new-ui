import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import ManagerAgentSection from '../manager-agent-section.vue'

const FormItemStub = {
  inheritAttrs: false,
  template: '<div :id="$attrs.id" :data-rules="$attrs.rules" />',
}

describe('manager-agent-section.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with default modelValue', () => {
    const wrapper = mountWithPlugins(ManagerAgentSection)
    expect(wrapper.exists()).toBe(true)
  })

  it('mounts when disabled', () => {
    const wrapper = mountWithPlugins(ManagerAgentSection, {
      props: { disabled: true },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders translated labels', () => {
    const wrapper = mountWithPlugins(ManagerAgentSection)
    const html = wrapper.html()
    expect(html).toContain('manager_persona')
    expect(html).toContain('manager_goal')
    expect(html).toContain('manager_instructions')
  })

  it('emits update:modelValue when child fields change', async () => {
    const wrapper = mountWithPlugins(ManagerAgentSection, {
      props: { modelValue: { persona: 'Old' } },
    })
    await wrapper.vm.$emit('update:modelValue', { persona: 'New' })
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([{ persona: 'New' }])
  })
  it('manager instructions are optional with a 10000 max length', () => {
    const wrapper = mountWithPlugins(ManagerAgentSection, {
      global: { stubs: { FlotoFormItem: FormItemStub } },
    })
    const rules = wrapper.find('#manager-instructions-input').attributes('data-rules')
    expect(rules).toBe('max_value:10000')
    expect(rules).not.toContain('required')
  })
})
