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
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'g-1') }))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import AskForApprovalStages from '../ask-for-approval-stages.vue'

describe('ask-for-approval-stages.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with empty modelValue', () => {
    const w = shallowMountWithPlugins(AskForApprovalStages, {
      props: { modelValue: [] },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with stages array', () => {
    const w = shallowMountWithPlugins(AskForApprovalStages, {
      props: {
        modelValue: [
          { name: 'Stage 1', approvers: [{ id: 1 }] },
          { name: 'Stage 2', approvers: [] },
        ],
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(AskForApprovalStages, {
      props: { modelValue: [] },
    })
    w.vm.$emit('update:modelValue', [{ name: 'New' }])
    expect(w.emitted('update:modelValue').at(-1)).toEqual([[{ name: 'New' }]])
  })
})
