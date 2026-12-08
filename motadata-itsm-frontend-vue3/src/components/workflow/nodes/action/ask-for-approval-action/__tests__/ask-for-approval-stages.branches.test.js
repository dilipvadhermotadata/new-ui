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
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'mock-guid') }))
vi.mock('../ask-for-approval-action-node.vue', () => ({
  getDefaultStage: () => ({
    guid: 'new-guid',
    subject: '',
    approvalType: 'unanimous',
    requesterGroups: [],
    technicianGroups: [],
    users: [],
    description: '',
  }),
  default: { name: 'AskForApprovalActionNode', template: '<div />' },
}))
vi.mock('../ask-for-approval-stage.vue', () => ({
  default: { name: 'AskForApprovalStage', template: '<div />' },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import AskForApprovalStages from '../ask-for-approval-stages.vue'

const makeStage = (overrides = {}) => ({
  guid: 'g1',
  subject: 'Stage 1',
  approvalType: 'unanimous',
  requesterGroups: [],
  technicianGroups: [],
  users: [],
  description: '',
  ...overrides,
})

describe('ask-for-approval-stages.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with single stage', () => {
    const w = shallowMountWithPlugins(AskForApprovalStages, {
      props: { modelValue: { subject: 'S', stages: [makeStage()] } },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with multiple stages', () => {
    const w = shallowMountWithPlugins(AskForApprovalStages, {
      props: {
        modelValue: {
          subject: 'Multi Stage',
          stages: [makeStage({ guid: 'g1' }), makeStage({ guid: 'g2', subject: 'Stage 2' })],
        },
      },
    })
    expect(w.exists()).toBe(true)
    const state = w.vm.$.setupState
    expect(state.stages).toHaveLength(2)
  })

  it('mounts with empty stages array', () => {
    const w = shallowMountWithPlugins(AskForApprovalStages, {
      props: { modelValue: { subject: '', stages: [] } },
    })
    const state = w.vm.$.setupState
    expect(state.stages).toHaveLength(0)
  })

  it('mounts when modelValue.stages is undefined (falls back to [])', () => {
    const w = shallowMountWithPlugins(AskForApprovalStages, {
      props: { modelValue: { subject: '' } },
    })
    const state = w.vm.$.setupState
    expect(state.stages).toEqual([])
  })

  it('stages computed getter returns modelValue.stages', () => {
    const w = shallowMountWithPlugins(AskForApprovalStages, {
      props: {
        modelValue: {
          subject: 'X',
          stages: [makeStage({ guid: 'g1' }), makeStage({ guid: 'g2' })],
        },
      },
    })
    const state = w.vm.$.setupState
    expect(state.stages.map((s) => s.guid)).toEqual(['g1', 'g2'])
  })

  it('updateStage emits update:modelValue with updated stage at index', () => {
    const stage1 = makeStage({ guid: 'g1' })
    const w = shallowMountWithPlugins(AskForApprovalStages, {
      props: { modelValue: { subject: 'S', stages: [stage1] } },
    })
    const state = w.vm.$.setupState
    state.updateStage(0, { ...stage1, subject: 'Updated' })
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[emitted.length - 1][0].stages[0].subject).toBe('Updated')
  })

  it('updateStage on empty index falls through without throwing', () => {
    const w = shallowMountWithPlugins(AskForApprovalStages, {
      props: { modelValue: { subject: '', stages: [] } },
    })
    const state = w.vm.$.setupState
    expect(() => state.updateStage(0, makeStage())).not.toThrow()
  })

  it('canAddStage is true when stages.length < 10', () => {
    const w = shallowMountWithPlugins(AskForApprovalStages, {
      props: { modelValue: { subject: '', stages: [makeStage()] } },
    })
    expect(w.vm.$.setupState.canAddStage).toBe(true)
  })

  it('canAddStage is false when stages.length === 10', () => {
    const stages = Array.from({ length: 10 }, (_, i) => makeStage({ guid: `g${i}` }))
    const w = shallowMountWithPlugins(AskForApprovalStages, {
      props: { modelValue: { subject: '', stages } },
    })
    expect(w.vm.$.setupState.canAddStage).toBe(false)
  })

  it('handleAddStage emits modelValue with new stage appended', () => {
    const stage1 = makeStage({ guid: 'g1' })
    const w = shallowMountWithPlugins(AskForApprovalStages, {
      props: { modelValue: { subject: 'S', stages: [stage1] } },
    })
    w.vm.$.setupState.handleAddStage()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const newModelValue = emitted[emitted.length - 1][0]
    expect(newModelValue.stages).toHaveLength(2)
  })

  it('handleRemoveStage removes stage at index > 0', () => {
    const stage1 = makeStage({ guid: 'g1' })
    const stage2 = makeStage({ guid: 'g2' })
    const w = shallowMountWithPlugins(AskForApprovalStages, {
      props: { modelValue: { subject: 'S', stages: [stage1, stage2] } },
    })
    w.vm.$.setupState.handleRemoveStage(1)
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[emitted.length - 1][0].stages).toHaveLength(1)
    expect(emitted[emitted.length - 1][0].stages[0].guid).toBe('g1')
  })

  it('handleRemoveStage removes stage at index 0', () => {
    const stage1 = makeStage({ guid: 'g1' })
    const stage2 = makeStage({ guid: 'g2' })
    const w = shallowMountWithPlugins(AskForApprovalStages, {
      props: { modelValue: { subject: 'S', stages: [stage1, stage2] } },
    })
    w.vm.$.setupState.handleRemoveStage(0)
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[emitted.length - 1][0].stages).toHaveLength(1)
    expect(emitted[emitted.length - 1][0].stages[0].guid).toBe('g2')
  })

  it('handleDuplicateStage inserts a cloned stage after the source', () => {
    const stage1 = makeStage({ guid: 'g1', subject: 'Original' })
    const w = shallowMountWithPlugins(AskForApprovalStages, {
      props: { modelValue: { subject: 'S', stages: [stage1] } },
    })
    w.vm.$.setupState.handleDuplicateStage(0)
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const newStages = emitted[emitted.length - 1][0].stages
    expect(newStages).toHaveLength(2)
    expect(newStages[1].subject).toBe('Original')
    expect(newStages[1].guid).toBe('mock-guid')
  })
})
