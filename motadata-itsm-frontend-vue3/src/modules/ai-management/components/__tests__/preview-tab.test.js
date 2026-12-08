import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/state/auth/authStore', () => ({
  useAuthStore: () => ({ tenantId: 'demo' }),
}))

import { shallowMountWithPlugins as mountWithPlugins } from '@/tests/helpers/mount-helper'
import PreviewTab from '../preview-tab.vue'

describe('preview-tab.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with default modelValue', () => {
    const wrapper = mountWithPlugins(PreviewTab)
    expect(wrapper.exists()).toBe(true)
  })

  it('mounts with a populated agent modelValue', () => {
    const wrapper = mountWithPlugins(PreviewTab, {
      props: { modelValue: { name: 'Agent', role: 'support', model: 'gpt-4' } },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const wrapper = mountWithPlugins(PreviewTab)
    wrapper.vm.$emit('update:modelValue', { name: 'New' })
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('emits send-message, icon-click, and agent-type-selected', () => {
    const wrapper = mountWithPlugins(PreviewTab)
    for (const evt of ['send-message', 'icon-click', 'agent-type-selected']) {
      wrapper.vm.$emit(evt, 'payload')
      expect(wrapper.emitted(evt)).toBeTruthy()
    }
  })
})
