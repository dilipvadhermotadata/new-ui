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
vi.mock('@utils/id', () => {
  let counter = 0
  return { generateId: vi.fn(() => `g-${++counter}`) }
})
vi.mock('../ask-for-approval-action-node.vue', () => ({
  getDefaultStage: () => ({
    guid: 'new-stage',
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
  subject: 'Stage',
  approvalType: 'unanimous',
  requesterGroups: [],
  technicianGroups: [],
  users: [],
  description: '',
  ...overrides,
})

describe('ask-for-approval-stages.vue final coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- canAddStage: exactly 10 stages ---
  it('canAddStage is false with exactly 10 stages', () => {
    const stages = Array.from({ length: 10 }, (_, i) => makeStage({ guid: `g${i}` }))
    const w = shallowMountWithPlugins(AskForApprovalStages, {
      props: { modelValue: { subject: 'S', stages } },
    })
    expect(w.vm.$.setupState.canAddStage).toBe(false)
  })

  it('canAddStage is true with 9 stages', () => {
    const stages = Array.from({ length: 9 }, (_, i) => makeStage({ guid: `g${i}` }))
    const w = shallowMountWithPlugins(AskForApprovalStages, {
      props: { modelValue: { subject: 'S', stages } },
    })
    expect(w.vm.$.setupState.canAddStage).toBe(true)
  })

  // --- handleAddStage: adds to empty stages ---
  it('handleAddStage on empty stages emits with 1 stage', () => {
    const w = shallowMountWithPlugins(AskForApprovalStages, {
      props: { modelValue: { subject: 'S', stages: [] } },
    })
    w.vm.$.setupState.handleAddStage()
    const payload = w.emitted('update:modelValue').at(-1)[0]
    expect(payload.stages).toHaveLength(1)
  })

  // --- handleRemoveStage: removes second of three ---
  it('handleRemoveStage at index 2 removes correctly', () => {
    const stages = [makeStage({ guid: 'g1' }), makeStage({ guid: 'g2' }), makeStage({ guid: 'g3' })]
    const w = shallowMountWithPlugins(AskForApprovalStages, {
      props: { modelValue: { subject: 'S', stages } },
    })
    w.vm.$.setupState.handleRemoveStage(2)
    const newStages = w.emitted('update:modelValue').at(-1)[0].stages
    expect(newStages).toHaveLength(2)
    expect(newStages[0].guid).toBe('g1')
    expect(newStages[1].guid).toBe('g2')
  })

  // --- handleDuplicateStage ---
  it('handleDuplicateStage clones the last stage and appends after it', () => {
    const stages = [makeStage({ guid: 'g1' }), makeStage({ guid: 'g2', subject: 'Last' })]
    const w = shallowMountWithPlugins(AskForApprovalStages, {
      props: { modelValue: { subject: 'S', stages } },
    })
    w.vm.$.setupState.handleDuplicateStage(1)
    const newStages = w.emitted('update:modelValue').at(-1)[0].stages
    expect(newStages).toHaveLength(3)
    expect(newStages[2].subject).toBe('Last')
    expect(newStages[2].guid).toBe('g-1')
  })

  // --- updateStage ---
  it('updateStage replaces stage at index and preserves others', () => {
    const stages = [makeStage({ guid: 'g1' }), makeStage({ guid: 'g2' })]
    const w = shallowMountWithPlugins(AskForApprovalStages, {
      props: { modelValue: { subject: 'S', stages } },
    })
    w.vm.$.setupState.updateStage(1, { ...makeStage({ guid: 'g2', subject: 'New' }) })
    const newStages = w.emitted('update:modelValue').at(-1)[0].stages
    expect(newStages[1].subject).toBe('New')
    expect(newStages[0].guid).toBe('g1')
  })

  // --- handleAddStage preserves subject ---
  it('handleAddStage preserves subject when modelValue has no stages key', () => {
    const w = shallowMountWithPlugins(AskForApprovalStages, {
      props: { modelValue: { subject: 'Old' } },
    })
    w.vm.$.setupState.handleAddStage()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].subject).toBe('Old')
    expect(emitted.at(-1)[0].stages).toHaveLength(1)
  })
})
