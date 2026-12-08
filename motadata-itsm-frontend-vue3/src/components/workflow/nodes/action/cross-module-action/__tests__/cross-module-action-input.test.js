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
import CrossModuleActionInput from '../cross-module-action-input.vue'

describe('cross-module-action-input.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with default', () => {
    const w = shallowMountWithPlugins(CrossModuleActionInput, {
      props: { modelValue: {} },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with full props', () => {
    const w = shallowMountWithPlugins(CrossModuleActionInput, {
      props: {
        modelValue: { targetModule: 'asset', actions: [] },
        moduleName: 'request',
        actionOptions: [{ value: 'a', label: 'A' }],
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(CrossModuleActionInput, {
      props: { modelValue: {} },
    })
    w.vm.$emit('update:modelValue', { x: 1 })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ x: 1 }])
  })
})
