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

import { reactive } from 'vue'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import BranchNode from '../branch-node.vue'

const provide = {
  canvasContext: { selectedNode: {} },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
}

describe('branch-node.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with required modelValue', () => {
    const w = shallowMountWithPlugins(BranchNode, {
      props: { modelValue: {} },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with branches and defaultBranch props', () => {
    const w = shallowMountWithPlugins(BranchNode, {
      props: {
        modelValue: { type: 'branch' },
        branches: [{ name: 'B1' }],
        defaultBranch: 'B1',
        type: 'branch',
        default: 'B1',
      },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(BranchNode, {
      props: { modelValue: {} },
      global: { provide },
    })
    w.vm.$emit('update:modelValue', { type: 'branch', branches: [] })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ type: 'branch', branches: [] }])
  })

  // TFS_45825: the name computed used to re-stamp __t('default_branch') into the
  // live defaultBranch it returned, so clearing the field refilled it on re-render.
  it('does not refill a cleared default branch name', async () => {
    // Must be reactive — the drawer passes a reactive formData, and only then does
    // clearing the name invalidate the computed and re-run the getter.
    const modelValue = reactive({
      branches: [{ branchId: 'b1', description: 'B1' }],
      defaultBranch: { branchId: 'd1', description: 'My Default' },
    })
    const w = shallowMountWithPlugins(BranchNode, {
      props: { modelValue },
      global: { provide },
    })

    modelValue.defaultBranch.description = ''
    await w.vm.$nextTick()

    expect(w.vm.defaultBranchFormData.description).toBe('')
    expect(modelValue.defaultBranch.description).toBe('')
  })

  it('falls back to the default branch name when no defaultBranch exists', () => {
    const w = shallowMountWithPlugins(BranchNode, {
      props: { modelValue: { branches: [{ branchId: 'b1', description: 'B1' }] } },
      global: { provide },
    })
    expect(w.vm.defaultBranchFormData.description).toBe('default_branch')
  })

  it('mounts even when canvasContext/workflowContext are undefined (optional inject)', () => {
    const w = shallowMountWithPlugins(BranchNode, {
      props: { modelValue: {} },
      global: { provide: { canvasContext: undefined, workflowContext: undefined } },
    })
    expect(w.exists()).toBe(true)
  })
})
