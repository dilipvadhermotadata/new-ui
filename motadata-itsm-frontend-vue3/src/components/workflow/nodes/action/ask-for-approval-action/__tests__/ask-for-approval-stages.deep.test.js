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

describe('ask-for-approval-stages.vue deep coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- stages computed ---
  it('stages getter returns modelValue.stages', () => {
    const stages = [makeStage({ guid: 'g1' }), makeStage({ guid: 'g2' })]
    const w = shallowMountWithPlugins(AskForApprovalStages, {
      props: { modelValue: { subject: 'S', stages } },
    })
    expect(w.vm.$.setupState.stages).toHaveLength(2)
  })

  it('stages falls back to [] when undefined', () => {
    const w = shallowMountWithPlugins(AskForApprovalStages, {
      props: { modelValue: { subject: '' } },
    })
    expect(w.vm.$.setupState.stages).toEqual([])
  })

  // --- canAddStage ---
  it('canAddStage is true when stages < 10', () => {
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

  // --- handleAddStage ---
  it('handleAddStage emits update:modelValue appending a new stage', () => {
    const stage1 = makeStage({ guid: 'g1' })
    const w = shallowMountWithPlugins(AskForApprovalStages, {
      props: { modelValue: { subject: 'S', stages: [stage1] } },
    })
    w.vm.$.setupState.handleAddStage()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[emitted.length - 1][0].stages).toHaveLength(2)
  })

  it('handleAddStage preserves the modelValue subject', () => {
    const stage1 = makeStage({ guid: 'g1' })
    const w = shallowMountWithPlugins(AskForApprovalStages, {
      props: { modelValue: { subject: 'KeepMe', stages: [stage1] } },
    })
    w.vm.$.setupState.handleAddStage()
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0].subject).toBe('KeepMe')
  })

  // --- handleRemoveStage ---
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

  it('handleRemoveStage removes correct middle stage', () => {
    const stages = [makeStage({ guid: 'g1' }), makeStage({ guid: 'g2' }), makeStage({ guid: 'g3' })]
    const w = shallowMountWithPlugins(AskForApprovalStages, {
      props: { modelValue: { subject: 'S', stages } },
    })
    w.vm.$.setupState.handleRemoveStage(1)
    const emitted = w.emitted('update:modelValue')
    const newStages = emitted[emitted.length - 1][0].stages
    expect(newStages).toHaveLength(2)
    expect(newStages[0].guid).toBe('g1')
    expect(newStages[1].guid).toBe('g3')
  })

  // --- handleDuplicateStage ---
  it('handleDuplicateStage inserts a cloned stage with a fresh guid after source', () => {
    const stages = [makeStage({ guid: 'g1', subject: 'First' }), makeStage({ guid: 'g2' })]
    const w = shallowMountWithPlugins(AskForApprovalStages, {
      props: { modelValue: { subject: 'S', stages } },
    })
    w.vm.$.setupState.handleDuplicateStage(0)
    const newStages = w.emitted('update:modelValue').at(-1)[0].stages
    expect(newStages).toHaveLength(3)
    expect(newStages[0].guid).toBe('g1')
    expect(newStages[1].subject).toBe('First')
    expect(newStages[1].guid).toBe('mock-guid')
    expect(newStages[2].guid).toBe('g2')
  })

  it('handleDuplicateStage deep clones nested arrays', () => {
    const stages = [makeStage({ guid: 'g1', users: [{ id: 1 }] })]
    const w = shallowMountWithPlugins(AskForApprovalStages, {
      props: { modelValue: { subject: 'S', stages } },
    })
    w.vm.$.setupState.handleDuplicateStage(0)
    const newStages = w.emitted('update:modelValue').at(-1)[0].stages
    expect(newStages[1].users).not.toBe(stages[0].users)
    expect(newStages[1].users).toEqual([{ id: 1 }])
  })

  // --- updateStage ---
  it('updateStage emits update:modelValue with updated stage', () => {
    const stages = [makeStage({ guid: 'g1' }), makeStage({ guid: 'g2' })]
    const w = shallowMountWithPlugins(AskForApprovalStages, {
      props: { modelValue: { subject: 'S', stages } },
    })
    const state = w.vm.$.setupState
    state.updateStage(0, { ...makeStage({ guid: 'g1' }), subject: 'Updated' })
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].stages[0].subject).toBe('Updated')
    expect(emitted.at(-1)[0].stages[1].guid).toBe('g2')
  })
})
