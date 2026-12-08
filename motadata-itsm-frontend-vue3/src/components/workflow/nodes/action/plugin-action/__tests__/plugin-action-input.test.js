import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import PluginActionInput from '../plugin-action-input.vue'

describe('plugin-action-input.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts default', () => {
    const w = shallowMountWithPlugins(PluginActionInput, {
      props: { modelValue: {}, actionOptions: [] },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with full modelValue', () => {
    const w = shallowMountWithPlugins(PluginActionInput, {
      props: {
        modelValue: { pluginId: 1, action: 'a' },
        moduleName: 'request',
        actionOptions: [],
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits events', () => {
    const w = shallowMountWithPlugins(PluginActionInput, {
      props: { modelValue: {}, actionOptions: [] },
    })
    w.vm.$emit('update:modelValue', { x: 1 })
    w.vm.$emit('output-change', { y: 2 })
    expect(w.emitted('update:modelValue')[0]).toEqual([{ x: 1 }])
    expect(w.emitted('output-change')[0]).toEqual([{ y: 2 }])
  })
})
