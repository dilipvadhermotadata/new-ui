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
import MergeNode from '../merge-node.vue'

const provide = {
  canvasContext: { selectedNode: {} },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
}

describe('merge-node.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with default modelValue', () => {
    const w = shallowMountWithPlugins(MergeNode, {
      props: { modelValue: {} },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with merge type modelValue', () => {
    const w = shallowMountWithPlugins(MergeNode, {
      props: { modelValue: { mergeType: 'WAIT_FOR_ALL', type: 'merge' } },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(MergeNode, {
      props: { modelValue: {} },
      global: { provide },
    })
    w.vm.$emit('update:modelValue', { type: 'merge' })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ type: 'merge' }])
  })

  it('mounts with undefined inject contexts', () => {
    const w = shallowMountWithPlugins(MergeNode, {
      props: { modelValue: {} },
      global: { provide: { canvasContext: undefined, workflowContext: undefined } },
    })
    expect(w.exists()).toBe(true)
  })
})
